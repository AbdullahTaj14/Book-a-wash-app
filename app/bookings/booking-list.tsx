"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { Booking } from "@/lib/data";
import { formatDay, formatHour, formatPrice } from "@/lib/slots";
import { CancelButton } from "./cancel-button";

export function BookingList({
  bookings,
  cancellable = false,
}: {
  bookings: Booking[];
  cancellable?: boolean;
}) {
  return (
    <ul className="mt-3 border-t border-line empty:border-0">
      <AnimatePresence initial={false}>
        {bookings.map((b) => (
          <motion.li
            key={b.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-clip border-b border-line [overflow-clip-margin:6px]"
          >
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3 py-5">
              <div className={`min-w-0 flex-1 basis-64 ${cancellable ? "" : "text-muted"}`}>
                <p className="text-lg font-semibold">
                  {formatDay(b.slot_date)} at {formatHour(b.slot_hour)}
                </p>
                <p className="mt-1">
                  {b.service?.name}, {formatPrice(b.price_inr)}
                  {b.status === "cancelled" && " (cancelled)"}
                </p>
                <p className="mt-1 break-words text-muted">{b.car}</p>
                <p className="break-words text-muted">{b.address}</p>
              </div>
              {cancellable && <CancelButton id={b.id} />}
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
