"use client";

import { motion } from "framer-motion";
import { useActionState, useState, useTransition } from "react";
import { createBooking } from "@/app/actions";
import { Selected } from "@/app/components/motion";
import { Notice } from "@/app/components/notice";
import type { Service } from "@/lib/data";
import {
  HOURS,
  formatDay,
  formatHour,
  formatPrice,
  slotKey,
  slotStart,
  todayInIndia,
} from "@/lib/slots";
import { Calendar } from "./calendar";

type Props = {
  services: Service[];
  days: string[];
  /** Slots already booked by anyone, as "date:hour". */
  taken: string[];
  lastDetails: { car: string; phone: string; address: string } | null;
  /** Server time, so the server and browser agree on which slots have passed. */
  now: number;
};

export function BookingForm({ services, days, taken, lastDetails, now }: Props) {
  const [state, action] = useActionState(createBooking, {});
  const [pending, startTransition] = useTransition();
  const [serviceId, setServiceId] = useState(services[0]?.id);
  const [pickedDate, setDate] = useState(days[0]);
  const [pickedHour, setHour] = useState<number | null>(null);

  const takenSlots = new Set(taken);
  const slotState = (date: string, hour: number) =>
    takenSlots.has(slotKey(date, hour))
      ? "Booked"
      : slotStart(date, hour) <= now
        ? "Passed"
        : "Available";

  // A refresh can remove the picked day or fill the picked slot, so check both again.
  const date = days.includes(pickedDate) ? pickedDate : days[0];
  const hour =
    pickedHour !== null && slotState(date, pickedHour) === "Available" ? pickedHour : null;
  const service = services.find((s) => s.id === serviceId);
  const isFull = (d: string) => HOURS.every((h) => slotState(d, h) !== "Available");

  return (
    <form
      className="mt-8 space-y-12"
      // Submitting by hand keeps what was typed if the server returns an error.
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => action(form));
      }}
    >
      <fieldset>
        <legend className="font-display text-xl font-bold">Which wash?</legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {services.map((s) => (
            <label key={s.id} className="choice group flex flex-col p-4">
              <input
                type="radio"
                name="service"
                value={s.id}
                checked={s.id === serviceId}
                onChange={() => setServiceId(s.id)}
                className="sr-only"
              />
              {s.id === serviceId && <Selected group="service" />}
              <span className="flex items-baseline justify-between gap-3 font-semibold">
                {s.name}
                <span className="tabular-nums">{formatPrice(s.price_inr)}</span>
              </span>
              <span className="mt-1.5 text-[0.95rem] text-muted group-has-checked:text-white/90">
                {s.description}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-12 lg:grid-cols-2 lg:gap-8">
        <fieldset className="min-w-0">
          <legend className="font-display text-xl font-bold">Which day?</legend>
          {/* The picked day can be in a month that isn't showing, so submit it separately. */}
          <input type="hidden" name="date" value={date} />
          <div className="mt-4">
            <Calendar
              days={days}
              today={todayInIndia(now)}
              value={date}
              isFull={isFull}
              onChange={(d) => {
                setDate(d);
                setHour(null);
              }}
            />
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-xl font-bold">What time?</legend>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {HOURS.map((h) => {
              const status = slotState(date, h);
              const available = status === "Available";
              return (
                <label key={h} className="choice flex items-baseline justify-between gap-1 px-3 py-3 sm:px-4">
                  <input
                    type="radio"
                    name="hour"
                    value={h}
                    required
                    disabled={!available}
                    checked={h === hour}
                    onChange={() => setHour(h)}
                    className="sr-only"
                  />
                  {h === hour && <Selected group="hour" />}
                  <span className={`font-semibold tabular-nums ${available ? "" : "line-through"}`}>
                    {formatHour(h)}
                  </span>
                  <span className="text-sm">{status}</span>
                </label>
              );
            })}
          </div>
          {isFull(date) && (
            <p className="mt-3 text-muted">No times left on this day. Try another one.</p>
          )}
        </fieldset>
      </div>

      <fieldset>
        <legend className="font-display text-xl font-bold">Where is the car?</legend>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <label className="block font-medium">
            Car and number plate
            <input
              name="car"
              required
              minLength={2}
              maxLength={80}
              defaultValue={lastDetails?.car}
              placeholder="White Swift, MH 12 AB 1234"
              className="field"
            />
          </label>
          <label className="block font-medium">
            Mobile number
            <input
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              defaultValue={lastDetails?.phone}
              placeholder="98765 43210"
              className="field"
            />
          </label>
          <label className="block font-medium sm:col-span-2">
            Address
            <textarea
              name="address"
              required
              minLength={10}
              maxLength={300}
              rows={3}
              autoComplete="street-address"
              defaultValue={lastDetails?.address}
              placeholder="Flat, building, street, area, PIN code"
              className="field"
            />
          </label>
          <label className="block font-medium sm:col-span-2">
            Anything we should know? (optional)
            <input
              name="notes"
              maxLength={300}
              placeholder="Parked in basement B2, slot 14"
              className="field"
            />
          </label>
        </div>
      </fieldset>

      <div className="space-y-4 border-t border-line pt-6">
        {state.error && !pending && <Notice kind="error">{state.error}</Notice>}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p aria-live="polite">
            <span className="block font-semibold">
              {service?.name}
              {service && `, ${formatPrice(service.price_inr)}`}
            </span>
            <span className="text-muted">
              {hour === null
                ? `${formatDay(date)}, no time picked yet`
                : `${formatDay(date)} at ${formatHour(hour)}`}
            </span>
          </p>
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={pending}
            className="btn btn-primary w-full sm:w-auto"
          >
            {pending ? "Booking…" : "Confirm booking"}
          </motion.button>
        </div>
      </div>
    </form>
  );
}
