import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import type { Database } from "../../src/lib/database.types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("End-to-end tests only run against a local Supabase");
export const api = () => createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
export const anon = () => createClient<Database>(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
export const auth = (who: "owner" | "manager" | "clerk") => `tests/.auth/${who}.json`;
export const clearLimits = async () => { await api().from("rate_limits").delete().neq("key", ""); };
export const phone = () => `2${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;

export async function makeStaff(role: "owner" | "manager" | "employee", shop: string | null, permissions: string[]) {
  const email = `${role}-${randomUUID().slice(0, 8)}@papyrus.test`, password = randomUUID();
  const { data, error } = await api().auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const { error: e } = await api().from("staff").insert({ user_id: data.user.id, full_name: `Test ${role}`, email, role, shop_id: shop, permissions });
  if (e) throw e;
  return { email, password };
}
export async function makeStudent() {
  const email = `student-${randomUUID().slice(0, 8)}@papyrus.test`, password = randomUUID(), { data: y } = await api().from("academic_years").select("id").order("number").limit(1).single();
  const { error } = await api().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { kind: "student", full_name: "Étudiante Test", phone: phone(), year_id: y!.id, locale: "fr" } });
  if (error) throw error;
  return { email, password };
}
export async function signIn(page: Page, u: { email: string; password: string }, l = "fr") {
  await page.goto(`/${l}/login`);
  await page.locator("[name=email]").fill(u.email);
  await page.locator("[name=password]").fill(u.password);
  await page.locator("[name=password]").press("Enter");
  await page.waitForURL(`**/${l}/account`);
}
export async function pdf(pages = 3) {
  const d = await PDFDocument.create();
  for (let i = 0; i < pages; i++) d.addPage().drawText(`Page ${i + 1}`);
  return Buffer.from(await d.save());
}
/** Fails the test on any script error or browser console error. */
export function watch(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${page.url()}: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
  return () => expect(errors).toEqual([]);
}
export const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** The latest message in the local mail catcher for one address. */
export async function mail(to: string) {
  for (let i = 0; i < 30; i++) {
    const r = (await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)).json()) as { messages?: { ID: string }[] };
    if (r.messages?.[0]) return ((await (await fetch(`http://127.0.0.1:54324/api/v1/message/${r.messages[0].ID}`)).json()) as { HTML: string; Subject: string });
    await new Promise((x) => setTimeout(x, 500));
  }
  throw new Error(`No message for ${to}`);
}
