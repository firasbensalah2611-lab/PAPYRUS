import { Export, Filters, Head, Pages, Panel, Table } from "@/components/admin/parts";
import { panel, span } from "@/lib/admin/panel";
import { auditQuery } from "@/lib/admin/queries";
import { dateTime } from "@/lib/format";
import type { Params } from "@/lib/page";

export default async function Audit(props: Params) {
  const c = await panel(props, "audit"), { a, l } = c, { data, count } = await auditQuery(c.sb, c).range(...span(c.page));
  return (
    <>
      <Head title={a("m.audit")}><Export l={l} kind="audit" url={c.url} /></Head>
      <Filters l={l} sp={c.sp} search={`${a("by")}, ${a("a.what")}`} dates shops={c.opts} />
      <Panel><Table none={a("none")} heads={[a("date"), a("by"), a("a.what"), a("a.on"), a("shop"), a("a.detail")]} rows={(data ?? []).map((x) => ({ key: String(x.id), cells: [dateTime(x.created_at, l), x.staff_name ?? "–", <span key="a" dir="ltr">{x.action}</span>, <span key="e" dir="ltr" className="break-all">{x.entity} {x.entity_id?.slice(0, 24)}</span>, c.shopName(x.shop_id) || "–", x.data ? <details key="d"><summary className="min-h-8 underline underline-offset-4">{a("open")}</summary><pre dir="ltr" className="max-w-[36rem] overflow-x-auto rounded-field bg-bg p-3 text-start text-[0.85rem] whitespace-pre-wrap">{JSON.stringify(x.data, null, 1)}</pre></details> : null] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
