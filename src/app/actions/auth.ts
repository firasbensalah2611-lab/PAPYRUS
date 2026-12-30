"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { EmailOtpType } from "@supabase/supabase-js";
import { z } from "zod";
import { isLocale, locales, type Locale } from "@/i18n";
import { allow, allowShared } from "@/lib/access";
import { getUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { dbError, fail, ok, type Result } from "@/lib/result";
import { userClient } from "@/lib/supabase/server";

/** Only addresses inside this site, so a link can't send someone elsewhere after logging in. */
const safeNext = (n: unknown, or: string) => (typeof n === "string" && /^\/[a-z0-9/_-]*$/i.test(n) && !n.startsWith("//") ? n : or);
const asLocale = (l: unknown): Locale => (isLocale(l) ? l : "fr");
const first = (e: z.ZodError) => { const m = e.issues[0]?.message ?? ""; return fail(/^[A-Z_]+$/.test(m) ? m : "GENERIC"); };
const email = z.email({ error: "EMAIL_REQUIRED" }).trim().toLowerCase().max(200, "EMAIL_REQUIRED"), password = z.string({ error: "WEAK_PASSWORD" }).min(8, "WEAK_PASSWORD").max(72, "WEAK_PASSWORD");

export async function login(input: { email: string; password: string; next?: string; locale: string }): Promise<Result<string>> {
  const p = z.object({ email, password: z.string().min(1, "BAD_LOGIN").max(200) }).safeParse(input);
  if (!p.success) return first(p.error);
  if (!(await allowShared("login")) || !(await allow("login-mail", 10, 900, `mail:${p.data.email}`))) return fail("RATE_LIMIT");
  const sb = await userClient(), { data, error } = await sb.auth.signInWithPassword(p.data);
  if (error) return fail(error.code === "email_not_confirmed" ? "EMAIL_NOT_VERIFIED" : error.status === 429 ? "RATE_LIMIT" : "BAD_LOGIN");
  const { data: staff } = await sb.from("staff").select("role").eq("user_id", data.user.id).eq("active", true).maybeSingle();
  revalidatePath("/", "layout");
  return ok(`/${asLocale(input.locale)}${safeNext(input.next, staff ? "/admin" : "/account")}`);
}
export async function register(input: unknown): Promise<Result> {
  const p = z.object({
    name: z.string().trim().min(2, "NAME_REQUIRED").max(120, "NAME_REQUIRED"), phone: z.string().trim().min(8, "PHONE_REQUIRED").max(30, "PHONE_REQUIRED"), email,
    year: z.uuid({ error: "YEAR_REQUIRED" }), password, agree: z.literal(true, { error: "AGREE_REQUIRED" }), locale: z.enum(locales),
  }).safeParse(input);
  if (!p.success) return first(p.error);
  if (!(await allowShared("register")) || !(await allow("register-mail", 4, 3600, `mail:${p.data.email}`))) return fail("RATE_LIMIT");
  const d = p.data;
  const { error } = await (await userClient()).auth.signUp({
    email: d.email, password: d.password,
    options: { emailRedirectTo: `${env.siteUrl}/${d.locale}/account`, data: { kind: "student", full_name: d.name, phone: d.phone, year_id: d.year, locale: d.locale } },
  });
  // An address that already has an account gets the same answer as a new one.
  if (error && error.code !== "user_already_exists") { console.error("sign up", error.code); return fail(error.code === "weak_password" ? "WEAK_PASSWORD" : error.status === 429 ? "RATE_LIMIT" : "GENERIC"); }
  return ok(undefined);
}
export async function forgot(input: { email: string; locale: string }): Promise<Result> {
  const p = email.safeParse(input.email);
  if (!p.success) return fail("EMAIL_REQUIRED");
  if (!(await allowShared("forgot")) || !(await allow("forgot-mail", 4, 3600, `mail:${p.data}`))) return fail("RATE_LIMIT");
  const { error } = await (await userClient()).auth.resetPasswordForEmail(p.data, { redirectTo: `${env.siteUrl}/${asLocale(input.locale)}/reset` });
  if (error) console.error("password reset", error.code);
  return ok(undefined);
}
/** Runs from a button, not on opening the link, because mail scanners open links and would use them up. */
export async function confirmLink(input: { token: string; type: string; next?: string; locale: string }): Promise<Result<string>> {
  const types: EmailOtpType[] = ["signup", "email", "recovery", "invite", "email_change"], type = types.find((x) => x === input.type);
  if (!type || !input.token || !(await allowShared("confirm"))) return fail("LINK_BAD");
  const { error } = await (await userClient()).auth.verifyOtp({ type, token_hash: String(input.token) });
  if (error) return fail("LINK_BAD");
  revalidatePath("/", "layout");
  return ok(`/${asLocale(input.locale)}${type === "recovery" || type === "invite" ? "/reset" : safeNext(input.next, "/account")}`);
}
export async function setPassword(input: { password: string; password2: string; locale: string }): Promise<Result<string>> {
  const p = password.safeParse(input.password);
  if (!p.success) return fail("WEAK_PASSWORD");
  if (input.password !== input.password2) return fail("PASSWORD_MISMATCH");
  if (!(await getUser())) return fail("LINK_BAD");
  const sb = await userClient(), { data, error } = await sb.auth.updateUser({ password: p.data });
  if (error && error.code !== "same_password") return fail(error.code === "weak_password" ? "WEAK_PASSWORD" : "GENERIC");
  await sb.auth.signOut({ scope: "others" });
  const { data: staff } = await sb.from("staff").select("role").eq("user_id", data.user?.id ?? (await getUser())!.id).eq("active", true).maybeSingle();
  return ok(`/${asLocale(input.locale)}${staff ? "/admin" : "/account"}`);
}
export async function logout(locale: string) {
  await (await userClient()).auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect(`/${asLocale(locale)}/login`);
}
export async function saveProfile(input: unknown): Promise<Result> {
  const p = z.object({ name: z.string().trim().min(2, "NAME_REQUIRED").max(120, "NAME_REQUIRED"), phone: z.string().trim().min(8, "PHONE_REQUIRED").max(30, "PHONE_REQUIRED"), year: z.uuid({ error: "YEAR_REQUIRED" }), locale: z.enum(locales), whatsapp: z.boolean() }).safeParse(input);
  if (!p.success) return first(p.error);
  const u = await getUser();
  if (!u) return fail("FORBIDDEN");
  const d = p.data, { error } = await (await userClient()).from("students").update({ full_name: d.name, phone: d.phone, year_id: d.year, locale: d.locale, whatsapp_consent: d.whatsapp }).eq("user_id", u.id);
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok(undefined);
}
export async function claimOrders(): Promise<Result<number>> {
  const { data, error } = await (await userClient()).rpc("claim_guest_orders");
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok(data ?? 0);
}
