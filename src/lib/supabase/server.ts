import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

/** Acts as the signed-in person. Row Level Security applies. */
export const userClient = cache(async () => {
  const jar = await cookies();
  return createServerClient<Database>(env.supabaseUrl, env.publishableKey, {
    cookieOptions: env.authCookies,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => {
        try { all.forEach(({ name, value, options }) => jar.set(name, value, options)); }
        catch { /* Pages can't write cookies; the proxy refreshes the session instead. */ }
      },
    },
  });
});
/** Acts as an anonymous visitor: public catalogue only. */
export const publicClient = cache(() => createClient<Database>(env.supabaseUrl, env.publishableKey, { auth: { persistSession: false, autoRefreshToken: false } }));
/** Bypasses Row Level Security. Only call after the caller's right to act has been checked. */
export const serviceClient = cache(() => createClient<Database>(env.supabaseUrl, env.secretKey, { auth: { persistSession: false, autoRefreshToken: false } }));
