import "server-only";
import { cacheLife } from "next/cache";
import { redirect } from "next/navigation";
import { slotStart } from "./slots";
import { publicClient, userClient } from "./supabase";

export type Service = {
  id: string;
  name: string;
  description: string;
  price_inr: number;
};

export type Booking = {
  id: string;
  slot_date: string;
  slot_hour: number;
  car: string;
  address: string;
  price_inr: number;
  status: "booked" | "cancelled";
  service: { name: string } | null;
};

export async function getUser() {
  const supabase = await userClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;
  const { sub, email, user_metadata } = data.claims;
  return { id: sub, name: String(user_metadata?.full_name || email || "Account") };
}

export async function requireUser(next: "/book" | "/bookings") {
  const user = await getUser();
  if (!user) redirect(`/login?next=${next}`);
  return user;
}

/** Price list for the home page. Edits in Supabase show up within minutes. */
export async function getServices(): Promise<Service[]> {
  "use cache";
  cacheLife("minutes");
  const { data, error } = await publicClient()
    .from("services")
    .select("id, name, description, price_inr")
    .order("sort_order");
  if (error) throw new Error(`Could not load services: ${error.message}`);
  return data;
}

/** Everything the booking form needs, always fresh. */
export async function getBookingOptions() {
  const supabase = await userClient();
  const [services, taken, last] = await Promise.all([
    supabase
      .from("services")
      .select("id, name, description, price_inr")
      .order("sort_order"),
    supabase.rpc("taken_slots"),
    supabase
      .from("bookings")
      .select("car, phone, address")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const error = services.error ?? taken.error ?? last.error;
  if (error) throw new Error(`Could not load booking options: ${error.message}`);

  return {
    services: services.data as Service[],
    taken: taken.data as { slot_date: string; slot_hour: number }[],
    lastDetails: last.data as { car: string; phone: string; address: string } | null,
    now: Date.now(),
  };
}

export async function getMyBookings() {
  const supabase = await userClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(
      "id, slot_date, slot_hour, car, address, price_inr, status, service:services(name)",
    )
    .order("slot_date")
    .order("slot_hour")
    .overrideTypes<Booking[], { merge: false }>();
  if (error) throw new Error(`Could not load your bookings: ${error.message}`);

  const now = Date.now();
  const isUpcoming = (b: Booking) =>
    b.status === "booked" && slotStart(b.slot_date, b.slot_hour) > now;
  return {
    upcoming: data.filter(isUpcoming),
    past: data.filter((b) => !isUpcoming(b)).reverse(),
  };
}
