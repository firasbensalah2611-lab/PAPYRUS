import { PrintButton } from "@/components/admin/client";
import { DayBars, Export, Filters, Head, Panel, Presets, Stat, Table } from "@/components/admin/parts";
import { Alert } from "@/components/ui";
import { pick } from "@/i18n";
import type { AdminKey } from "@/i18n/admin";
import { getReport, panel, range } from "@/lib/admin/panel";
import { date, money, num } from "@/lib/format";
import type { Params } from "@/lib/page";

export default async function Reports(props: Params) {
  const c = await panel(props, "reports"), { a, l } = c, r = range(c.from, c.to, 30), x = await getReport(r.from, r.to, c.shop), m = (n: number) => money(n, l);
  if (!x) return <><Head title={a("m.reports")} /><Alert>{c.t("err.GENERIC")}</Alert></>;
  const gross = x.revenue_m - x.cost_m, url: typeof c.url = (ch, path) => c.url({ from: r.from, to: r.to, ...ch }, path);
  const list = (title: string, rows: { name: string; v: number; n?: number }[]) => <Panel title={title}><Table none={a("rp.none")} end={[1, 2]} heads={[a("f.name"), a("in.qty"), a("o.revenue")]} rows={rows.map((y, i) => ({ key: `${i}`, cells: [y.name || "–", y.n === undefined ? null : num(y.n, l), m(y.v)] }))} /></Panel>;
  return (
    <>
      <Head title={a("m.reports")}><PrintButton /><Export l={l} kind="sales" url={url} /></Head>
      <div className="no-print mb-3"><Presets l={l} from={r.from} to={r.to} url={c.url} /></div><Filters l={l} sp={{ ...c.sp, ...r }} dates shops={c.opts} />
      <p className="mb-4 font-semibold">{date(r.from, l)} – {date(r.to, l)}, {c.shop ? c.shopName(c.shop) : a("bothShops")}</p>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4"><Stat label={a("o.revenue")} value={m(x.revenue_m)} hint={a("o.revenueHint")} /><Stat label={a("rp.gross")} value={m(gross)} hint={`${a("rp.cost")}: ${m(x.cost_m)}`} /><Stat label={a("rp.expenses")} value={m(x.expenses_m)} /><Stat label={a("rp.net")} value={m(gross - x.expenses_m)} warn={gross - x.expenses_m < 0} />
        <Stat label={a("o.sales")} value={num(x.sales, l)} /><Stat label={a("o.cash")} value={m(x.cash_in_m)} /><Stat label={a("rp.refunds")} value={m(x.cash_out_m)} /><Stat label={a("rp.outstanding")} value={m(x.outstanding_m)} /><Stat label={a("in.totalValue")} value={m(x.inventory_value_m)} /></div>
      {x.lines_without_cost > 0 && <p className="mt-4 rounded-field bg-[#fff0d6] px-4 py-3 text-[#7a4a00]">{a("rp.missingCost", { n: x.lines_without_cost })}</p>}
      {x.by_day.length > 1 && <Panel title={a("rp.byDay")} className="mt-6">{x.sales ? <DayBars data={x.by_day} fmt={m} label={a("rp.byDay")} /> : <p className="py-8 text-center text-muted">{a("rp.none")}</p>}</Panel>}
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
        {list(a("rp.byShop"), x.by_shop.map((y) => ({ name: pick(y, "name", l), v: y.v, n: y.n })))}{list(a("rp.byDep"), x.by_department.map((y) => ({ name: y.k ? a(`d.${y.k}` as AdminKey) : "", v: y.v, n: y.n })))}
        {list(a("rp.byProduct"), x.by_product.slice(0, 15).map((y) => ({ name: pick(y, "name", l), v: y.v, n: y.n })))}{list(a("rp.byCat"), x.by_category.map((y) => ({ name: pick(y, "name", l), v: y.v, n: y.n })))}{list(a("rp.byService"), x.by_service.map((y) => ({ name: pick(y, "name", l), v: y.v, n: y.n })))}
        <Panel title={a("rp.byExp")}><Table none={a("none")} end={[1]} heads={[a("ex.category"), a("total")]} rows={x.expenses_by_category.map((y) => ({ key: y.k, cells: [y.k, m(y.v)] }))} /></Panel>
      </div>
    </>
  );
}
