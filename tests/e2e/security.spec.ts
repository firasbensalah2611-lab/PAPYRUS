import { expect, test } from "@playwright/test";
import { anon, api, auth, clearLimits, pdf, phone } from "./helpers";
import { getT } from "../../src/i18n";
import { getA } from "../../src/i18n/admin";
import { createHash, randomUUID } from "node:crypto";

const t = getT("fr");

test.beforeAll(clearLimits);
test("private tables stay closed to the public key", async () => {
  const sb = anon();
  for (const x of ["orders", "order_items", "customers", "payments", "uploaded_documents", "staff", "students", "product_costs", "products", "inventory", "audit_logs", "notifications", "contact_messages", "expenses", "cash_sessions", "quotations", "rate_limits"] as const) {
    const { data } = await sb.from(x).select("*").limit(1);
    expect(data ?? [], x).toEqual([]);
  }
  for (const [fn, args] of [["place_order", { p: {} }], ["claim_notifications", { p_limit: 1 }], ["report", { p_from: "2026-01-01", p_to: "2026-01-02" }], ["documents_due", {}], ["price_cart", { p_items: [], p_student: true }]] as const) expect((await sb.rpc(fn as "place_order", args as never)).error, fn).not.toBeNull();
  expect((await sb.from("products").insert({ department: "general", slug: "x", sku: "x", name_fr: "x", price_m: 1 })).error).not.toBeNull();
  expect((await sb.from("settings").update({ value: 1 }).eq("key", "upload_max_mb").select()).data ?? []).toEqual([]);
});
test("a self-made account never becomes staff", async () => {
  const sb = anon(), email = `evil-${Date.now()}@papyrus.test`;
  await sb.auth.signUp({ email, password: "a-long-password-1", options: { data: { role: "owner", kind: "staff" } } });
  expect((await api().from("staff").select("user_id").eq("email", email)).data).toEqual([]);
});
test("headers, scheduled jobs and exports are protected", async ({ request }) => {
  const h = (await request.get("/fr/home")).headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-powered-by"]).toBeUndefined();
  for (const j of ["notifications", "cleanup"]) { expect((await request.get(`/api/cron/${j}`)).status()).toBe(401); expect((await request.get(`/api/cron/${j}`, { headers: { authorization: "Bearer wrong" } })).status()).toBe(401); }
  expect((await request.get("/api/export/orders")).status()).toBe(403);
  const r = await request.get("/fr/admin/orders", { maxRedirects: 0 }).catch(() => null);
  if (r) expect(await r.text()).not.toContain("PAP-");
});
test("old PDFs are deleted by the nightly job and recorded", async ({ request }) => {
  const sb = api(), path = `test/${Date.now()}.pdf`, sent = Buffer.from("%PDF-1.4 old");
  await sb.storage.from("documents").upload(path, sent, { contentType: "application/pdf" });
  const { data: d } = await sb.from("uploaded_documents").insert({ path, filename: "vieux.pdf", session_hash: createHash("sha256").update(path).digest("hex"), status: "valid", created_at: new Date(Date.now() - 2 * 86400_000).toISOString() }).select("id").single();
  const r = await request.get("/api/cron/cleanup", { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
  expect(r.status()).toBe(200);
  expect(((await r.json()) as { deleted: number }).deleted).toBeGreaterThan(0);
  expect((await sb.from("uploaded_documents").select("status").eq("id", d!.id).single()).data!.status).toBe("deleted");
  expect((await sb.storage.from("documents").download(path)).error).not.toBeNull();
  expect((await sb.from("audit_logs").select("id").eq("action", "retention_cleanup")).data!.length).toBeGreaterThan(0);
});
test("robots, sitemap and share image", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /*/admin");
  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).toContain("/ar/student/product/anatomie-notes");
  expect(map).not.toContain("/admin");
  expect((await request.get("/og.png")).status()).toBe(200);
});

test("a file without an order is shown to the owner only, and can be downloaded", async ({ browser }) => {
  const id = randomUUID(), name = `seul-${id.slice(0, 6)}.pdf`, path = `test/${id}.pdf`;
  await api().storage.from("documents").upload(path, await pdf(2), { contentType: "application/pdf" });
  await api().from("uploaded_documents").insert({ id, session_hash: "x".repeat(64), path, filename: name, status: "valid", pages: 2, size_bytes: 900 });
  for (const [who, seen] of [["owner", 1], ["manager", 0]] as const) {
    const c = await browser.newContext({ storageState: auth(who) }), p = await c.newPage();
    await p.goto("/fr/admin/uploads");
    const row = p.locator("main tr").filter({ hasText: name });
    await expect(row).toHaveCount(seen);
    expect((await p.request.get(`/api/document/${id}`)).status()).toBe(seen ? 200 : 404);
    if (seen) {
      await expect(row).toContainText("Sans commande");
      const [dl] = await Promise.all([p.waitForEvent("download"), row.getByRole("button", { name: "Télécharger" }).click()]);
      expect(dl.suggestedFilename()).toBe(name);
    }
    await c.close();
  }
  await api().storage.from("documents").remove([path]);
  await api().from("uploaded_documents").delete().eq("id", id);
});

test("the owner decides whether a kept file belongs to an order, and can change their mind", async ({ browser }) => {
  const id = randomUUID(), path = `test/${id}.pdf`, ref = `PAP-T${id.slice(0, 3)}-${id.slice(9, 13)}`.toUpperCase(), a = getA("fr");
  const { data: shop } = await api().from("shops").select("id").limit(1).single();
  const { data: o, error } = await api().from("orders").insert({ ref, shop_id: shop!.id, department: "printing", channel: "online", customer_type: "guest", full_name: "Client Sans Fichier", status: "awaiting_confirmation" }).select("id").single();
  expect(error).toBeNull();
  await api().storage.from("documents").upload(path, await pdf(2), { contentType: "application/pdf" });
  await api().from("uploaded_documents").insert({ id, session_hash: "y".repeat(64), path, filename: "probable.pdf", status: "valid", pages: 2, size_bytes: 900, suggested_order: o!.id });
  const linked = async () => (await api().from("uploaded_documents").select("order_id, suggested_order").eq("id", id).single()).data;
  const c = await browser.newContext({ storageState: auth("owner") }), p = await c.newPage(), card = p.locator("main li").filter({ hasText: ref });
  const press = async (name: string, times = 1) => { for (let i = 0; i < times; i++) await card.getByRole("button", { name, exact: true }).click(); };
  await p.goto(`/fr/admin?q=${ref}`);
  await expect(card).toContainText(a("h.maybeFile"));
  await press(a("h.fileYes"));
  await expect(card).not.toContainText(a("h.maybeFile"));
  await expect(card).toContainText("probable.pdf");
  expect(await linked()).toEqual({ order_id: o!.id, suggested_order: o!.id });
  await press(a("h.wrongFile"), 2);
  await expect(card).toContainText(a("h.maybeFile"));
  await press(a("h.fileNo"), 2);
  await expect(card).not.toContainText("probable.pdf");
  expect(await linked()).toEqual({ order_id: null, suggested_order: null });
  await c.close();
  await api().storage.from("documents").remove([path]);
  await api().from("uploaded_documents").delete().eq("id", id);
  await api().from("orders").delete().eq("id", o!.id);
});

test("many people behind one address can order at the same time, one phone can't flood", async ({ browser }) => {
  test.setTimeout(180_000);
  const order = async (tel: string) => {
    const c = await browser.newContext({ storageState: { cookies: [], origins: [] } }), p = await c.newPage();
    await p.goto("/fr/upload");
    await p.locator("[name=noFile]").check();
    await p.locator("input[name=shop]").first().check();
    for (const [k, v] of Object.entries({ name: "Client Foule", phone: tel, email: "foule@papyrus.test" })) await p.locator(`[name=${k}]`).fill(v);
    await p.locator("[name=agree]").check();
    await p.getByRole("button", { name: t("print.send") }).click();
    await expect(p.getByText(t("err.RATE_LIMIT")).or(p.getByText(t("order.tbd"))).first()).toBeVisible();
    const placed = /\/order\/PAP-/.test(p.url());
    await c.close();
    return placed;
  };
  const start = Date.now(), all: boolean[] = [];
  for (let i = 0; i < 4; i++) all.push(...await Promise.all(Array.from({ length: 6 }, () => order(phone()))));
  expect(all.filter(Boolean)).toHaveLength(24);
  console.log(`24 orders, 6 at a time: ${Date.now() - start} ms`);
  const tel = phone(), flood = [];
  for (let i = 0; i < 13; i++) flood.push(await order(tel));
  expect(flood).toEqual([...Array(12).fill(true), false]);
});
