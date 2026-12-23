import { expect, test, type Page } from "@playwright/test";
import { getT } from "../../src/i18n";
import { getA } from "../../src/i18n/admin";
import { api, auth, clearLimits, pdf, phone, watch } from "./helpers";
import { randomUUID } from "node:crypto";

const a = getA("fr"), t = getT("fr"), main = (p: Page) => p.locator("main");
test.use({ storageState: auth("owner") });
test.describe.configure({ mode: "serial" });
test.beforeEach(clearLimits);
const press = (p: Page, name: string) => main(p).getByRole("button", { name, exact: true }).first().click();
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const name = `Règle ${randomUUID().slice(0, 6)}`, code = String(Date.now());

test("a product with a photo is added in one short form and sold at the counter", async ({ page }) => {
  const clean = watch(page), start = Date.now();
  await page.goto("/fr/admin/general/new");
  await page.locator("[name=name_fr]").fill(name);
  await press(page, a("save"));
  await expect(page.getByRole("alert").filter({ hasText: t("err.PRICE_REQUIRED") })).toBeVisible();
  await page.locator("[name=price]").fill("2,500");
  await page.locator("input[type=file]").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: png });
  await expect(main(page).locator("img")).toBeVisible();
  await page.locator('[name^="stock_"]').first().fill("10");
  await main(page).locator("summary").click();
  await page.locator("[name=cost]").fill("1");
  await page.locator("[name=barcode]").fill(code);
  await press(page, a("save"));
  await page.waitForURL("**/fr/admin/general");
  expect(Date.now() - start).toBeLessThan(60_000);
  await expect(page.getByText(name)).toBeVisible();
  await page.goto("/fr/admin/register");
  if (await main(page).getByRole("button", { name: a("cr.open"), exact: true }).count() === 2) await press(page, a("cr.open"));
  await expect(page.getByText(a("cr.expected")).first()).toBeVisible();
  await page.goto("/fr/admin/pos");
  const scan = main(page).getByLabel(a("pos.scan"));
  await scan.fill(code);
  await scan.press("Enter");
  await expect(main(page).getByText(name)).toBeVisible();
  await main(page).getByLabel(a("pos.given")).fill("5");
  await press(page, a("pos.pay"));
  await expect(page.getByText(a("pos.done"))).toBeVisible();
  await expect(page.getByRole("status").getByText("2,500").first()).toBeVisible();
  const { data: p } = await api().from("products").select("id, sold_count").eq("barcode", code).single(), { data: inv } = await api().from("inventory").select("on_hand").eq("product_id", p!.id);
  expect(inv!.map((x) => x.on_hand)).toContain(9);
  const [receipt] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: a("or.receipt") }).click()]);
  await expect(receipt.getByText("2,500").first()).toBeVisible();
  clean();
});

test("stock is corrected with a reason and moved between shops", async ({ page }) => {
  await page.goto("/fr/admin/inventory");
  const box = main(page).getByLabel(a("in.pick"));
  await box.fill(code); await box.press("Enter");
  await expect(main(page).locator("form strong").getByText(name)).toBeVisible();
  await main(page).getByLabel(a("in.kind")).selectOption("damaged");
  await page.locator("[name=qty]").fill("2");
  await press(page, a("save"));
  await expect(page.getByRole("alert").filter({ hasText: t("err.REASON_REQUIRED") })).toBeVisible();
  await page.locator("[name=reason]").fill(`Cassé ${code}`);
  await press(page, a("save"));
  await expect(main(page).getByText(`Cassé ${code}`)).toBeVisible();
  await page.goto("/fr/admin/transfers");
  const pick = main(page).getByLabel(a("in.pick"));
  await pick.fill(code); await pick.press("Enter");
  await main(page).locator("li input").fill("50");
  await press(page, a("tr.do"));
  await expect(main(page).getByRole("alert")).toBeVisible(); // more than the shelf holds
  await main(page).locator("li input").fill("3");
  await press(page, a("tr.do"));
  await expect(main(page).getByText(`${name} × 3`)).toBeVisible();
  const { data: p } = await api().from("products").select("id").eq("barcode", code).single(), { data: inv } = await api().from("inventory").select("on_hand").eq("product_id", p!.id);
  expect(inv!.map((x) => x.on_hand).sort()).toEqual([3, 4]);
});

test("a print request is quoted, accepted, produced, paid and collected", async ({ page, browser }) => {
  const c = await browser.newContext({ storageState: { cookies: [], origins: [] } }), guest = await c.newPage();
  await guest.goto("/fr/upload");
  await guest.locator("#pdf").setInputFiles({ name: "these.pdf", mimeType: "application/pdf", buffer: await pdf(6) });
  await expect(guest.getByText(t("upload.pages", { n: 6 }))).toBeVisible();
  await guest.locator("input[name=shop]").first().check();
  for (const [k, v] of Object.entries({ name: "Client Devis", phone: phone(), email: "devis@papyrus.test" })) await guest.locator(`[name=${k}]`).fill(v);
  await guest.locator("[name=whatsapp]").check();
  await guest.locator("[name=agree]").check();
  await guest.getByRole("button", { name: t("print.send") }).click();
  await guest.waitForURL(/\/order\/PAP-/);
  const ref = guest.url().match(/PAP-[A-Z0-9-]+/)![0];
  await page.goto("/fr/admin"); // new orders are the first thing the dashboard shows
  const job = main(page).getByRole("listitem").filter({ has: page.getByRole("link", { name: ref }) });
  // The file opens through a short-lived private link only.
  const [dl] = await Promise.all([page.waitForEvent("download"), job.getByRole("button", { name: a("or.download") }).click()]);
  expect(dl.suggestedFilename()).toBe("these.pdf");
  const { data: doc } = await api().from("uploaded_documents").select("path").eq("filename", "these.pdf").order("created_at", { ascending: false }).limit(1).single();
  expect((await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/documents/${doc!.path}`)).ok).toBe(false);
  await expect(job).toContainText("Client Devis");
  const view = await job.getByRole("link", { name: a("h.openPdf") }).getAttribute("href"), shown = await page.request.get(view!);
  expect(shown.headers()["content-type"]).toContain("application/pdf");
  expect((await guest.request.get(view!)).status()).toBe(404); // staff only
  await job.locator("[name=p_amount]").fill("45");
  await job.getByRole("button", { name: a("h.sendPrice") }).click();
  await expect(job).toContainText(a("h.waiting"));
  await main(page).getByRole("link", { name: ref }).click();
  await page.waitForURL("**/admin/orders/*");
  await expect(main(page).getByText(a("q.sent"), { exact: true })).toBeVisible();
  await guest.reload();
  await expect(guest.getByText("45,000").first()).toBeVisible();
  await guest.getByRole("button", { name: t("order.accept") }).click();
  await expect(guest.getByText(t("status.confirmed")).first()).toBeVisible();
  await page.reload();
  await expect(main(page).getByRole("link", { name: a("or.manual") }).first()).toHaveAttribute("href", /^(mailto:|https:\/\/wa\.me\/216)/);
  await press(page, a("or.act.in_production"));
  await expect(main(page).getByText(t("status.in_production")).first()).toBeVisible();
  // The rest is done from the first page, one button at a time.
  await page.goto("/fr/admin?step=work");
  await job.getByRole("button", { name: a("h.isReady") }).click();
  await expect(job).toHaveCount(0);
  await page.goto("/fr/admin?step=ready");
  await job.getByRole("button", { name: a("or.collect", { n: "45,000\u00a0DT" }) }).click();
  await expect(job).toHaveCount(0);
  await page.goto(`/fr/admin?q=${ref}`);
  await expect(main(page).getByText(t("status.collected")).first()).toBeVisible();
  await guest.reload();
  await expect(guest.getByText(t("status.collected")).first()).toBeVisible();
  const { data: o } = await api().from("orders").select("id, paid_m, payment_status").eq("ref", ref).single();
  expect(o).toMatchObject({ paid_m: 45000, payment_status: "paid" });
  // Without keys nothing is claimed as sent.
  const { data: n } = await api().from("notifications").select("status").eq("order_id", o!.id);
  expect(n!.length).toBeGreaterThan(5);
  expect(n!.some((x) => x.status === "sent")).toBe(false);
  const { data: d } = await api().from("uploaded_documents").select("delete_after").eq("order_id", o!.id).single();
  expect(Date.parse(d!.delete_after!) - Date.now()).toBeGreaterThan(29 * 86400_000);
  await c.close();
});

test("the owner adds an employee, who chooses a password and sees only their work", async ({ page, browser }) => {
  const email = `emp-${randomUUID().slice(0, 8)}@papyrus.test`, password = randomUUID();
  await page.goto("/fr/admin/employees");
  const form = main(page).locator("section form").first();
  await form.locator("[name=name]").fill("Employée Test");
  await form.locator("[name=email]").fill(email);
  await form.locator("[name=p_orders]").check();
  await form.getByRole("button", { name: a("add"), exact: true }).click();
  const link = new URL(await main(page).getByLabel(a("e.link")).inputValue()), c = await browser.newContext({ storageState: { cookies: [], origins: [] } }), p = await c.newPage();
  await p.goto(link.pathname + link.search);
  await p.getByRole("button", { name: t("auth.confirmBtn") }).click();
  await p.waitForURL("**/fr/reset");
  await p.locator("[name=password]").fill(password);
  await p.locator("[name=password2]").fill(password);
  await p.getByRole("button", { name: t("auth.save") }).click();
  await p.waitForURL("**/fr/admin");
  await expect(p.locator("aside nav a")).toHaveCount(6);
  const { data: u } = await api().from("staff").select("user_id").eq("email", email).single();
  await api().from("staff").update({ active: false }).eq("user_id", u!.user_id);
  await p.goto("/fr/admin/orders");
  await expect(p).toHaveURL(/\/admin\/login/); // switched off at once, even with an open session
  await c.close();
});

test("content, prices and the faculty logo are changed without code", async ({ page, browser }) => {
  await page.goto("/fr/admin/content?tab=home");
  const box = main(page).getByLabel(a("ct.facultyShow"));
  await box.uncheck();
  await main(page).locator("form").first().getByRole("button", { name: a("save"), exact: true }).click();
  await expect(main(page).getByText(a("saved"))).toBeVisible();
  const c = await browser.newContext({ storageState: { cookies: [], origins: [] } }), p = await c.newPage();
  await p.goto("/fr/student");
  await expect(p.locator('img[src*="faculte-medecine"]')).toHaveCount(0);
  await page.reload();
  await main(page).getByLabel(a("ct.facultyShow")).check();
  await main(page).locator("form").first().getByRole("button", { name: a("save"), exact: true }).click();
  await expect(main(page).getByText(a("saved"))).toBeVisible();
  await page.goto("/fr/admin/manage/promotions/new");
  for (const [k, v] of Object.entries({ name_fr: `Promo ${name}`, name_ar: "تخفيض تجريبي", value: "10" })) await page.locator(`[name=${k}]`).fill(v);
  await page.locator("[name=scope]").selectOption("product");
  await page.locator("[name=product_id]").selectOption({ label: name });
  await press(page, a("save"));
  await page.waitForURL("**/fr/admin/promotions");
  await expect(page.getByText(`Promo ${name}`)).toBeVisible();
  await p.goto(`/fr/shop?q=${encodeURIComponent(name)}`);
  await expect(p.getByText("2,250").first()).toBeVisible();
  await c.close();
});

test("money: expense, report, register count and CSV files", async ({ page }) => {
  await page.goto("/fr/admin/expenses");
  await page.locator("[name=p_category]").fill(`Papier ${code}`);
  await page.locator("[name=p_amount]").fill("7,5");
  await press(page, a("add"));
  await expect(main(page).getByRole("cell", { name: /Papier/ }).first()).toBeVisible();
  await page.goto("/fr/admin/reports");
  await expect(main(page).getByText(`Papier ${code}`).first()).toBeVisible();
  await expect(main(page).getByText("7,500").first()).toBeVisible();
  await page.goto("/fr/admin/register");
  await page.locator("[name=p_counted]").first().fill("1");
  await press(page, a("cr.close"));
  await expect(main(page).getByText(a("cr.diff")).first()).toBeVisible();
  for (const k of ["orders", "academic", "general", "inventory", "movements", "customers", "students", "expenses", "payments", "audit", "sales"]) {
    const r = await page.request.get(`/api/export/${k}`), body = await r.text();
    expect(r.status(), k).toBe(200);
    expect(body.startsWith("\uFEFF"), k).toBe(true);
    if (k === "general") { expect(body).toContain(name); const file = `sku;name_fr;price;category\nCSV-${code};Gomme CSV;0,800;stylos\n;Sans prix;;\n`; await page.goto("/fr/admin/general"); await main(page).locator("details summary").click(); await main(page).locator("input[type=file]").setInputFiles({ name: "p.csv", mimeType: "text/csv", buffer: Buffer.from(file) }); await expect(main(page).getByRole("status").filter({ hasText: a("p.imported", { n: 1, e: 1, d: "(3)" }) })).toBeVisible(); }
  }
});

test("a product is duplicated, archived and deleted", async ({ page }) => {
  await page.goto(`/fr/admin/general?q=CSV-${code}`);
  await press(page, a("duplicate"));
  await page.waitForURL(/general\/[0-9a-f-]{36}$/);
  await expect(page.locator("[name=name_fr]")).toHaveValue("Gomme CSV (2)");
  await page.goto(`/fr/admin/general?q=CSV-${code}`);
  await press(page, a("archive"));
  await expect(main(page).getByText(a("none"))).toBeVisible();
  await page.goto(`/fr/admin/general?q=CSV-${code}&archived=1`);
  await press(page, a("delete"));
  await press(page, a("delete"));
  await expect(main(page).getByText(a("none"))).toBeVisible();
});
