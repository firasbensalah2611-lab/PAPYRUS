import { OrderLink } from "@/components/admin/orders";
import { Filters, Head, Pages, Panel, Table } from "@/components/admin/parts";
import type { AdminKey } from "@/i18n/admin";
import { panel, span } from "@/lib/admin/panel";
import { dateTime, money } from "@/lib/format";
import type { Params } from "@/lib/page";

const states = ["sent", "accepted", "declined", "superseded"] as const;
/** Every price already sent. Orders still waiting for one are on the first page. */
export default async function Quotations(props: Params) {
  const c = await panel(props, "quotations"), { a, l, shop } = c, state = states.find((x) => x === c.sp.status);
  let list = c.sb.from("quotations").select("*, orders!inner(id, ref, full_name, shop_id)", { count: "exact" }).order("created_at", { ascending: false });
  if (shop) list = list.eq("orders.shop_id", shop);
  if (state) list = list.eq("status", state);
  const { data, count } = await list.range(...span(c.page));
  return (
    <>
      <Head title={a("m.quotations")} />
      <Filters l={l} sp={c.sp} shops={c.opts} selects={[{ name: "status", label: a("or.status"), options: states.map((x) => ({ value: x, label: a(`q.${x}`) })) }]} />
      <Panel><Table none={a("none")} end={[4]} heads={[a("or.ref"), a("date"), a("or.customer"), a("or.status"), a("total")]} rows={(data ?? []).map((q) => ({ key: q.id, cells: [<OrderLink key="r" l={l} o={q.orders} />, dateTime(q.created_at, l), q.orders.full_name, a(`q.${q.status}` as AdminKey), money(q.amount_m, l)] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
