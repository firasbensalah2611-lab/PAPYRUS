import { OpForm } from "@/components/admin/client";
import { OrderLink } from "@/components/admin/orders";
import { Export, Filters, Head, Pages, Panel, Table } from "@/components/admin/parts";
import { panel, span } from "@/lib/admin/panel";
import { paymentQuery } from "@/lib/admin/queries";
import { dateTime, money } from "@/lib/format";
import type { Params } from "@/lib/page";

export default async function Register(props: Params) {
  const c = await panel(props, "register"), { a, l, sb, shop } = c;
  let past = sb.from("cash_sessions").select("*").not("closed_at", "is", null).order("closed_at", { ascending: false }).limit(30);
  if (shop) past = past.eq("shop_id", shop);
  const [{ data: open }, { data: old }, { data: pays, count }] = await Promise.all([sb.from("cash_sessions").select("*").is("closed_at", null), past, paymentQuery(sb, c).range(...span(c.page))]);
  const expected = await Promise.all((open ?? []).map(async (x) => (await sb.rpc("register_balance", { p_session: x.id })).data ?? 0));
  return (
    <>
      <Head title={a("m.register")}><Export l={l} kind="payments" url={c.url} /></Head>
      <div className="mb-6 grid items-start gap-5 md:grid-cols-2">{c.mine.filter((x) => !shop || x.id === shop).map((x) => { const i = (open ?? []).findIndex((o) => o.shop_id === x.id), ses = open?.[i]; return (
        <Panel key={x.id} title={c.shopName(x.id)}>{ses
          ? <><p className="mb-1 text-muted">{a("cr.isOpen")} {dateTime(ses.opened_at, l)}</p><p className="mb-4 text-lg">{a("cr.expected")}: <strong className="text-strong">{money(expected[i], l)}</strong></p><OpForm op="close_register" args={{ p_session: ses.id }} label={a("cr.close")} fields={[{ name: "p_counted", label: a("cr.counted"), type: "money", required: true }, { name: "p_note", label: a("tr.note"), type: "text" }]} /></>
          : <OpForm op="open_register" args={{ p_shop: x.id }} label={a("cr.open")} fields={[{ name: "p_opening", label: a("cr.opening"), type: "money", required: true, value: "0" }]} />}</Panel>); })}</div>
      <Panel title={a("cr.history")} className="mb-6"><Table none={a("none")} end={[3, 4, 5]} heads={[a("shop"), a("cr.isOpen"), a("cr.closed"), a("cr.expected"), a("cr.counted"), a("cr.diff"), a("tr.note")]} rows={(old ?? []).map((x) => { const d = (x.counted_m ?? 0) - (x.expected_m ?? 0); return { key: x.id, cells: [c.shopName(x.shop_id), dateTime(x.opened_at, l), dateTime(x.closed_at!, l), money(x.expected_m, l), money(x.counted_m, l), <strong key="d" className={d ? "text-danger" : ""}>{money(d, l)}</strong>, x.note] }; })} /></Panel>
      <Filters l={l} sp={c.sp} dates shops={c.opts} />
      <Panel title={a("cr.payments")}><Table none={a("none")} end={[4]} heads={[a("or.receipt"), a("date"), a("or.ref"), a("by"), a("total")]} rows={(pays ?? []).map((p) => ({ key: p.id, cells: [<span key="n" dir="ltr">{p.receipt_no}</span>, dateTime(p.created_at, l), p.orders && c.s.can("orders") ? <OrderLink key="o" l={l} o={{ id: p.order_id, ref: p.orders.ref }} /> : <span key="o" dir="ltr">{p.orders?.ref}</span>, p.staff_name, `${p.kind === "refund" ? "−" : ""}${money(p.amount_m, l)}`] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
