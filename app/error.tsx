"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => console.error(error), [error]);

  return (
    <div>
      <h1 className="text-3xl">This page didn&rsquo;t load</h1>
      <p className="mt-3 text-muted">Check your connection, then try again.</p>
      <button onClick={() => retry()} className="btn btn-primary mt-6">
        Try again
      </button>
    </div>
  );
}
