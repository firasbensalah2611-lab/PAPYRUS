import { isLocale, pick, type Locale } from "@/i18n";
import { allowed, everything, type ModuleKey } from "@/lib/admin/panel";
import { auditQuery, customerQuery, expenseQuery, movementQuery, orderQuery, paymentQuery, productQuery, stockLines, studentQuery, type Scope } from "@/lib/admin/queries";
import { getStaff } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";

type Cell = string | number | boolean | null | undefined;
const dt = (v: Cell) => (typeof v === "string" ? new Date(v).toLocaleString("sv-SE", { timeZone: "Africa/Tunis" }) : "");
const tnd = (m: number | null | undefined) => (m === null || m === undefined ? "" : (m / 1000).toFixed(3));
/** Semicolons, a byte-order mark for Excel, and no cell that a spreadsheet would run as a formula. */
const csv = (rows: Cell[][]) => `\uFEFF${rows.map((r) => r.map((c) => { let s = c === null || c === undefined ? "" : String(c); if (typeof c === "string" && /^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s)) s = `'${s}`; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(";")).join("\r\n")}\r\n`;

const kinds: Record<string, ModuleKey> = { orders: "orders", academic: "academic", general: "general", inventory: "inventory", movements: "inventory", customers: "customers", students: "students", expenses: "expenses", payments: "register", audit: "audit", sales: "reports" };
export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params, s = await getStaff(), mod = Object.hasOwn(kinds, kind) ? kinds[kind] : null;
  if (!mod) return new Response("Not found", { status: 404 });
  if (!s || !allowed(s, mod)) return new Response("Forbidden", { status: 403 });
  const sp = Object.fromEntries(new URL(req.url).searchParams) as Record<string, string | undefined>, l: Locale = isLocale(sp.l) ? sp.l : "fr", sb = await userClient(), day = /^20\d\d-\d\d-\d\d$/, ok = (d?: string) => (d && day.test(d) && !Number.isNaN(Date.parse(d)) ? d : undefined);
  const { data: shops } = await sb.from("shops").select("id, name_fr, name_ar, name_en"), shopName = (id: string | null) => pick(shops?.find((x) => x.id === id), "name", l);
  const scope: Scope = { sp, shop: s.isOwner ? (shops?.find((x) => x.id === sp.shop)?.id ?? null) : (s.shop_id ?? "00000000-0000-0000-0000-000000000000"), from: ok(sp.from), to: ok(sp.to) };
  let rows: Cell[][];
  if (kind === "orders") rows = [["ref", "created_at", "customer", "type", "phone", "email", "shop", "department", "channel", "status", "payment", "discount_tnd", "total_tnd", "paid_tnd", "collected_at"], ...(await everything((f, t) => orderQuery(sb, scope).range(f, t))).map((o) => [o.ref, dt(o.created_at), o.full_name, o.customer_type, o.phone, o.email, shopName(o.shop_id), o.department, o.channel, o.status, o.payment_status, tnd(o.discount_m), tnd(o.total_m), tnd(o.paid_m), dt(o.collected_at)])];
  else if (kind === "academic" || kind === "general") rows = [["sku", "name_fr", "name_ar", "name_en", "category", "price", "cost", "barcode", "visible", "sold", ...(shops ?? []).map((x) => `stock ${pick(x, "name", l)}`)], ...(await everything((f, t) => productQuery(sb, kind, { ...scope, sp: { ...sp, tab: sp.tab ?? "all" } }).range(f, t))).map((p) => [p.sku, p.name_fr, p.name_ar, p.name_en, p.categories?.name_fr, tnd(p.price_m), tnd(p.product_costs?.cost_m), p.barcode, p.available, p.sold_count, ...(shops ?? []).map((x) => p.inventory.find((i) => i.shop_id === x.id)?.on_hand ?? "")])];
  else if (kind === "inventory") rows = [["sku", "product", "shop", "on_hand", "reserved", "available", "low", "unit_cost_tnd", "value_tnd"], ...(await stockLines(sb, scope)).map((x) => [x.products.sku, pick(x.products, "name", l), shopName(x.shop_id), x.on_hand, x.reserved, x.free, x.low, tnd(x.cost), x.cost === null ? "" : tnd(x.cost * x.on_hand)])];
  else if (kind === "movements") rows = [["date", "sku", "product", "shop", "operation", "quantity", "balance", "reason", "by"], ...(await everything((f, t) => movementQuery(sb, scope).range(f, t))).map((m) => [dt(m.created_at), m.products?.sku, pick(m.products, "name", l), shopName(m.shop_id), m.kind, m.qty, m.balance, m.reason, m.staff?.full_name])];
  else if (kind === "customers") rows = [["name", "type", "phone", "email", "since", "orders"], ...(await everything((f, t) => customerQuery(sb, scope).range(f, t))).map((c) => [c.full_name, c.kind, c.phone, c.email, dt(c.created_at), c.orders[0]?.count ?? 0])];
  else if (kind === "students") rows = [["name", "phone", "university", "year", "whatsapp_consent", "since"], ...(await everything((f, t) => studentQuery(sb, scope).range(f, t))).map((x) => [x.full_name, x.phone, pick(x.universities, "name", l), pick(x.academic_years, "name", l), x.whatsapp_consent, dt(x.created_at)])];
  else if (kind === "expenses") rows = [["date", "category", "amount_tnd", "shop", "note", "from_register", "by"], ...(await everything((f, t) => expenseQuery(sb, scope).range(f, t))).map((e) => [e.spent_on, e.category, tnd(e.amount_m), shopName(e.shop_id), e.note, e.from_register, e.staff?.full_name])];
  else if (kind === "payments") rows = [["receipt", "date", "order", "customer", "kind", "amount_tnd", "shop", "by", "note"], ...(await everything((f, t) => paymentQuery(sb, scope).range(f, t))).map((p) => [p.receipt_no, dt(p.created_at), p.orders?.ref, p.orders?.full_name, p.kind, tnd(p.kind === "refund" ? -p.amount_m : p.amount_m), shopName(p.shop_id), p.staff_name, p.note])];
  else if (kind === "audit") rows = [["date", "by", "action", "item", "item_id", "shop", "detail"], ...(await everything((f, t) => auditQuery(sb, scope).range(f, t))).map((x) => [dt(x.created_at), x.staff_name, x.action, x.entity, x.entity_id, shopName(x.shop_id), x.data ? JSON.stringify(x.data) : ""])];
  else { // sold lines of collected orders, for an accountant
    const lines = await everything((f, t) => { let q = sb.from("order_items").select("name_fr, name_ar, name_en, kind, qty, unit_m, discount_m, total_m, order_item_costs(cost_m), orders!inner(ref, collected_at, shop_id, department, status)").eq("orders.status", "collected").order("id"); if (scope.shop) q = q.eq("orders.shop_id", scope.shop); if (scope.from) q = q.gte("orders.collected_at", `${scope.from}T00:00:00+01:00`); if (scope.to) q = q.lte("orders.collected_at", `${scope.to}T23:59:59.999+01:00`); return q.range(f, t); });
    rows = [["order", "collected_at", "shop", "department", "item", "kind", "quantity", "line_total_tnd", "cost_tnd"], ...lines.map((x) => [x.orders.ref, dt(x.orders.collected_at), shopName(x.orders.shop_id), x.orders.department, pick(x, "name", l), x.kind, x.qty, tnd(x.total_m), tnd(x.order_item_costs?.cost_m)])];
  }
  return new Response(csv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="papyrus-${kind}-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" } });
}
