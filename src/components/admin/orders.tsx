import Link from "next/link";
import { ExternalLink, FileText, Phone } from "lucide-react";
import { pick, type SiteKey } from "@/i18n";
import type { Panel } from "@/lib/admin/panel";
import type { getPrintOptions } from "@/lib/data";
import type { Database } from "@/lib/database.types";
import { dateTime, money } from "@/lib/format";
import { btn, Pill } from "../ui";
import { FileButton, OpForm, SettleFile } from "./client";
import { Table } from "./parts";

type Order = Database["public"]["Tables"]["orders"]["Row"];
export const OrderLink = ({ l, o }: { l: string; o: { id: string; ref: string } }) => <Link href={`/${l}/admin/orders/${o.id}`} dir="ltr" className="inline-flex min-h-8 items-center font-bold whitespace-nowrap text-strong underline underline-offset-4">{o.ref}</Link>;
export function OrderTable({ c, rows }: { c: Panel; rows: Order[] }) {
  const { a, t, l } = c;
  return <Table none={a("none")} end={[6]} heads={[a("or.ref"), a("date"), a("or.customer"), a("shop"), a("or.status"), a("or.pay"), a("total")]} rows={rows.map((o) => ({ key: o.id, cells: [
    <OrderLink key="r" l={l} o={o} />, dateTime(o.created_at, l), <span key="c"><strong>{o.full_name}</strong><span className="block text-[0.92rem] text-muted">{a(`t.${o.customer_type}` as "t.guest")} · {a(`d.${o.department}`)}</span></span>, c.shopName(o.shop_id),
    <Pill key="s" s={o.status}>{t(`status.${o.status}` as SiteKey)}</Pill>, <Pill key="p" s={o.payment_status}>{t(`pay.${o.payment_status}` as SiteKey)}</Pill>, o.total_m === null ? t("order.tbd") : money(o.total_m, l)] }))} />;
}
type Tables = Database["public"]["Tables"];
type Card = Order & { order_items: Pick<Tables["order_items"]["Row"], "id" | "kind" | "name_fr" | "name_ar" | "name_en" | "qty" | "config">[]; uploaded_documents: Pick<Tables["uploaded_documents"]["Row"], "id" | "filename" | "pages" | "status" | "suggested_order">[]; quotations: Pick<Tables["quotations"]["Row"], "status">[] };
export type Suggested = Pick<Tables["uploaded_documents"]["Row"], "id" | "filename" | "pages" | "created_at" | "suggested_order">;
/** Files that probably belong to an order but arrived without it. Only the owner gets them, and only the owner decides. */
export const SuggestedFiles = ({ c: { a, l }, files }: { c: Panel; files: Suggested[] }) => files.map((d) => (
  <div key={d.id} className="flex flex-col gap-3 rounded-field border-2 border-dashed border-[#d9a441] bg-[#fff6e3] p-4">
    <p className="font-bold text-strong">{a("h.maybeFile")}</p>
    <p><strong dir="auto" className="block break-all">{d.filename}</strong><span className="text-muted">{a("u.pages")}: {d.pages} · {dateTime(d.created_at, l)}</span></p>
    <p>{a("h.maybeHelp")}</p>
    <span className="flex flex-wrap items-center gap-2"><a href={`/api/document/${d.id}`} target="_blank" rel="noreferrer" className={btn("outline", true)}><ExternalLink aria-hidden size={18} />{a("h.openPdf")}</a><FileButton id={d.id} /></span>
    <SettleFile id={d.id} />
  </div>));
/** One order with everything needed to handle it: the customer, the request, the file, the price and one next step. */
export function OrderCard({ c, o, options, suggested }: { c: Panel; o: Card; suggested: Suggested[]; options: Awaited<ReturnType<typeof getPrintOptions>> }) {
  const { a, t, l, s } = c, due = o.total_m === null ? null : o.total_m - o.paid_m, fresh = ["submitted", "awaiting_confirmation"].includes(o.status), args = { p_order: o.id }, sent = o.quotations.some((q) => q.status === "sent");
  const spec = (config: unknown) => { const k = (config ?? {}) as Record<string, unknown>; return [...["format", "color", "sides", "paper", "quality", "binding"].map((g) => [g, k[g]]), ...((k.finishing as string[] | undefined) ?? []).map((f) => ["finishing", f])].map(([g, v]) => options.find((x) => x.grp === g && x.code === v)).filter((x) => !!x).map((x) => pick(x, "name", l)).concat(`${a("u.pages")}: ${Number(k.pages) || 1}`).join(" · "); };
  const step = () => {
    if (o.total_m === null) return fresh && o.department === "printing" ? <OpForm big op="set_quote" args={args} label={a("h.sendPrice")} fields={[{ name: "p_amount", label: a("h.price"), type: "money", required: true }]} /> : null;
    if (fresh && sent) return <><p className="font-semibold">{a("h.waiting")}</p><OpForm big tone="outline" op="set_order_status" args={{ ...args, p_status: "confirmed" }} label={a("h.saidYes")} /></>;
    if (fresh) return <OpForm big op="set_order_status" args={{ ...args, p_status: "confirmed" }} label={a("h.accept")} />;
    if (["confirmed", "awaiting_payment", "in_production"].includes(o.status)) return <OpForm big op="set_order_status" args={{ ...args, p_status: "ready" }} label={a("h.isReady")} />;
    if (o.status === "ready" && due !== null && (due <= 0 || s.can("payments"))) return <OpForm big withKey op="collect_order" args={args} label={due > 0 ? a("or.collect", { n: money(due, l) }) : a("or.handover")} />;
    return null;
  };
  return (
    <li className="grid gap-6 rounded-card border border-line bg-surface p-5 sm:p-6 lg:grid-cols-[1fr_19rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <div><h2 className="text-[1.45rem] [overflow-wrap:anywhere]">{o.full_name}</h2>
          {o.phone && <a href={`tel:${o.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-11 items-center gap-2 text-lg font-bold text-strong underline underline-offset-4"><Phone aria-hidden size={20} /><span dir="ltr">{o.phone}</span></a>}
          <p className="flex flex-wrap items-center gap-x-3 text-muted"><span>{dateTime(o.created_at, l)}</span><span>{c.shopName(o.shop_id)}</span><OrderLink l={l} o={o} /></p></div>
        <div className="flex flex-col gap-2 text-[1.05rem]">{o.order_items.map((i) => <p key={i.id}><strong className="text-strong">{i.qty} × {pick(i, "name", l)}</strong>{i.kind === "print" && <span className="block text-muted">{spec(i.config)}</span>}</p>)}</div>
        {o.customer_note && <p className="rounded-field bg-[#fff6e3] p-4 whitespace-pre-line [overflow-wrap:anywhere]"><strong>{a("or.customerNote")}: </strong>{o.customer_note}</p>}
        {o.order_items.some((i) => i.kind === "print") && !o.uploaded_documents.length && <p className="rounded-field bg-[#fff6e3] p-4 font-semibold">{a("h.noFile")}</p>}
        <SuggestedFiles c={c} files={suggested} />
        {o.uploaded_documents.map((d) => <div key={d.id} className="flex flex-wrap items-center gap-3 rounded-field bg-tint p-4"><FileText aria-hidden size={28} className="shrink-0 text-accent" /><span className="min-w-40 flex-1"><strong dir="auto" className="block break-all text-strong">{d.filename}</strong><span className="text-muted">{a("u.pages")}: {d.pages}</span></span>
          {d.status === "valid" ? <span className="flex flex-wrap gap-2"><a href={`/api/document/${d.id}`} target="_blank" rel="noreferrer" className={btn("solid", true)}><ExternalLink aria-hidden size={18} />{a("h.openPdf")}</a><FileButton id={d.id} />{s.isOwner && d.suggested_order === o.id && <SettleFile id={d.id} linked />}</span> : <span className="text-muted">{a("or.deleted")}</span>}</div>)}
      </div>
      <div className="flex flex-col gap-4 lg:border-s lg:border-line lg:ps-6">
        <span><Pill s={o.status}>{fresh && o.total_m === null ? a("q.waiting") : t(`status.${o.status}` as SiteKey)}</Pill></span>
        {o.total_m !== null && <p><span className="text-muted">{a("total")}</span><strong className="block text-[1.7rem] leading-tight text-strong">{money(o.total_m, l)}</strong></p>}
        {step()}
        <Link href={`/${l}/admin/orders/${o.id}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{a(["collected", "cancelled", "rejected"].includes(o.status) ? "h.details" : "h.change")}</Link>
      </div>
    </li>
  );
}
