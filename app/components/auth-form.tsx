"use client";

import Link from "next/link";
import { useActionState, useTransition } from "react";
import { login, signup } from "@/app/actions";
import { Notice } from "./notice";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const [state, action] = useActionState(isSignup ? signup : login, {});
  const [pending, startTransition] = useTransition();

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-3xl">{isSignup ? "Create your account" : "Log in"}</h1>
      {state.message ? (
        <div className="mt-6">
          <Notice kind="success">{state.message}</Notice>
        </div>
      ) : (
        <form
          className="mt-6 space-y-5"
          // Submitting by hand keeps what was typed if the server returns an error.
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            // Read here, not while rendering, so the form is static and never reloads mid-typing.
            form.set("next", new URLSearchParams(location.search).get("next") ?? "");
            startTransition(() => action(form));
          }}
        >
          {isSignup && (
            <label className="block font-medium">
              Name
              <input name="name" required minLength={2} maxLength={80} autoComplete="name" className="field" />
            </label>
          )}
          <label className="block font-medium">
            Email
            <input name="email" type="email" required autoComplete="email" className="field" />
          </label>
          <label className="block font-medium">
            Password
            <input
              name="password"
              type="password"
              required
              minLength={isSignup ? 8 : undefined}
              autoComplete={isSignup ? "new-password" : "current-password"}
              aria-describedby={isSignup ? "password-hint" : undefined}
              className="field"
            />
          </label>
          {isSignup && (
            <p id="password-hint" className="-mt-3 text-sm text-muted">
              At least 8 characters.
            </p>
          )}
          {state.error && <Notice kind="error">{state.error}</Notice>}
          <button disabled={pending} className="btn btn-primary w-full">
            {isSignup
              ? pending ? "Creating account…" : "Create account"
              : pending ? "Logging in…" : "Log in"}
          </button>
        </form>
      )}
      <p className="mt-6 text-muted">
        {isSignup ? "Already have an account?" : "New here?"}{" "}
        <Link
          href={isSignup ? "/login" : "/signup"}
          className="font-semibold text-water underline underline-offset-4"
        >
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
