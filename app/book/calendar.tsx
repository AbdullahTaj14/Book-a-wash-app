"use client";

import { useState } from "react";
import { Selected } from "@/app/components/motion";
import { WEEKDAYS, formatDay, formatMonth, monthDays } from "@/lib/slots";

type Props = {
  /** Bookable days as YYYY-MM-DD, in order. Every other day is greyed out. */
  days: string[];
  today: string;
  value: string;
  isFull: (date: string) => boolean;
  onChange: (date: string) => void;
};

export function Calendar({ days, today, value, isFull, onChange }: Props) {
  const months = [...new Set(days.map((d) => d.slice(0, 7)))];
  const [pickedMonth, setMonth] = useState(value.slice(0, 7));
  const index = Math.max(0, months.indexOf(pickedMonth));
  const { blanks, dates } = monthDays(months[index]);

  return (
    <div className="rounded-lg border border-line bg-panel p-3 sm:p-4">
      <div className="flex items-center justify-between">
        <MonthButton
          label="Previous month"
          path="M15 5l-7 7 7 7"
          disabled={index === 0}
          onClick={() => setMonth(months[index - 1])}
        />
        <p aria-live="polite" className="font-semibold">
          {formatMonth(months[index])}
        </p>
        <MonthButton
          label="Next month"
          path="M9 5l7 7-7 7"
          disabled={index === months.length - 1}
          onClick={() => setMonth(months[index + 1])}
        />
      </div>

      <div aria-hidden className="mt-2 grid grid-cols-7 text-center text-sm text-muted">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className="py-1.5">{weekday}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {dates.map((date, i) => {
          const bookable = days.includes(date);
          const full = bookable && isFull(date);
          const note = full ? "Full" : date === today ? "Today" : null;
          return (
            <label
              key={date}
              style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined}
              className="relative isolate flex h-12 cursor-pointer flex-col items-center justify-center rounded-lg font-semibold tabular-nums leading-tight transition-colors hover:bg-page has-checked:text-white has-disabled:cursor-not-allowed has-disabled:bg-transparent has-disabled:font-normal has-disabled:text-muted/60 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-water"
            >
              <input
                type="radio"
                name="calendar-day"
                value={date}
                disabled={!bookable}
                checked={date === value}
                onChange={() => onChange(date)}
                aria-label={note ? `${formatDay(date)}, ${note}` : formatDay(date)}
                className="sr-only"
              />
              {date === value && <Selected group="day" />}
              <span>{Number(date.slice(8))}</span>
              {note && <span className="text-xs font-medium">{note}</span>}
            </label>
          );
        })}
      </div>
    </div>
  );
}

function MonthButton({
  label,
  path,
  disabled,
  onClick,
}: {
  label: string;
  path: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-lg hover:bg-page disabled:bg-transparent disabled:opacity-30"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-2">
        <path d={path} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
