import { OrderTable } from "@/components/admin/orders";
import { Export, Filters, Head, Pages, Panel } from "@/components/admin/parts";
import type { SiteKey } from "@/i18n";
import { panel, span } from "@/lib/admin/panel";
import { orderQuery, orderStatuses } from "@/lib/admin/queries";
import type { Params } from "@/lib/page";

export default async function Orders(props: Params) {
  const c = await panel(props, "orders"), { a, t, l } = c;
  const { data, count } = await orderQuery(c.sb, c).range(...span(c.page));
  const o = (k: string, label: string) => ({ value: k, label });
  return (
    <>
      <Head title={a("m.orders")}><Export l={l} kind="orders" url={c.url} /></Head>
      <Filters l={l} sp={c.sp} search={a("or.searchHint")} dates shops={c.opts} selects={[
        { name: "status", label: a("or.status"), options: orderStatuses.map((s) => o(s, t(`status.${s}` as SiteKey))) }, { name: "pay", label: a("or.pay"), options: ["unpaid", "partial", "paid", "refunded"].map((s) => o(s, t(`pay.${s}` as SiteKey))) },
        { name: "dep", label: a("or.dep"), options: (["academic", "general", "printing", "mixed"] as const).map((s) => o(s, a(`d.${s}`))) }, { name: "type", label: a("or.type"), options: (["student", "guest", "walkin"] as const).map((s) => o(s, a(`t.${s}`))) }, { name: "channel", label: a("or.channel"), options: [o("online", a("or.online")), o("pos", a("or.pos"))] }]} />
      <Panel><OrderTable c={c} rows={data ?? []} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
