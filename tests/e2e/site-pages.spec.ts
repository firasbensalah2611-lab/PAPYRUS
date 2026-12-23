import { expect, test } from "@playwright/test";
import { clearLimits, makeStudent, overflow, signIn, watch } from "./helpers";

const pages = ["?choose=1", "/home", "/shop", "/shop?q=zzz", "/shop/stylo-bleu", "/printing", "/upload", "/locations", "/track", "/contact", "/about", "/faq", "/terms", "/privacy", "/cookies", "/cart", "/login", "/register", "/forgot", "/student", "/student/years", "/student/subjects", "/student/materials", "/student/exams", "/student/exam-prep", "/student/packages", "/student/product/pack-anatomie", "/student/years/20000000-0000-4000-8000-000000000002", "/student/subjects/30000000-0000-4000-8000-000000000001"];
const priv = ["/account", "/account/orders", "/account/favorites", "/account/profile", "/checkout"];
test.beforeAll(clearLimits);
for (const l of ["fr", "ar", "en"]) for (const width of [390, 1360])
  test(`every page: ${l}, ${width}px`, async ({ page }) => {
    test.setTimeout(200_000);
    await page.setViewportSize({ width, height: 860 });
    const clean = watch(page), bad: string[] = [], links = new Set<string>();
    const visit = async (p: string) => {
      const r = await page.goto(`/${l}${p}`), o = await overflow(page), h = await page.locator("h1").count(), text = await page.locator("body").innerText();
      const raw = text.match(/\b(nav|shop|cart|checkout|print|upload|auth|field|order|status|account|student|home|welcome|err)\.[a-z][A-Za-z_]+\b/g), alts = await page.locator("img:not([alt])").count();
      if (r?.status() !== 200 || o > 0 || h !== 1 || raw || alts) bad.push(`${p}: status ${r?.status()}, overflow ${o}, h1 ${h}, no alt ${alts}, ${raw ?? ""}`);
      if ((await page.locator("html").getAttribute("dir")) !== (l === "ar" ? "rtl" : "ltr")) bad.push(`${p}: direction`);
      for (const h of await page.locator("a[href]").evaluateAll((x) => x.map((e) => (e as HTMLAnchorElement).getAttribute("href")!))) links.add(h);
    };
    for (const p of pages) await visit(p);
    await signIn(page, await makeStudent(), l);
    for (const p of priv) await visit(p);
    if (width > 1000) for (const h of [...links].filter((x) => x.startsWith("/"))) { const s = (await page.request.get(h)).status(); if (s !== 200) bad.push(`link ${h}: ${s}`); }
    expect([...links].filter((x) => x === "#" || x === "")).toEqual([]);
    expect(bad).toEqual([]);
    clean();
  });
test("a missing page says so, with a way back", async ({ page }) => {
  expect((await page.goto("/fr/nope"))?.status()).toBe(404);
  await expect(page.locator("a[href^='/fr']").first()).toBeVisible();
});
