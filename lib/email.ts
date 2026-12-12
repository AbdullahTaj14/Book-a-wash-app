import "server-only";
import { createTransport } from "nodemailer";
import { SITE_NAME } from "./site";
import { formatDay, formatHour, formatPrice } from "./slots";

export type BookingDetails = {
  slot_date: string;
  slot_hour: number;
  car: string;
  phone: string;
  address: string;
  notes: string | null;
  price_inr: number;
  service: { name: string } | null;
};

/** The columns of `bookings` that make up BookingDetails. */
export const BOOKING_DETAILS =
  "slot_date, slot_hour, car, phone, address, notes, price_inr, service:services(name)";

type Customer = { name: string; email: string };

/**
 * Emails the business and the customer about a booking. The booking is already
 * saved by now, so problems are logged and never reach the customer.
 */
export async function sendBookingEmails(
  event: "booked" | "cancelled",
  booking: BookingDetails,
  customer: Customer,
) {
  const user = process.env.GMAIL_USER;
  // Google shows app passwords in groups of four; the spaces aren't part of it.
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user || !pass) {
    console.warn(
      "Booking email not sent: set GMAIL_USER and GMAIL_APP_PASSWORD in .env.local (see README.md).",
    );
    return;
  }

  const business = process.env.BOOKINGS_EMAIL || user;
  const from = { name: SITE_NAME, address: user };
  const when = `${formatDay(booking.slot_date)} at ${formatHour(booking.slot_hour)}`;
  const wash = `${booking.service?.name ?? "Car wash"}, ${formatPrice(booking.price_inr)}`;
  const booked = event === "booked";

  const toBusiness = {
    from,
    to: business,
    replyTo: { name: customer.name, address: customer.email },
    subject: `${booked ? "New booking" : "Cancelled"}: ${when}`,
    text: lines(
      booked ? "New booking" : "This booking was cancelled. The slot is open again.",
      "",
      `When: ${when}`,
      `Wash: ${wash}`,
      `Car: ${booking.car}`,
      `Address: ${booking.address}`,
      booking.notes && `Note: ${booking.notes}`,
      "",
      `Customer: ${customer.name}`,
      `Mobile: ${booking.phone}`,
      `Email: ${customer.email}`,
    ),
  };

  const toCustomer = {
    from,
    to: customer.email,
    replyTo: business,
    subject: `${booked ? "Your car wash is booked" : "Your car wash is cancelled"}: ${when}`,
    text: lines(
      `Hi ${customer.name},`,
      "",
      booked
        ? `Your car wash is booked for ${when}. We'll come to you.`
        : `Your car wash on ${when} is cancelled. You don't need to do anything else.`,
      "",
      `Wash: ${wash}`,
      `Car: ${booking.car}`,
      `Address: ${booking.address}`,
      "",
      booked
        ? "Need to cancel? Log in and open My bookings any time before your slot starts."
        : "You can book another time whenever you like.",
      "",
      SITE_NAME,
    ),
  };

  const transport = createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  const results = await Promise.allSettled([
    transport.sendMail(toBusiness),
    transport.sendMail(toCustomer),
  ]);
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Booking email failed:", result.reason?.message ?? result.reason);
    }
  }
}

function lines(...parts: (string | null)[]): string {
  return parts.filter((part) => part !== null).join("\n");
}
