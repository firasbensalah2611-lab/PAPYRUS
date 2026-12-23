import { FileButton, OpForm } from "@/components/admin/client";
import { OrderLink } from "@/components/admin/orders";
import { Filters, Head, Pages, Panel, Table } from "@/components/admin/parts";
import { pick } from "@/i18n";
import type { AdminKey } from "@/i18n/admin";
import { panel, span } from "@/lib/admin/panel";
import { getPrintOptions } from "@/lib/data";
import { dateTime, money } from "@/lib/format";
import type { Params } from "@/lib/page";

const states = ["sent", "accepted", "declined", "superseded"] as const;
export default async function Quotations(props: Params) {
  const c = await panel(props, "quotations"), { a, l, shop } = c, state = states.find((x) => x === c.sp.status);
  let need = c.sb.from("orders").select("*, order_items(id, name_fr, name_ar, name_en, qty, config), uploaded_documents(id, filename, pages, status)").is("total_m", null).in("status", ["submitted", "awaiting_confirmation"]).order("created_at").limit(200), list = c.sb.from("quotations").select("*, orders!inner(id, ref, full_name, shop_id)", { count: "exact" }).order("created_at", { ascending: false });
  if (shop) { need = need.eq("shop_id", shop); list = list.eq("orders.shop_id", shop); }
  if (state) list = list.eq("status", state);
  const [{ data: waiting }, { data, count }, options] = await Promise.all([need, list.range(...span(c.page)), getPrintOptions()]);
  const spec = (config: unknown) => { const k = (config ?? {}) as Record<string, unknown>; return [...["format", "color", "sides", "paper", "quality", "binding"].map((g) => [g, k[g]]), ...((k.finishing as string[] | undefined) ?? []).map((f) => ["finishing", f])].map(([g, v]) => options.find((x) => x.grp === g && x.code === v)).filter((x) => !!x).map((x) => pick(x, "name", l)).concat(`${a("u.pages")}: ${Number(k.pages) || 1}`).join(" · "); };
  return (
    <>
      <Head title={a("m.quotations")} />
      <Panel title={`${a("q.waiting")} (${waiting?.length ?? 0})`} className="mb-6">
        {!waiting?.length ? <p className="text-muted">{a("q.nothing")}</p> : <ul className="divide-y divide-line">{waiting.map((o) => (
          <li key={o.id} className="grid gap-4 py-5 lg:grid-cols-[1fr_20rem]">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-4"><OrderLink l={l} o={o} /><strong>{o.full_name}</strong><span className="text-muted">{dateTime(o.created_at, l)} · {c.shopName(o.shop_id)}</span></p>
              {o.order_items.map((i) => <p key={i.id}><strong>{pick(i, "name", l)}</strong> × {i.qty} <span className="text-muted">{spec(i.config)}</span></p>)}
              {o.customer_note && <p className="mt-2 rounded-field bg-[#fff6e3] p-3 whitespace-pre-line">{o.customer_note}</p>}
              <ul>{o.uploaded_documents.filter((d) => d.status === "valid").map((d) => <li key={d.id} className="mt-2 flex flex-wrap items-center gap-3"><span dir="auto" className="font-semibold break-all">{d.filename}</span><span className="text-muted">{d.pages} {a("u.pages")}</span><FileButton id={d.id} /></li>)}</ul>
            </div>
            <OpForm op="set_quote" args={{ p_order: o.id }} label={a("q.send")} fields={[{ name: "p_amount", label: a("or.amount"), type: "money", required: true }]} />
          </li>))}</ul>}
      </Panel>
      <Filters l={l} sp={c.sp} shops={c.opts} selects={[{ name: "status", label: a("or.status"), options: states.map((x) => ({ value: x, label: a(`q.${x}`) })) }]} />
      <Panel><Table none={a("none")} end={[4]} heads={[a("or.ref"), a("date"), a("or.customer"), a("or.status"), a("total")]} rows={(data ?? []).map((q) => ({ key: q.id, cells: [<OrderLink key="r" l={l} o={q.orders} />, dateTime(q.created_at, l), q.orders.full_name, a(`q.${q.status}` as AdminKey), money(q.amount_m, l)] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
