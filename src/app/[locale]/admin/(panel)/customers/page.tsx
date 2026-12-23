import Link from "next/link";
import { Export, Filters, Head, Pages, Panel, Table } from "@/components/admin/parts";
import type { AdminKey } from "@/i18n/admin";
import { panel, span } from "@/lib/admin/panel";
import { customerQuery } from "@/lib/admin/queries";
import { date } from "@/lib/format";
import type { Params } from "@/lib/page";

export default async function Customers(props: Params) {
  const c = await panel(props, "customers"), { a, l } = c, { data, count } = await customerQuery(c.sb, c).range(...span(c.page));
  return (
    <>
      <Head title={a("m.customers")}><Export l={l} kind="customers" url={c.url} /></Head>
      <Filters l={l} sp={c.sp} search={a("or.searchHint")} selects={[{ name: "type", label: a("or.type"), options: (["student", "guest"] as const).map((k) => ({ value: k, label: a(`t.${k}`) })) }]} />
      <Panel><Table none={a("none")} end={[5]} heads={[a("f.name"), a("or.type"), a("c.phone"), a("c.email"), a("c.since"), a("c.orders")]} rows={(data ?? []).map((x) => ({ key: x.id, cells: [<strong key="n">{x.full_name}</strong>, a(`t.${x.kind}` as AdminKey), x.phone && <a key="p" dir="ltr" className="underline" href={`tel:${x.phone.replace(/[^\d+]/g, "")}`}>{x.phone}</a>, x.email && <a key="e" dir="ltr" className="break-all underline" href={`mailto:${x.email}`}>{x.email}</a>, date(x.created_at, l), <Link key="o" className="font-bold underline underline-offset-4" href={`/${l}/admin/orders?q=${encodeURIComponent(x.phone_norm || x.email || x.full_name)}`}>{x.orders[0]?.count ?? 0}</Link>] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
