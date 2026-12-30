import "server-only";
import { createHmac, createHash, timingSafeEqual, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { env } from "./env";
import { serviceClient } from "./supabase/server";

const secure = process.env.NODE_ENV === "production" && env.siteUrl.startsWith("https");
const sign = (v: string) => createHmac("sha256", env.appSecret).update(v).digest("base64url");

/** A guest who proved they own an order gets a signed cookie for that order only, valid two hours. */
export async function grantOrder(orderId: string) {
  const exp = Date.now() + 2 * 3600_000, body = `${orderId}.${exp}`;
  (await cookies()).set(`po_${orderId.slice(0, 8)}`, `${body}.${sign(`order:${body}`)}`, { httpOnly: true, sameSite: "lax", secure, maxAge: 7200, path: "/" });
}
export async function hasOrderGrant(orderId: string) {
  const [id, exp, mac] = ((await cookies()).get(`po_${orderId.slice(0, 8)}`)?.value ?? "").split(".");
  if (id !== orderId || !exp || !mac || Number(exp) < Date.now()) return false;
  const want = Buffer.from(sign(`order:${id}.${exp}`)), got = Buffer.from(mac);
  return want.length === got.length && timingSafeEqual(want, got);
}
/** Ties uploaded files to the browser that sent them, without identifying the person. */
export async function uploadSession(create: boolean) {
  const jar = await cookies();
  let v = jar.get("papyrus_up")?.value;
  if (!v && create) {
    v = randomBytes(24).toString("base64url");
    jar.set("papyrus_up", v, { httpOnly: true, sameSite: "lax", secure, maxAge: 86400, path: "/" });
  }
  return v ? createHash("sha256").update(v).digest("hex") : null;
}
export async function clientIp() {
  const h = await headers();
  // The second address passes requests on from its own servers. It names the visitor, and proves itself with the shared secret.
  const want = env.proxySecret, got = h.get("x-papyrus-proxy"), visitor = h.get("x-papyrus-visitor");
  if (want && got && visitor && timingSafeEqual(createHash("sha256").update(got).digest(), createHash("sha256").update(want).digest())) return visitor;
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}
/** Calls allowed from one internet address, per number of seconds. Kept high: a faculty's Wi-Fi, a phone network or the
 * second address puts many people behind one. The strict limits are per person: `subject` below. */
export const shared = { login: [200, 900], register: [150, 3600], forgot: [60, 3600], confirm: [300, 900], order: [200, 3600], upload: [600, 3600], track: [200, 600], contact: [60, 3600] } as const;
export const allowShared = (action: keyof typeof shared) => { const [max, seconds] = shared[action]; return allow(action, max, seconds); };
/** True when the call may go ahead. Addresses are stored hashed. */
export async function allow(action: string, max: number, seconds: number, subject?: string) {
  const who = createHash("sha256").update(env.appSecret + (subject ?? (await clientIp()))).digest("hex").slice(0, 24);
  const { data, error } = await serviceClient().rpc("hit_rate_limit", { p_key: `${action}:${who}`, p_max: max, p_seconds: seconds });
  if (error) { console.error("rate limit", error.message); return false; }
  return data === true;
}
