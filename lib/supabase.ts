import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

/** Acts as the signed-in customer. Row level security applies to every query. */
export async function userClient() {
  const cookieStore = await cookies();
  // Supabase checks the session against the clock, so keep it out of prerenders.
  await io();
  const { url, key } = supabaseEnv();

  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can't write cookies. proxy.ts refreshes the session.
        }
      },
    },
  });
}

/** No session, public data only. Safe to use inside "use cache". */
export function publicClient() {
  const { url, key } = supabaseEnv();
  return createClient(url, key, { auth: { persistSession: false } });
}
