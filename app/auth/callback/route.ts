import { NextResponse, type NextRequest } from "next/server";
import { userClient } from "@/lib/supabase";

/** Where the link in the confirmation email lands. Logs the customer in. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));

  // Supabase sends a code only when the link was valid.
  const code = searchParams.get("code");
  if (!code) return to("/login?confirm=expired");

  const flowId = searchParams.get("sb_flow_id");
  const supabase = await userClient();
  const { error } = await supabase.auth.exchangeCodeForSession(
    code,
    flowId ? { flowId } : undefined,
  );
  // Fails when the email is opened on another device. The address is confirmed
  // by then, so they only need to log in.
  return to(error ? "/login?confirm=done" : "/book");
}
