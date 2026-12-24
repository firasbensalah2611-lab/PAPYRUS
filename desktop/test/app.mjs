/**
 * Drives the real app against a local copy of the site, never the live one.
 * From the repository root, with local Supabase and `next start -p 3100` running:
 *   xvfb-run node --env-file=.env.local desktop/test/app.mjs
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { PDFDocument } from "pdf-lib";
import { _electron, chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3100", supa = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/127\.0\.0\.1|localhost/.test(supa)) throw new Error("This test only runs against a local Supabase");
const dir = path.resolve(import.meta.dirname, ".."), shots = process.env.SHOTS, executablePath = createRequire(path.join(dir, "main.js"))("electron");
const sb = createClient(supa, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const user = { email: `owner-${randomUUID().slice(0, 8)}@papyrus.test`, password: randomUUID() }, data = mkdtempSync(path.join(tmpdir(), "papyrus-app-"));
const { data: made, error } = await sb.auth.admin.createUser({ ...user, email_confirm: true });
if (error) throw error;
{ const { error: e } = await sb.from("staff").insert({ user_id: made.user.id, full_name: "Test owner", email: user.email, role: "owner", permissions: [] }); if (e) throw e; }

const log = [];
async function launch(url = base) {
  const app = await _electron.launch({ executablePath, args: ["--no-sandbox", `--user-data-dir=${data}`, dir], env: { ...process.env, PAPYRUS_URL: url, PAPYRUS_LOOK_MS: "1500", PAPYRUS_LOG: "1" } });
  app.process().stdout.on("data", (d) => log.push(String(d)));
  await app.evaluate(({ shell }) => { globalThis.opened = []; shell.openExternal = async (u) => { globalThis.opened.push(u); }; });
  return { app, page: await app.firstWindow() };
}
const until = async (what, f, ms = 15000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 200))) { const v = await f(); if (v) return v; } throw new Error(`Timed out: ${what}`); };
const step = (s) => console.log("ok -", s), shot = (p, n) => shots && p.screenshot({ path: path.join(shots, `${n}.png`) });

let { app, page } = await launch();
await page.waitForURL("**/fr/admin/login");
await page.locator("[name=email]").fill(user.email);
await page.locator("[name=password]").fill(user.password);
await page.locator("[name=password]").press("Enter");
await page.waitForURL("**/fr/admin");
step("opens on the login page and signs in");
await new Promise((r) => setTimeout(r, 3500));
assert.equal(log.join("").includes("ALERT"), false, "orders already there are not announced");

const name = `Client ${randomUUID().slice(0, 6)}`, b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] }), web = await b.newPage();
await sb.from("rate_limits").delete().neq("key", "");
const doc = await PDFDocument.create(); doc.addPage().drawText("Cours");
await web.goto(`${base}/fr/upload`);
await web.locator("#pdf").setInputFiles({ name: "cours.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) });
await web.getByText("cours.pdf").first().waitFor();
await web.locator("input[name=shop]").first().check();
for (const [k, v] of Object.entries({ name, phone: "20123456", email: "app@papyrus.test" })) await web.locator(`[name=${k}]`).fill(v);
await web.locator("[name=agree]").check();
await web.locator("main form button[type=submit], main form button:not([type])").last().click();
await web.waitForURL(/\/fr\/order\/PAP-/);
await b.close();
await until("alert", () => log.join("").includes(name));
step("a customer's order on the website raises an alert in the app");

await page.reload();
const card = page.locator("main li", { hasText: name });
await card.waitFor(); await shot(page, "orders");
const [pdf] = await Promise.all([app.waitForEvent("window"), card.locator('a[href^="/api/document/"]').click()]);
await until("PDF address", () => pdf.url().includes("/storage/v1/object/sign/"));
await new Promise((r) => setTimeout(r, 2500));
const frames = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((w) => w.webContents.getURL().includes("/storage/")).webContents.mainFrame.framesInSubtree.map((f) => f.url));
assert.ok(frames.some((u) => u.startsWith("chrome-extension://")), `the PDF viewer is showing: ${frames}`);
if (shots) { const png = await app.evaluate(async ({ BrowserWindow }) => (await BrowserWindow.getAllWindows().find((w) => w.webContents.getURL().includes("/storage/")).webContents.capturePage()).toPNG().toString("base64")); (await import("node:fs")).writeFileSync(path.join(shots, "pdf.png"), Buffer.from(png, "base64")); }
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((w) => w.webContents.getURL().includes("/storage/")).close());
step("the PDF opens in its own window");

const saved = path.join(data, "saved.pdf");
await app.evaluate(({ session }, f) => { session.defaultSession.on("will-download", (_, item) => item.setSavePath(f)); }, saved);
await card.getByRole("button", { name: "Télécharger" }).click();
await until("download", () => existsSync(saved));
assert.match(page.url(), /\/fr\/admin$/);
step("the PDF downloads and the dashboard stays open");

await card.locator('a[href^="tel:"]').dispatchEvent("click");
await until("phone link", async () => (await app.evaluate(() => globalThis.opened)).some((u) => u.startsWith("tel:")));
step("phone numbers go to Windows");
await page.locator('header a[href="/fr/home"]').dispatchEvent("click");
await until("customer site outside", async () => (await app.evaluate(() => globalThis.opened)).some((u) => u.endsWith("/fr/home")));
await until("back to the dashboard", () => /\/fr\/admin$/.test(page.url()));
step("the customers' site opens in the normal browser and the dashboard stays");
await app.close();

({ app, page } = await launch());
await page.locator("main li", { hasText: name }).waitFor();
step("still signed in after closing and opening again");
await page.goto(`${base}/ar/admin`);
await new Promise((r) => setTimeout(r, 500));
await app.close();
({ app, page } = await launch());
await page.waitForURL("**/ar/admin");
step("remembers the language");
await page.locator("header form button").last().click();
await page.waitForURL("**/ar/admin/login");
step("signing out shows the dashboard login");
await app.close();

({ app, page } = await launch("http://127.0.0.1:9"));
await until("offline page", () => page.url().startsWith("file:"));
assert.equal(await page.locator("div:visible").count(), 1); await shot(page, "offline");
step("shows a clear page without internet");
await app.close();
