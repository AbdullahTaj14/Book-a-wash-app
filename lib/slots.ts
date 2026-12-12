// Slot rules. The database enforces the same limits (see supabase/migrations),
// so change both together.
export const FIRST_HOUR = 9;
export const LAST_HOUR = 18;
export const DAYS_AHEAD = 14;

export const HOURS = Array.from(
  { length: LAST_HOUR - FIRST_HOUR + 1 },
  (_, i) => FIRST_HOUR + i,
);

const DAY_MS = 24 * 60 * 60 * 1000;

const indiaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** When a slot starts. India has no daylight saving, so the offset is fixed. */
export function slotStart(date: string, hour: number): number {
  return Date.parse(`${date}T${String(hour).padStart(2, "0")}:00:00+05:30`);
}

export function slotKey(date: string, hour: number): string {
  return `${date}:${hour}`;
}

/** Today's date in India as YYYY-MM-DD. */
export function todayInIndia(now: number): string {
  return indiaDate.format(now);
}

/** Bookable days as YYYY-MM-DD, skipping today once its last slot has started. */
export function bookableDays(now: number): string[] {
  return Array.from({ length: DAYS_AHEAD }, (_, i) =>
    indiaDate.format(now + i * DAY_MS),
  ).filter((date) => slotStart(date, LAST_HOUR) > now);
}

export function formatHour(hour: number): string {
  return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
}

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// Spelled out by hand because Node and browsers can punctuate Intl dates differently.
/** "2026-12-14" to "Mon, 14 Dec" */
export function formatDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}

/** "2026-12" to "December 2026" */
export function formatMonth(month: string): string {
  return `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
}

/** Every date in a "YYYY-MM" month, plus the empty cells before the 1st (Sunday first). */
export function monthDays(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const count = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return {
    blanks: new Date(`${month}-01T00:00:00Z`).getUTCDay(),
    dates: Array.from(
      { length: count },
      (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`,
    ),
  };
}

export function formatPrice(rupees: number): string {
  return `₹${rupees.toLocaleString("en-IN")}`;
}
