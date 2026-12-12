import type { Metadata } from "next";
import { Suspense } from "react";
import { getBookingOptions, requireUser } from "@/lib/data";
import { bookableDays, slotKey } from "@/lib/slots";
import { BookingForm } from "./booking-form";

export const metadata: Metadata = { title: "Book a wash" };

export default function Page() {
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">Book a wash</h1>
      <Suspense fallback={<p className="mt-6 text-muted">Loading available times…</p>}>
        <Booking />
      </Suspense>
    </>
  );
}

async function Booking() {
  await requireUser("/book");
  const { services, taken, lastDetails, now } = await getBookingOptions();

  return (
    <BookingForm
      services={services}
      days={bookableDays(now)}
      taken={taken.map((slot) => slotKey(slot.slot_date, slot.slot_hour))}
      lastDetails={lastDetails}
      now={now}
    />
  );
}
