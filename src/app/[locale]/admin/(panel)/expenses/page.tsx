import { DeleteExpense, OpForm } from "@/components/admin/client";
import { Export, Filters, Head, Pages, Panel, Table } from "@/components/admin/parts";
import { panel, span } from "@/lib/admin/panel";
import { expenseQuery } from "@/lib/admin/queries";
import { date, money, today } from "@/lib/format";
import type { Params } from "@/lib/page";

export default async function Expenses(props: Params) {
  const c = await panel(props, "expenses"), { a, l, s } = c, { data, count } = await expenseQuery(c.sb, c).range(...span(c.page));
  return (
    <>
      <Head title={a("m.expenses")}><Export l={l} kind="expenses" url={c.url} /></Head>
      <Panel title={a("ex.new")} className="mb-6"><OpForm op="add_expense" label={a("add")} args={s.isOwner ? {} : { p_shop: s.shop_id }} fields={[
        ...(s.isOwner ? [{ name: "p_shop", label: a("shop"), type: "select" as const, required: false, options: [...c.opts, { value: "", label: a("ex.shared") }] }] : []), { name: "p_category", label: a("ex.category"), type: "text", required: true, hint: a("ex.categoryHint") }, { name: "p_amount", label: a("or.amount"), type: "money", required: true }, { name: "p_date", label: a("date"), type: "date", required: true, value: today() }, { name: "p_note", label: a("tr.note"), type: "text" }, { name: "p_from_register", label: a("ex.register"), type: "bool" }]} /></Panel>
      <Filters l={l} sp={c.sp} search={a("ex.category")} dates shops={c.opts} />
      <Panel><Table none={a("none")} end={[4]} heads={[a("date"), a("ex.category"), a("shop"), a("by"), a("total"), ""]} rows={(data ?? []).map((x) => ({ key: x.id, cells: [date(x.spent_on, l), <span key="c"><strong>{x.category}</strong>{x.note && <span className="block text-muted">{x.note}</span>}{x.from_register && <span className="block text-[0.9rem] text-muted">{a("ex.register")}</span>}</span>, x.shop_id ? c.shopName(x.shop_id) : a("ex.shared"), x.staff?.full_name ?? "–", money(x.amount_m, l), s.isOwner && !x.session_id ? <DeleteExpense key="d" id={x.id} /> : null] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
