import "server-only";
import { serviceClient, type userClient } from "@/lib/supabase/server";
import { clean, endOf, everything, isId, startOf } from "./panel";

type SB = Awaited<ReturnType<typeof userClient>>;
export type Scope = { sp: Record<string, string | undefined>; shop: string | null; from?: string; to?: string };
export const orderStatuses = ["submitted", "awaiting_confirmation", "confirmed", "awaiting_payment", "in_production", "ready", "collected", "cancelled", "rejected"] as const;
const among = <T extends string>(list: readonly T[], v: string | undefined) => list.find((x) => x === v);

/** The screens and the CSV exports share these, so a file always holds exactly what the screen shows. */
export function orderQuery(sb: SB, { sp, shop, from, to }: Scope) {
  let q = sb.from("orders").select("*", { count: "exact" }).order("created_at", { ascending: false }).order("id");
  const status = among(orderStatuses, sp.status), pay = among(["unpaid", "partial", "paid", "refunded"] as const, sp.pay), dep = among(["academic", "general", "printing", "mixed"] as const, sp.dep), type = among(["student", "guest", "walkin"] as const, sp.type), ch = among(["online", "pos"] as const, sp.channel), text = clean(sp.q);
  if (shop) q = q.eq("shop_id", shop);
  if (status) q = q.eq("status", status);
  if (pay) q = q.eq("payment_status", pay);
  if (dep) q = q.eq("department", dep);
  if (type) q = q.eq("customer_type", type);
  if (ch) q = q.eq("channel", ch);
  if (from) q = q.gte("created_at", startOf(from));
  if (to) q = q.lt("created_at", endOf(to));
  if (text) { const d = text.replace(/\D/g, ""); q = q.or(`ref.ilike.%${text}%,full_name.ilike.%${text}%,email.ilike.%${text}%${d.length >= 3 ? `,phone_norm.ilike.%${d}%` : ""}`); }
  return q;
}
/** Files kept for these orders until the owner says whether they match. Call it for the owner only. */
export async function suggestedFiles(orders: string[]) {
  if (!orders.length) return [];
  return (await serviceClient().from("uploaded_documents").select("id, filename, pages, created_at, suggested_order").in("suggested_order", orders).is("order_id", null).eq("status", "valid").order("created_at")).data ?? [];
}
export function customerQuery(sb: SB, { sp }: Scope) {
  let q = sb.from("customers").select("*, orders(count)", { count: "exact" }).order("created_at", { ascending: false }).order("id");
  const text = clean(sp.q), type = among(["student", "guest", "walkin"] as const, sp.type), d = text.replace(/\D/g, "");
  if (type) q = q.eq("kind", type);
  if (text) q = q.or(`full_name.ilike.%${text}%,email.ilike.%${text}%${d.length >= 3 ? `,phone_norm.ilike.%${d}%` : ""}`);
  return q;
}
export function studentQuery(sb: SB, { sp }: Scope) {
  let q = sb.from("students").select("*, academic_years(name_fr,name_ar,name_en), universities(name_fr,name_ar,name_en)", { count: "exact" }).order("created_at", { ascending: false });
  const text = clean(sp.q);
  if (isId(sp.year)) q = q.eq("year_id", sp.year);
  if (text) q = q.or(`full_name.ilike.%${text}%,phone.ilike.%${text}%`);
  return q;
}
export function expenseQuery(sb: SB, { sp, shop, from, to }: Scope) {
  let q = sb.from("expenses").select("*, staff(full_name)", { count: "exact" }).order("spent_on", { ascending: false }).order("id");
  const text = clean(sp.q);
  if (shop) q = q.eq("shop_id", shop);
  if (from) q = q.gte("spent_on", from);
  if (to) q = q.lte("spent_on", to);
  if (text) q = q.or(`category.ilike.%${text}%,note.ilike.%${text}%`);
  return q;
}
export function auditQuery(sb: SB, { sp, shop, from, to }: Scope) {
  let q = sb.from("audit_logs").select("*", { count: "exact" }).order("id", { ascending: false });
  const text = clean(sp.q);
  if (shop) q = q.eq("shop_id", shop);
  if (from) q = q.gte("created_at", startOf(from));
  if (to) q = q.lt("created_at", endOf(to));
  if (text) q = q.or(`staff_name.ilike.%${text}%,action.ilike.%${text}%,entity.ilike.%${text}%,entity_id.ilike.%${text}%`);
  return q;
}
export function paymentQuery(sb: SB, { shop, from, to }: Scope) {
  let q = sb.from("payments").select("*, orders(ref, full_name)", { count: "exact" }).order("created_at", { ascending: false }).order("id");
  if (shop) q = q.eq("shop_id", shop);
  if (from) q = q.gte("created_at", startOf(from));
  if (to) q = q.lt("created_at", endOf(to));
  return q;
}
export function movementQuery(sb: SB, { shop, sp, from, to }: Scope) {
  let q = sb.from("inventory_movements").select("*, products(name_fr,name_ar,name_en,sku), staff(full_name)", { count: "exact" }).order("created_at", { ascending: false }).order("id", { ascending: false });
  if (shop) q = q.eq("shop_id", shop);
  if (isId(sp.product)) q = q.eq("product_id", sp.product);
  if (from) q = q.gte("created_at", startOf(from));
  if (to) q = q.lt("created_at", endOf(to));
  return q;
}
export function productQuery(sb: SB, department: "academic" | "general", { sp }: Scope) {
  let q = sb.from("products").select("*, categories(name_fr,name_ar,name_en), subjects(name_fr,name_ar,name_en), product_costs(cost_m), product_images(path,sort), inventory(shop_id,on_hand,reserved)", { count: "exact" }).eq("department", department).eq("archived", sp.archived === "1").order("created_at", { ascending: false }).order("id");
  if (sp.tab === "packages") q = q.eq("is_package", true); else if (department === "academic" && sp.tab !== "all") q = q.eq("is_package", false);
  if (isId(sp.category)) q = q.eq("category_id", sp.category);
  if (isId(sp.subject)) q = q.eq("subject_id", sp.subject);
  for (const w of clean(sp.q).toLowerCase().split(/\s+/).filter(Boolean)) q = q.ilike("search", `%${w}%`);
  return q;
}
/** Every stock line with its alert level worked out. Shelves are small enough to compare in memory. */
export async function stockLines(sb: SB, { sp, shop }: Scope) {
  const [rows, { data: set }] = await Promise.all([
    everything((f, t) => { let q = sb.from("inventory").select("*, products!inner(id,name_fr,name_ar,name_en,sku,low_stock,archived,department,search,product_costs(cost_m))").eq("products.archived", false).order("product_id").order("shop_id"); if (shop) q = q.eq("shop_id", shop); return q.range(f, t); }),
    sb.from("settings").select("value").eq("key", "low_stock_default").maybeSingle(),
  ]);
  const base = Number(set?.value ?? 5), words = clean(sp.q).toLowerCase().split(/\s+/).filter(Boolean);
  return rows.map((r) => { const free = r.on_hand - r.reserved, cost = r.products.product_costs?.cost_m ?? null; return { ...r, free, cost, low: free <= (r.products.low_stock ?? base) }; })
    .filter((r) => (sp.low !== "1" || r.low) && words.every((w) => (r.products.search ?? "").toLowerCase().includes(w))).sort((x, y) => Number(y.low) - Number(x.low) || x.products.name_fr.localeCompare(y.products.name_fr));
}
