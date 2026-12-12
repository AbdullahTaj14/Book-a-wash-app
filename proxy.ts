import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/env";

const MEMBERS_ONLY = ["/book", "/bookings"];
const GUESTS_ONLY = ["/login", "/signup"];

// Keeps the session cookie fresh and sends people to the right page early.
// Real access control is row level security plus the checks in each action.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();

  // Server Actions are POSTs to the page they run on; they check auth themselves.
  if (request.method !== "GET") return response;

  const { pathname } = request.nextUrl;
  if (!data && MEMBERS_ONLY.includes(pathname)) {
    return redirectWithCookies(request, response, `/login?next=${pathname}`);
  }
  if (data && GUESTS_ONLY.includes(pathname)) {
    return redirectWithCookies(request, response, "/book");
  }
  return response;
}

function redirectWithCookies(request: NextRequest, from: NextResponse, to: string) {
  const redirect = NextResponse.redirect(new URL(to, request.url));
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
