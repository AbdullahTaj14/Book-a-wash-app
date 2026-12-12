"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { BOOKING_DETAILS, sendBookingEmails, type BookingDetails } from "@/lib/email";
import { HOURS, bookableDays, formatDay, formatHour, slotStart } from "@/lib/slots";
import { userClient } from "@/lib/supabase";

export type FormState = { error?: string; message?: string };

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** Only ever redirect to our own pages after login. */
function nextPage(form: FormData): string {
  return text(form, "next") === "/bookings" ? "/bookings" : "/book";
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await userClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: text(form, "email"),
    password: String(form.get("password") ?? ""),
  });
  if (error) {
    switch (error.code) {
      case "invalid_credentials":
      case "validation_failed":
        return { error: "That email and password don't match. Try again." };
      case "email_not_confirmed":
        return { error: "Confirm your email first. Open the link we sent you, then log in." };
      case "over_request_rate_limit":
        return { error: "Too many attempts. Wait a minute, then try again." };
      default:
        console.error("login failed", error.code, error.message);
        return { error: "We couldn't log you in. Try again in a moment." };
    }
  }
  redirect(nextPage(form));
}

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const password = String(form.get("password") ?? "");
  if (name.length < 2 || name.length > 80) return { error: "Enter your name." };
  if (password.length < 8) return { error: "Use a password with at least 8 characters." };

  // The email link returns to the address they signed up on. Supabase only allows
  // addresses listed under Authentication > URL Configuration.
  const origin = (await headers()).get("origin");

  const supabase = await userClient();
  const { data, error } = await supabase.auth.signUp({
    email: text(form, "email"),
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: origin ? `${origin}/auth/callback` : undefined,
    },
  });
  if (error) {
    switch (error.code) {
      case "user_already_exists":
      case "email_exists":
        return { error: "That email already has an account. Log in instead." };
      case "email_address_invalid":
      case "validation_failed":
        return { error: "Enter a valid email address." };
      case "weak_password":
        return { error: "That password is too easy to guess. Try a longer one." };
      case "over_email_send_rate_limit":
      case "over_request_rate_limit":
        return { error: "Too many sign-ups right now. Try again in a while." };
      default:
        console.error("signup failed", error.code, error.message);
        return { error: "We couldn't create your account. Try again in a moment." };
    }
  }
  // No session means the project requires email confirmation.
  if (!data.session) {
    return { message: "Check your email and open the link to confirm. Then log in to book." };
  }
  redirect(nextPage(form));
}

export async function logout() {
  const supabase = await userClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

/** Sends after the response, so the customer never waits for the mail server. */
function emailLater(
  event: "booked" | "cancelled",
  booking: BookingDetails,
  claims: { email?: string; user_metadata?: { full_name?: string } },
) {
  const { email, user_metadata } = claims;
  if (!email) return;
  const customer = { email, name: user_metadata?.full_name || email };
  after(() => sendBookingEmails(event, booking, customer));
}

export async function createBooking(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await userClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login?next=/book");

  const serviceId = text(form, "service");
  const date = text(form, "date");
  const hour = Number(text(form, "hour"));
  const car = text(form, "car");
  const address = text(form, "address");
  const notes = text(form, "notes");
  // Accept "+91 98765 43210", "098765 43210" and so on; store the 10 digits.
  const phone = text(form, "phone")
    .replace(/[\s()-]/g, "")
    .replace(/^(\+91|91(?=\d{10}$)|0)/, "");

  const now = Date.now();
  if (!serviceId) return { error: "Pick a wash." };
  if (!bookableDays(now).includes(date) || !HOURS.includes(hour)) {
    return { error: "Pick a day and time." };
  }
  if (slotStart(date, hour) <= now) {
    refresh();
    return { error: "That time has already passed. Pick a later one." };
  }
  if (car.length < 2 || car.length > 80) {
    return { error: "Tell us your car, like “White Swift, MH 12 AB 1234”." };
  }
  if (!/^[6-9]\d{9}$/.test(phone)) return { error: "Enter a 10-digit mobile number." };
  if (address.length < 10 || address.length > 300) {
    return { error: "Enter your full address so we can find you." };
  }
  if (notes.length > 300) return { error: "Keep the note under 300 characters." };

  const { data: booking, error } = await supabase
    .from("bookings")
    .insert({
      service_id: serviceId,
      slot_date: date,
      slot_hour: hour,
      car,
      phone,
      address,
      notes: notes || null,
    })
    .select(BOOKING_DETAILS)
    .single()
    .overrideTypes<BookingDetails, { merge: false }>();

  if (error) {
    // 23505: the unique index says someone else already holds this slot.
    if (error.code === "23505") {
      refresh();
      return {
        error: `${formatDay(date)} at ${formatHour(hour)} was just booked by someone else. Pick another time.`,
      };
    }
    console.error("booking failed", error.code, error.message);
    return { error: "We couldn't save your booking. Try again in a moment." };
  }
  emailLater("booked", booking, auth.claims);
  redirect("/bookings?booked=1");
}

export async function cancelBooking(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await userClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login?next=/bookings");

  // Row level security limits this to the customer's own upcoming bookings.
  const { data, error } = await supabase
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("id", text(form, "id"))
    .eq("status", "booked")
    .select(BOOKING_DETAILS)
    .maybeSingle()
    .overrideTypes<BookingDetails, { merge: false }>();

  if (error) {
    console.error("cancel failed", error.code, error.message);
    return { error: "We couldn't cancel this booking. Try again in a moment." };
  }
  refresh();
  if (!data) return { error: "This booking can no longer be cancelled." };
  emailLater("cancelled", data, auth.claims);
  return {};
}
