import { expect, test } from "@playwright/test";
import { getT } from "../../src/i18n";
import { api, clearLimits, makeStudent, mail, overflow, pdf, phone, signIn, watch } from "./helpers";
import { randomUUID } from "node:crypto";

const t = getT("fr");
test.beforeEach(clearLimits);

test("choosing an experience is remembered and can be changed", async ({ page }) => {
  const clean = watch(page);
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(getT("en")("welcome.title"));
  await page.getByRole("link", { name: getT("en")("welcome.studentCta") }).click();
  await expect(page).toHaveURL(/\/en\/student$/);
  await expect(page.locator('img[src*="faculte-medecine-sfax"]').first()).toBeVisible();
  await page.goto("/en");
  await expect(page).toHaveURL(/\/en\/student$/);
  await page.getByRole("link", { name: getT("en")("nav.toCustomer") }).first().click();
  await expect(page).toHaveURL(/\/en\/home$/);
  await page.goto("/en?choose=1");
  await expect(page.getByRole("link", { name: getT("en")("welcome.customerCta") })).toBeVisible();
  await page.goto("/ar?choose=1");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  clean();
});

test("a guest reserves, tracks from another device and cancels", async ({ page, browser }) => {
  const clean = watch(page), tel = phone();
  await page.goto("/fr/shop?q=stylo");
  await page.getByRole("link", { name: /Stylo bleu/ }).first().click();
  await page.getByRole("button", { name: t("shop.add") }).first().click();
  await page.goto("/fr/cart");
  await expect(page.getByText("1,200").first()).toBeVisible();
  await page.getByRole("link", { name: t("cart.checkout") }).click();
  const send = page.getByRole("button", { name: t("checkout.submit") });
  await send.click();
  await expect(page.getByRole("alert").filter({ hasText: t("err.SHOP_REQUIRED") })).toBeVisible();
  await page.locator("input[name=shop]").first().check();
  await page.locator("[name=name]").fill("Cliente Test");
  await page.locator("[name=phone]").fill(tel);
  await send.click();
  await expect(page.getByRole("alert").filter({ hasText: t("err.AGREE_REQUIRED") })).toBeVisible();
  await page.locator("[name=agree]").check();
  await send.click();
  await page.waitForURL(/\/fr\/order\/PAP-/);
  const ref = page.url().match(/PAP-[A-Z0-9-]+/)![0];
  await expect(page.getByRole("heading", { name: t("order.thanks") })).toBeVisible();
  // Someone else holding only the reference learns nothing.
  const c = await browser.newContext(), other = await c.newPage();
  await other.goto(`/fr/order/${ref}`);
  await expect(other).toHaveURL(/\/track/);
  await other.locator("[name=phone]").fill("20000000");
  await other.getByRole("button", { name: t("track.go") }).click();
  await expect(other.getByRole("alert").filter({ hasText: t("err.TRACK_NOT_FOUND") })).toBeVisible();
  await other.locator("[name=phone]").fill(`+216 ${tel}`);
  await other.getByRole("button", { name: t("track.go") }).click();
  await other.waitForURL(`**/fr/order/${ref}`);
  await other.getByRole("button", { name: t("order.cancel") }).click();
  await other.getByRole("group").getByRole("button", { name: t("order.cancel") }).click();
  await expect(other.getByText(t("status.cancelled")).first()).toBeVisible();
  await c.close();
  clean();
});

test("a sent PDF survives a reload and a change of language, and is never left out silently", async ({ page }) => {
  await page.goto("/fr/upload");
  const fill = async () => { await page.locator("input[name=shop]").first().check(); for (const [k, v] of Object.entries({ name: "Client Fichier", phone: phone(), email: "fichier@papyrus.test" })) await page.locator(`[name=${k}]`).fill(v); await page.locator("[name=agree]").check(); };
  await fill();
  await page.getByRole("button", { name: t("print.send") }).click();
  await expect(page.getByRole("alert").filter({ hasText: t("err.FILE_REQUIRED") })).toBeVisible();
  await page.locator("#pdf").setInputFiles({ name: "garde.pdf", mimeType: "application/pdf", buffer: await pdf(3) });
  await expect(page.getByText(t("upload.pages", { n: 3 }))).toBeVisible();
  await page.reload();
  await expect(page.getByText("garde.pdf")).toBeVisible();
  await page.goto("/en/upload");
  await expect(page.getByText("garde.pdf")).toBeVisible();
  await page.goto("/fr/upload");
  await expect(page.getByText("garde.pdf")).toBeVisible();
  await fill();
  await page.getByRole("button", { name: t("print.send") }).click();
  await page.waitForURL(/\/fr\/order\/PAP-/);
  const ref = page.url().match(/PAP-[A-Z0-9-]+/)![0], { data } = await api().from("orders").select("uploaded_documents(filename)").eq("ref", ref).single();
  expect(data!.uploaded_documents).toEqual([{ filename: "garde.pdf" }]);
  await page.goto("/fr/upload");
  await page.locator("[name=noFile]").check(); // the sent file isn't offered twice, and paper is still possible
  await fill();
  await page.getByRole("button", { name: t("print.send") }).click();
  await page.waitForURL(/\/fr\/order\/PAP-/);
});

test("the PDF is really checked, then sent to wait for the shop's price", async ({ page }) => {
  await page.goto("/fr/upload");
  const input = page.locator("#pdf");
  await input.setInputFiles({ name: "faux.pdf", mimeType: "application/pdf", buffer: Buffer.from("<html>not a pdf</html>") });
  await expect(page.getByText(t("err.NOT_PDF"))).toBeVisible();
  await input.setInputFiles({ name: "casse.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nbroken") });
  await expect(page.getByText(t("err.PDF_CORRUPT"))).toBeVisible();
  await input.setInputFiles({ name: "grand.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(31 * 1048576, 1) });
  await expect(page.getByText(t("err.TOO_BIG"))).toBeVisible();
  await input.setInputFiles({ name: "cours.pdf", mimeType: "application/pdf", buffer: await pdf(4) });
  await expect(page.getByText(t("upload.pages", { n: 4 }))).toBeVisible();
  await page.locator('input[type=number]').first().fill("2");
  await expect(page.locator("aside")).toContainText(t("print.shopPrice")); // no automatic price
  await expect(page.locator("aside")).not.toContainText("0,800");
  await page.locator("input[name=shop]").first().check();
  await page.locator("[name=name]").fill("Client Impression");
  await page.locator("[name=phone]").fill(phone());
  await page.locator("[name=agree]").check();
  await page.getByRole("button", { name: t("print.send") }).click();
  await expect(page.getByRole("alert").filter({ hasText: t("err.EMAIL_REQUIRED") })).toBeVisible();
  await page.locator("[name=email]").fill("print@papyrus.test");
  await page.getByRole("button", { name: t("print.send") }).click();
  await page.waitForURL(/\/fr\/order\/PAP-/);
  await expect(page.getByText(t("order.tbd")).first()).toBeVisible();
});

test("a student signs up by email, reserves academic material and saves a favourite", async ({ page }) => {
  const email = `new-${randomUUID().slice(0, 8)}@papyrus.test`, password = randomUUID();
  await page.goto("/fr/student/product/anatomie-notes");
  await expect(page.getByRole("button", { name: t("shop.add") })).toHaveCount(0); // guests can look, not reserve
  await page.goto("/fr/register");
  for (const [k, v] of Object.entries({ name: "Étudiante Nouvelle", phone: phone(), email, password, password2: password })) await page.locator(`[name=${k}]`).fill(v);
  await page.locator("[name=year]").selectOption({ index: 1 });
  await page.locator("[name=agree]").check();
  await page.getByRole("button", { name: t("auth.register") }).click();
  await expect(page.getByText(t("auth.checkMail"))).toBeVisible();
  await page.goto("/fr/login");
  await page.locator("[name=email]").fill(email);
  await page.locator("[name=password]").fill(password);
  await page.locator("[name=password]").press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: t("err.EMAIL_NOT_VERIFIED") })).toBeVisible();
  const link = (await mail(email)).HTML.match(/href="([^"]+)"/)![1].replace(/&amp;/g, "&");
  await page.goto(new URL(link).pathname + new URL(link).search);
  await page.getByRole("button", { name: t("auth.confirmBtn") }).click();
  await page.waitForURL("**/fr/account");
  await page.goto("/fr/student/product/anatomie-notes");
  await page.getByRole("button", { name: t("shop.add") }).first().click();
  await page.locator("main button[aria-pressed]").first().click();
  await expect(page.locator("main button[aria-pressed=true]")).toBeVisible();
  await page.goto("/fr/account/favorites");
  await expect(page.getByRole("link", { name: /Notes d'anatomie/ }).first()).toBeVisible();
  await page.goto("/fr/checkout");
  await expect(page.locator("[name=name]")).toHaveValue("Étudiante Nouvelle");
  await page.locator("input[name=shop]").first().check();
  await page.locator("[name=agree]").check();
  await page.getByRole("button", { name: t("checkout.submit") }).click();
  await page.waitForURL(/\/fr\/order\/PAP-/);
  const ref = page.url().match(/PAP-[A-Z0-9-]+/)![0];
  await page.goto("/fr/account/orders");
  await expect(page.getByText(ref)).toBeVisible();
});

test("a wrong password is refused and a reset link works", async ({ page }) => {
  const u = await makeStudent(), next = randomUUID();
  await page.goto("/fr/login");
  await page.locator("[name=email]").fill(u.email);
  await page.locator("[name=password]").fill("wrong-password");
  await page.locator("[name=password]").press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: t("err.BAD_LOGIN") })).toBeVisible();
  await page.goto("/fr/forgot");
  await page.locator("[name=email]").fill(u.email);
  await page.getByRole("button", { name: t("auth.sendLink") }).click();
  await expect(page.getByRole("status").filter({ hasText: u.email })).toBeVisible();
  const link = new URL((await mail(u.email)).HTML.match(/href="([^"]+)"/)![1].replace(/&amp;/g, "&"));
  await page.goto(link.pathname + link.search);
  await page.getByRole("button", { name: t("auth.confirmBtn") }).click();
  await page.waitForURL("**/fr/reset");
  await page.locator("[name=password]").fill(next);
  await page.locator("[name=password2]").fill(next);
  await page.getByRole("button", { name: t("auth.save") }).click();
  await page.waitForURL("**/fr/account");
  await page.context().clearCookies();
  await signIn(page, { email: u.email, password: next });
});

test("the contact form reaches the shop", async ({ page }) => {
  await page.goto("/ar/contact");
  await page.locator("[name=name]").fill("زائر");
  await page.locator("[name=contact]").fill(phone());
  await page.locator("[name=message]").fill("سؤال تجريبي");
  await page.getByRole("button", { name: getT("ar")("contact.send") }).click();
  await expect(page.getByText(getT("ar")("contact.sent"))).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("two phone numbers in one shop each get their own call link", async ({ page }) => {
  const { data: s } = await api().from("shops").select("id, phone").order("sort").limit(1).single();
  await api().from("shops").update({ phone: "20 111 222 / 20 333 444" }).eq("id", s!.id);
  try {
    for (const path of ["/fr/locations", "/ar/contact"]) {
      await page.goto(path);
      for (const n of ["20111222", "20333444"]) await expect(page.locator(`main a[href="tel:${n}"]`).first()).toBeVisible();
    }
  } finally { await api().from("shops").update({ phone: s!.phone }).eq("id", s!.id); }
});
