"use client";

import { useSearchParams } from "next/navigation";
import { Notice } from "@/app/components/notice";

/** Explains what happened after someone opens the link in the confirmation email. */
export function ConfirmNotice() {
  const confirm = useSearchParams().get("confirm");
  if (confirm !== "done" && confirm !== "expired") return null;

  return (
    <div className="mx-auto mb-8 max-w-sm">
      {confirm === "done" ? (
        <Notice kind="success">Your email is confirmed. Log in to book.</Notice>
      ) : (
        <Notice kind="error">
          That link has expired or was already used. Try logging in. If that doesn&rsquo;t
          work, sign up again to get a new link.
        </Notice>
      )}
    </div>
  );
}
