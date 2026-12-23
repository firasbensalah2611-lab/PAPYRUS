import { expect, test } from "@playwright/test";
import { anon, api, clearLimits } from "./helpers";
import { createHash } from "node:crypto";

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
