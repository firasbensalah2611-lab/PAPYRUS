import "server-only";
import { redirect } from "next/navigation";
import { pick, type Locale } from "@/i18n";
import { getA } from "@/i18n/admin";
import { getStaff, type Perm, type Staff } from "@/lib/auth";
import { addDays, today } from "@/lib/format";
import { lang, one, type Params } from "@/lib/page";
import { userClient } from "@/lib/supabase/server";

type Need = "any" | "manager" | "owner" | Perm;
/** The 23 modules, in menu order, with what each one requires. The database enforces the same rules again. */
export const modules = [
  ["overview", "", "any", "sales"], ["summary", "/summary", "manager", "money"], ["orders", "/orders", "orders", "sales"], ["quotations", "/quotations", "orders", "sales"], ["uploads", "/uploads", "orders", "sales"], ["pos", "/pos", "pos", "sales"], ["customers", "/customers", "orders", "sales"], ["students", "/students", "manager", "sales"],
  ["academic", "/academic", "catalog", "catalog"], ["general", "/general", "catalog", "catalog"], ["printing", "/printing", "owner", "catalog"], ["promotions", "/promotions", "catalog", "catalog"], ["inventory", "/inventory", "inventory", "catalog"], ["transfers", "/transfers", "inventory", "catalog"],
  ["register", "/register", "payments", "money"], ["expenses", "/expenses", "expenses", "money"], ["reports", "/reports", "reports", "money"],
  ["employees", "/employees", "owner", "site"], ["shops", "/shops", "owner", "site"], ["notifications", "/notifications", "orders", "site"], ["content", "/content", "owner", "site"], ["settings", "/settings", "owner", "site"], ["audit", "/audit", "manager", "site"],
] as const satisfies readonly (readonly [string, string, Need, "sales" | "catalog" | "money" | "site"])[];
export type ModuleKey = (typeof modules)[number][0];
/** What the shop needs every day. The menu shows these and folds everything else under "More". */
export const daily: readonly ModuleKey[] = ["overview", "pos", "general", "academic"];
export const allowed = (s: Staff, k: ModuleKey) => {
  const need: Need = modules.find((m) => m[0] === k)![2];
  return need === "any" || s.isOwner || (need === "owner" ? false : need === "manager" ? s.role === "manager" : s.can(need));
};
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, day = /^20\d\d-\d\d-\d\d$/;
export const isId = (v: unknown): v is string => typeof v === "string" && uuid.test(v);
/** Words typed in a search box, without the characters PostgREST filters give a meaning to. */
export const clean = (q: string | undefined) => (q ?? "").replace(/[,()"'\\%*:]/g, " ").trim().slice(0, 80);

/** Everything a dashboard page starts from: who is asking, which shop they may see, and the filters in the address. */
export async function panel({ params, searchParams }: Params, key: ModuleKey) {
  const { l, t } = await lang(params), a = getA(l), raw = await searchParams, s = await getStaff();
  if (!s) redirect(`/${l}/admin/login`);
  if (!allowed(s, key)) redirect(`/${l}/admin?denied=1`);
  const sb = await userClient(), { data } = await sb.from("shops").select("*").order("sort");
  const shops = data ?? [], mine = s.isOwner ? shops : shops.filter((x) => x.id === s.shop_id);
  const shop = s.isOwner ? (mine.find((x) => x.id === one(raw.shop))?.id ?? null) : (s.shop_id ?? "00000000-0000-0000-0000-000000000000");
  const sp = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, one(v)])) as Record<string, string | undefined>;
  const valid = (v?: string) => (v && day.test(v) && !Number.isNaN(Date.parse(v)) ? v : undefined);
  const from = valid(sp.from), to = valid(sp.to), page = Math.max(1, Math.min(10000, Number.parseInt(sp.page ?? "1", 10) || 1));
  const base = `/${l}/admin${modules.find((m) => m[0] === key)![1]}`;
  const url = (change: Record<string, string | undefined> = {}, path = base) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, page: undefined, denied: undefined, ...change })) if (v) q.set(k, v); return `${path}${q.size ? `?${q}` : ""}`; };
  const shopName = (id: string | null | undefined) => pick(shops.find((x) => x.id === id), "name", l);
  return { l, t, a, s, sb, sp, shops, mine, shop, from, to, page, base, url, shopName, opts: mine.map((x) => ({ value: x.id, label: pick(x, "name", l) })) };
}
/** Midnight in Sfax as an instant. Tunisia keeps UTC+1 all year. */
export const startOf = (d: string) => `${d}T00:00:00+01:00`;
export const endOf = (d: string) => startOf(addDays(d, 1));
export const range = (from: string | undefined, to: string | undefined, days: number) => { const b = to ?? today(); return from && from <= b ? { from, to: b } : { from: addDays(b, 1 - days), to: b }; };
export const SIZE = 50;
export const span = (page: number) => [(page - 1) * SIZE, page * SIZE - 1] as const;
/** Reads every page of a query: the API returns at most 1,000 rows at a time. */
export async function everything<R>(get: (from: number, to: number) => PromiseLike<{ data: R[] | null; error: { message: string } | null }>, max = 20000): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < max; i += 1000) { const { data, error } = await get(i, i + 999); if (error) throw new Error(error.message); out.push(...(data ?? [])); if ((data?.length ?? 0) < 1000) break; }
  return out;
}
type Named = { name_fr: string; name_ar: string; name_en: string | null };
export type Report = {
  revenue_m: number; refunds_m: number; sales: number; cash_in_m: number; cash_out_m: number; expenses_m: number; cost_m: number; lines_without_cost: number; outstanding_m: number; orders_created: number; pending: number; awaiting_confirmation: number; in_production: number; ready: number; low_stock: number; inventory_value_m: number;
  by_day: { day: string; v: number }[]; by_shop: (Named & { v: number; n: number })[]; by_department: { k: string | null; v: number; n: number }[]; by_category: (Named & { v: number; n: number })[]; by_product: (Named & { v: number; n: number; cost: number | null })[]; by_service: (Named & { v: number; n: number })[]; expenses_by_category: { k: string; v: number }[];
};
export async function getReport(from: string, to: string, shop: string | null): Promise<Report | null> {
  const { data, error } = await (await userClient()).rpc("report", { p_from: from, p_to: to, ...(shop ? { p_shop: shop } : {}) });
  if (error) { console.error("report", error.message); return null; }
  return data as unknown as Report;
}
export type Panel = Awaited<ReturnType<typeof panel>> & { l: Locale };
