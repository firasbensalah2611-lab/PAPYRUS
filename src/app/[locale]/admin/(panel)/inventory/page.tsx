import { StockForm } from "@/components/admin/client";
import { Export, Filters, Head, Pages, Panel, Stat, Table } from "@/components/admin/parts";
import { pick } from "@/i18n";
import type { AdminKey } from "@/i18n/admin";
import { panel, span } from "@/lib/admin/panel";
import { movementQuery, stockLines } from "@/lib/admin/queries";
import { dateTime, money, num } from "@/lib/format";
import type { Params } from "@/lib/page";

export default async function Inventory(props: Params) {
  const c = await panel(props, "inventory"), { a, l } = c, [lines, { data: moves }] = await Promise.all([stockLines(c.sb, c), movementQuery(c.sb, { ...c, from: undefined, to: undefined }).range(0, 29)]), [f, t] = span(c.page), costs = c.s.can("catalog");
  return (
    <>
      <Head title={a("m.inventory")}><Export l={l} kind="movements" label={a("in.history")} url={c.url} /><Export l={l} kind="inventory" label={a("m.inventory")} url={c.url} /></Head>
      <Panel title={a("in.record")} className="mb-6"><StockForm shops={c.opts} /></Panel>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3"><Stat label={a("o.low")} value={num(lines.filter((x) => x.low).length, l)} />{costs && <Stat label={a("in.totalValue")} value={money(lines.reduce((s, x) => s + x.on_hand * (x.cost ?? 0), 0), l)} />}</div>
      <Filters l={l} sp={c.sp} search={a("in.product")} shops={c.opts} selects={[{ name: "low", label: a("o.low"), options: [{ value: "1", label: a("in.low") }] }]} />
      <Panel className="mb-6"><Table none={a("none")} end={[2, 3, 4, 5]} heads={[a("in.product"), a("shop"), a("in.onhand"), a("in.reserved"), a("p.available"), ...(costs ? [a("in.value")] : [])]} rows={lines.slice(f, t + 1).map((x) => ({ key: x.product_id + x.shop_id, cells: [<span key="p"><strong>{pick(x.products, "name", l)}</strong><span className="block text-[0.9rem] text-muted" dir="ltr">{x.products.sku}</span></span>, c.shopName(x.shop_id), num(x.on_hand, l), num(x.reserved, l), <strong key="f" className={x.low ? "text-danger" : ""}>{num(x.free, l)}{x.low && <span className="block text-[0.88rem]">{a("o.low")}</span>}</strong>, ...(costs ? [x.cost === null ? "–" : money(x.on_hand * x.cost, l)] : [])] }))} /><Pages l={l} page={c.page} count={lines.length} url={c.url} /></Panel>
      <Panel title={a("in.history")}><Table none={a("none")} end={[4, 5]} heads={[a("date"), a("in.product"), a("shop"), a("in.kind"), a("in.qty"), a("in.balance"), a("by")]} rows={(moves ?? []).map((m) => ({ key: String(m.id), cells: [dateTime(m.created_at, l), pick(m.products, "name", l), c.shopName(m.shop_id), <span key="k">{a(`k.${m.kind}` as AdminKey)}{m.reason && <span className="block text-[0.9rem] text-muted">{m.reason}</span>}</span>, <span key="q" dir="ltr">{m.qty > 0 ? `+${m.qty}` : m.qty}</span>, m.balance, m.staff?.full_name ?? "–"] }))} /></Panel>
    </>
  );
}
