import { mkdirSync } from "node:fs";
import { chromium, type FullConfig } from "@playwright/test";
import { api, auth, clearLimits, makeStaff } from "./helpers";

/** Signs in one person per role through the real login page and keeps their sessions for the tests. */
export default async function setup(config: FullConfig) {
  const { baseURL, launchOptions } = config.projects[0].use;
  mkdirSync("tests/.auth", { recursive: true });
  await clearLimits();
  const { data: shops } = await api().from("shops").select("id").order("sort");
  const b = await chromium.launch(launchOptions);
  for (const [who, role, shop, perms] of [["owner", "owner", null, []], ["manager", "manager", shops![0].id, []], ["clerk", "employee", shops![1].id, ["pos"]]] as const) {
    const u = await makeStaff(role, shop, [...perms]), c = await b.newContext({ baseURL }), p = await c.newPage();
    await p.goto("/fr/admin/login");
    await p.locator("[name=email]").fill(u.email);
    await p.locator("[name=password]").fill(u.password);
    await p.locator("form button[type=submit], form button:not([type])").first().click();
    await p.waitForURL("**/fr/admin", { timeout: 60_000 });
    await c.storageState({ path: auth(who) });
    await c.close();
  }
  await b.close();
}
