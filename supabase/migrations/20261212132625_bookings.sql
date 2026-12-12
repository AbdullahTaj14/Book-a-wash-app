-- Door-to-door car wash: services + bookings.
-- One wash team, so a slot (date + hour) can hold a single active booking.
-- All slot times are India time (Asia/Kolkata).

-- Services -------------------------------------------------------------------

create table public.services (
  id text primary key,
  name text not null,
  description text not null,
  price_inr integer not null check (price_inr >= 0),
  sort_order smallint not null default 0
);

alter table public.services enable row level security;

create policy "Anyone can read services"
  on public.services for select
  to anon, authenticated
  using (true);

revoke all on public.services from anon, authenticated;
grant select on public.services to anon, authenticated;

insert into public.services (id, name, description, price_inr, sort_order) values
  ('exterior', 'Exterior wash', 'Foam wash, rinse, hand dry and tyre shine.', 399, 1),
  ('full', 'Inside and out', 'Exterior wash plus vacuum, dashboard wipe and glass cleaning.', 699, 2),
  ('detail', 'Deep clean', 'Inside and out plus seat shampoo and wax polish.', 1499, 3);

-- Bookings -------------------------------------------------------------------

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  service_id text not null references public.services (id),
  slot_date date not null,
  -- Start hour, 24h clock. First wash 9 AM, last wash starts 6 PM.
  slot_hour smallint not null check (slot_hour between 9 and 18),
  car text not null check (char_length(btrim(car)) between 2 and 80),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  address text not null check (char_length(btrim(address)) between 10 and 300),
  notes text check (char_length(notes) <= 300),
  price_inr integer not null,
  status text not null default 'booked' check (status in ('booked', 'cancelled')),
  created_at timestamptz not null default now()
);

-- The rule that makes double booking impossible, even for simultaneous requests.
-- Cancelled bookings are excluded, so cancelling frees the slot.
create unique index bookings_one_active_per_slot
  on public.bookings (slot_date, slot_hour)
  where status = 'booked';

create index bookings_user_idx on public.bookings (user_id, slot_date desc);

create function public.slot_starts_at(slot_date date, slot_hour smallint)
returns timestamptz
language sql immutable
set search_path = ''
as $$
  select (slot_date + make_interval(hours => slot_hour)) at time zone 'Asia/Kolkata';
$$;

-- The price always comes from the services table, never from the browser.
create function public.set_booking_price()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select s.price_inr into new.price_inr
  from public.services s
  where s.id = new.service_id;
  return new;
end;
$$;

create trigger bookings_set_price
  before insert on public.bookings
  for each row execute function public.set_booking_price();

alter table public.bookings enable row level security;

create policy "Customers read their own bookings"
  on public.bookings for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Customers book upcoming slots within 14 days"
  on public.bookings for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'booked'
    and public.slot_starts_at(slot_date, slot_hour) > now()
    and slot_date < (now() at time zone 'Asia/Kolkata')::date + 14
  );

create policy "Customers cancel their own upcoming bookings"
  on public.bookings for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and status = 'booked'
    and public.slot_starts_at(slot_date, slot_hour) > now()
  )
  with check (user_id = (select auth.uid()) and status = 'cancelled');

-- Column-level grants: customers can't set price, owner or status on insert,
-- and status is the only thing they can ever change.
revoke all on public.bookings from anon, authenticated;
grant select on public.bookings to authenticated;
grant insert (service_id, slot_date, slot_hour, car, phone, address, notes)
  on public.bookings to authenticated;
grant update (status) on public.bookings to authenticated;

-- Which slots are gone, without revealing who booked them.
create function public.taken_slots()
returns table (slot_date date, slot_hour smallint)
language sql stable security definer
set search_path = ''
as $$
  select b.slot_date, b.slot_hour
  from public.bookings b
  where b.status = 'booked'
    and b.slot_date >= (now() at time zone 'Asia/Kolkata')::date;
$$;

revoke execute on function public.taken_slots() from public, anon;
grant execute on function public.taken_slots() to authenticated;
revoke execute on function public.set_booking_price() from public, anon, authenticated;
