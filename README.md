# Doorstep Car Wash

Customers sign up, pick a wash, a day and an hour, and we come to their door.
Each hour can be booked by one customer only.

Built with Next.js, TypeScript, Tailwind CSS, Framer Motion and Supabase.

## Run it

1. `npm install`
2. Create `.env.local` with `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`
   (Supabase dashboard > Project settings > API keys).
3. `npm run dev`, then open http://localhost:3000

For a new Supabase project, run the SQL in `supabase/migrations` first.

## Booking emails

Every booking and cancellation emails you the details and sends the customer a
confirmation. It's free through a Gmail account (about 500 emails a day).

1. Turn on 2-Step Verification for the Gmail account.
2. Create an app password at https://myaccount.google.com/apppasswords
3. Add these to `.env.local` and restart the app:

```
GMAIL_USER=you@gmail.com
GMAIL_APP_PASSWORD=the 16 letters from Google
# Optional: send booking details somewhere other than GMAIL_USER
BOOKINGS_EMAIL=
```

Without these, bookings still work and no email is sent.

## Going live

Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and the Gmail settings on your host.
Then in Supabase, open Authentication > URL Configuration and set:

- **Site URL:** your live address, like `https://your-site`
- **Redirect URLs:** `https://your-site/auth/callback` and `http://localhost:3000/auth/callback`

Until you do, links in sign-up emails open `localhost`, which only works on your own computer.

## Change things

| What | Where |
| --- | --- |
| Washes and prices | `services` table in Supabase |
| See all bookings | `bookings` table in Supabase |
| Business name | `lib/site.ts` |
| Hours and days ahead | `lib/slots.ts`, plus the matching rules in the database |

## How double booking is prevented

A unique index in Postgres (`bookings_one_active_per_slot`) allows one active booking
per date and hour, so two people booking at the same moment can't both succeed.
Cancelling frees the slot. Row level security lets customers see and cancel only
their own bookings.
