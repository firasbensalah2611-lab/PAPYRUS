import { expect, test } from "@playwright/test";
import { getA } from "../../src/i18n/admin";
import { getT } from "../../src/i18n";
import { api, auth, pdf } from "./helpers";

const t = getT("fr"), a = getA("fr");
test.use({ storageState: auth("owner") });
test.afterAll(async () => { await api().from("settings").update({ value: true }).eq("key", "manual_print_price"); });

test("the owner can switch the online price calculator on and off", async ({ page }) => {
  const save = async (on: boolean) => {
    await page.goto("/fr/admin/printing");
    await page.getByLabel(a("ps.manual")).setChecked(on);
    await page.locator("main form").first().getByRole("button", { name: a("save"), exact: true }).click();
    await expect(page.getByText(a("saved"))).toBeVisible();
  };
  const upload = async () => {
    await page.goto("/fr/upload");
    await page.locator("#pdf").setInputFiles({ name: "cours.pdf", mimeType: "application/pdf", buffer: await pdf(4) });
    await expect(page.getByText(t("upload.pages", { n: 4 }))).toBeVisible();
  };
  await save(false);
  await upload();
  await expect(page.locator("aside")).toContainText("0,400"); // 4 pages × 0.100
  await save(true);
  await upload();
  await expect(page.locator("aside")).toContainText(t("print.shopPrice"));
  await expect(page.locator("aside")).not.toContainText("0,400");
});
