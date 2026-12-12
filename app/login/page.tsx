import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/app/components/auth-form";
import { ConfirmNotice } from "./confirm-notice";

export const metadata: Metadata = { title: "Log in" };

export default function Page() {
  return (
    <>
      <Suspense fallback={null}>
        <ConfirmNotice />
      </Suspense>
      <AuthForm mode="login" />
    </>
  );
}
