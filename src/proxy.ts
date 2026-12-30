import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isLocale, type Locale } from "@/i18n";
import { env } from "@/lib/env";

function preferred(req: NextRequest): Locale {
  const c = req.cookies.get("papyrus_lang")?.value;
  if (isLocale(c)) return c;
  for (const part of (req.headers.get("accept-language") ?? "").split(",")) {
    const l = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(l)) return l;
  }
  return "fr";
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const first = pathname.split("/")[1];
  if (!isLocale(first)) return NextResponse.redirect(new URL(`/${preferred(req)}${pathname === "/" ? "" : pathname}${search}`, req.url));

  const nonce = btoa(crypto.randomUUID());
  const supa = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const dev = process.env.NODE_ENV !== "production";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supa}`,
    "font-src 'self'",
    `connect-src 'self' ${supa} https://plausible.io${dev ? " ws:" : ""}`,
    `frame-src 'self' ${supa}`,
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ].join("; ");
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("x-locale", first);
  headers.set("x-path", pathname);
  headers.set("content-security-policy", csp);

  let res = NextResponse.next({ request: { headers } });
  if (supa && req.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    const sb = createServerClient(supa, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "", {
      cookieOptions: env.authCookies,
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (all) => {
          all.forEach(({ name, value }) => req.cookies.set(name, value));
          headers.set("cookie", req.cookies.toString());
          res = NextResponse.next({ request: { headers } });
          all.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    });
    await sb.auth.getClaims(); // refreshes an expiring session
  }
  res.headers.set("content-security-policy", csp);
  if (req.cookies.get("papyrus_lang")?.value !== first) res.cookies.set("papyrus_lang", first, { maxAge: 31536000, sameSite: "lax", path: "/" });
  return res;
}
export const config = { matcher: ["/((?!api|_next/static|_next/image|.*\\.(?:svg|png|jpg|webp|ico|txt|xml|webmanifest)$).*)"] };
