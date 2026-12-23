import { expect, test } from "@playwright/test";
import { api, auth, overflow, watch } from "./helpers";

const modules = ["", "/summary", "/orders", "/quotations", "/uploads", "/pos", "/customers", "/students", "/academic", "/general", "/printing", "/promotions", "/inventory", "/transfers", "/register", "/expenses", "/reports", "/employees", "/shops", "/notifications", "/content", "/settings", "/audit"];
const more = ["/academic?tab=packages", "/academic?tab=universities", "/academic?tab=years", "/academic?tab=subjects", "/academic?tab=categories", "/general?tab=categories", "/general/new", "/academic/new?package=1", "/printing?tab=options", "/printing?tab=rates", "/content?tab=home", "/content?tab=banners", "/content?tab=announcements", "/content?tab=testimonials", "/content?tab=messages", "/settings?tab=templates",
  ...["universities", "academic_years", "subjects", "categories", "print_services", "print_options", "print_rates", "shops", "banners", "announcements", "testimonials", "promotions"].map((r) => `/manage/${r}/new`), "/manage/content_pages/about"];
test.use({ storageState: auth("owner") });
for (const [l, width] of [["fr", 1360], ["ar", 390], ["en", 390], ["ar", 1360]] as const)
  test(`23 modules open for the owner: ${l}, ${width}px`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height: 860 });
    const clean = watch(page), bad: string[] = [];
    for (const m of [...modules, ...more]) {
      const r = await page.goto(`/${l}/admin${m}`), o = await overflow(page), h = await page.locator("main h1").count(), raw = (await page.locator("main").innerText()).match(/\b(m|f|or|o|rp|ps|ct|s|r|n|k|d|t|status|pay|err)\.[a-z_]+\b/g);
      if (r?.status() !== 200 || o > 0 || h !== 1 || raw) bad.push(`${m || "/"}: status ${r?.status()}, overflow ${o}, headings ${h}${raw ? `, untranslated ${raw}` : ""}`);
    }
    expect(bad).toEqual([]);
    clean();
  });
test("each role sees only its own modules", async ({ browser }) => {
  for (const [who, n] of [["owner", 23], ["manager", 0], ["clerk", 0]] as const) {
    const c = await browser.newContext({ storageState: auth(who) }), p = await c.newPage();
    await p.goto("/fr/admin");
    const got = await p.locator("aside nav a").count();
    if (who === "owner") expect(got).toBe(n);
    if (who === "manager") { expect(got).toBe(15); await p.goto("/fr/admin/settings"); await expect(p).toHaveURL(/denied=1/); }
    if (who === "clerk") { expect(got).toBe(2); for (const m of ["orders", "reports", "employees", "inventory", "audit"]) { await p.goto(`/fr/admin/${m}`); await expect(p).toHaveURL(/denied=1/); } for (const k of ["orders", "sales", "audit", "customers"]) expect((await p.request.get(`/api/export/${k}`)).status()).toBe(403); }
    await c.close();
  }
  expect((await api().from("staff").select("user_id")).data!.length).toBeGreaterThan(2);
});
