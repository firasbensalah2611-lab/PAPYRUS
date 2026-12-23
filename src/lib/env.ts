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
  get siteUrl() { return (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, ""); },
  get email() { return process.env.RESEND_API_KEY && process.env.EMAIL_FROM ? { key: process.env.RESEND_API_KEY, from: process.env.EMAIL_FROM } : null; },
  get whatsapp() {
    return process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
      ? { token: process.env.WHATSAPP_TOKEN, phoneId: process.env.WHATSAPP_PHONE_NUMBER_ID, version: process.env.WHATSAPP_API_VERSION || "v23.0" } : null;
  },
};
