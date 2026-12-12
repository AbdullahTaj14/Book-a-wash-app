import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Notice } from "@/app/components/notice";
import { getMyBookings, requireUser } from "@/lib/data";
import { BookingList } from "./booking-list";

export const metadata: Metadata = { title: "My bookings" };

export default function Page({ searchParams }: PageProps<"/bookings">) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl sm:text-4xl">My bookings</h1>
        <Link href="/book" className="btn btn-primary">Book a wash</Link>
      </div>
      <Suspense fallback={<p className="mt-8 text-muted">Loading your bookings…</p>}>
        <Bookings searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Bookings({ searchParams }: Pick<PageProps<"/bookings">, "searchParams">) {
  await requireUser("/bookings");
  const [{ upcoming, past }, { booked }] = await Promise.all([getMyBookings(), searchParams]);

  return (
    <div className="mt-8 space-y-12">
      {booked && upcoming.length > 0 && (
        <Notice kind="success">You&rsquo;re booked. We&rsquo;ll come to your address at the time below.</Notice>
      )}
      <section>
        <h2 className="text-xl">Upcoming</h2>
        {upcoming.length === 0 && (
          <p className="mt-3 text-muted">Nothing booked yet. Pick a time and we&rsquo;ll come to you.</p>
        )}
        <BookingList bookings={upcoming} cancellable />
      </section>
      {past.length > 0 && (
        <section>
          <h2 className="text-xl">Past and cancelled</h2>
          <BookingList bookings={past} />
        </section>
      )}
    </div>
  );
}
