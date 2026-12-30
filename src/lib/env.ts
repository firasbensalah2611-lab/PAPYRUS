import "server-only";
/** Server settings. Missing optional services are reported, never faked. */
const need = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Missing environment variable ${k}. See .env.example.`);
  return v;
};
export const env = {
  get supabaseUrl() { return need("NEXT_PUBLIC_SUPABASE_URL"); },
  get publishableKey() { return need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"); },
  get secretKey() { return need("SUPABASE_SECRET_KEY"); },
  get appSecret() {
    const v = need("APP_SECRET");
    if (v.length < 32) throw new Error("APP_SECRET must be at least 32 characters long.");
    return v;
  },
  get cronSecret() { return need("CRON_SECRET"); },
  /** Sign-in cookies: never readable by scripts, and sent over https only on the live site. */
  get authCookies() { return { httpOnly: true, sameSite: "lax", secure: this.siteUrl.startsWith("https"), path: "/" } as const; },
  /** Shared with the second address, so it can say which visitor a request comes from. */
  get proxySecret() { const v = process.env.PROXY_SECRET; return v && v.length >= 32 ? v : null; },
  get siteUrl() { return (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, ""); },
  /** The address put in emails and staff links, when it differs from the site's main one. */
  get linkUrl() { return process.env.LINK_URL?.replace(/\/$/, "") || this.siteUrl; },
  /** Resend when it is configured, otherwise a Gmail address with an app password. */
  get email() {
    const { RESEND_API_KEY: key, EMAIL_FROM: from, GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = process.env;
    if (key && from) return { via: "resend" as const, key, from };
    return user && pass ? { via: "gmail" as const, user, pass: pass.replace(/\s/g, ""), from: `PAPYRUS <${user}>` } : null;
  },
  get whatsapp() {
    return process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
      ? { token: process.env.WHATSAPP_TOKEN, phoneId: process.env.WHATSAPP_PHONE_NUMBER_ID, version: process.env.WHATSAPP_API_VERSION || "v23.0" } : null;
  },
};
