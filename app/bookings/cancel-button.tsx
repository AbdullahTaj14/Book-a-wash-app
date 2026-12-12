"use client";

import { useActionState, useState } from "react";
import { cancelBooking } from "@/app/actions";

export function CancelButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(cancelBooking, {});
  const [asking, setAsking] = useState(false);
  const button = "min-h-11 font-semibold underline underline-offset-4 disabled:opacity-60";

  if (!asking) {
    return (
      <button onClick={() => setAsking(true)} className={`${button} text-danger`}>
        Cancel booking
      </button>
    );
  }
  return (
    <form action={action} className="flex flex-wrap items-center gap-x-5">
      <input type="hidden" name="id" value={id} />
      <button disabled={pending} className={`${button} text-danger`}>
        {pending ? "Cancelling…" : "Yes, cancel it"}
      </button>
      <button type="button" disabled={pending} onClick={() => setAsking(false)} className={button}>
        Keep it
      </button>
      {state.error && <p role="alert" className="w-full text-danger">{state.error}</p>}
    </form>
  );
}
