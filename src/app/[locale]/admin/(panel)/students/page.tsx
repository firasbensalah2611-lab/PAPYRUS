import { Export, Filters, Head, Pages, Panel, Table } from "@/components/admin/parts";
import { readTable } from "@/components/admin/records";
import { pick } from "@/i18n";
import { panel, span } from "@/lib/admin/panel";
import { studentQuery } from "@/lib/admin/queries";
import { date } from "@/lib/format";
import type { Params } from "@/lib/page";

export default async function Students(props: Params) {
  const c = await panel(props, "students"), { a, l } = c, [{ data, count }, years] = await Promise.all([studentQuery(c.sb, c).range(...span(c.page)), readTable("academic_years", "number")]);
  return (
    <>
      <Head title={a("m.students")}><Export l={l} kind="students" url={c.url} /></Head>
      <Filters l={l} sp={c.sp} search={a("or.searchHint")} selects={[{ name: "year", label: a("f.year"), options: years.map((y) => ({ value: String(y.id), label: pick(y, "name", l) })) }]} />
      <Panel><Table none={a("none")} heads={[a("f.name"), a("c.phone"), a("f.university"), a("f.year"), "WhatsApp", a("c.since")]} rows={(data ?? []).map((x) => ({ key: x.user_id, cells: [<strong key="n">{x.full_name}</strong>, <a key="p" dir="ltr" className="underline" href={`tel:${x.phone.replace(/[^\d+]/g, "")}`}>{x.phone}</a>, pick(x.universities, "name", l), pick(x.academic_years, "name", l), a(x.whatsapp_consent ? "yes" : "no"), date(x.created_at, l)] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
