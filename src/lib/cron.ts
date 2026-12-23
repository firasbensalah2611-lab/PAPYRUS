import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/** Scheduled jobs carry "Authorization: Bearer CRON_SECRET", which Vercel adds by itself. */
export function isCron(req: Request) {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(req.headers.get("authorization") ?? ""), h(`Bearer ${env.cronSecret}`));
}
