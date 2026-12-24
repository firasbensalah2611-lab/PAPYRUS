import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { DeleteFile, FileButton, OpForm, SettleFile } from "@/components/admin/client";
import { SuggestedFiles } from "@/components/admin/orders";
import { Head, Panel } from "@/components/admin/parts";
import { Alert, btn, cx, Pill } from "@/components/ui";
import { pick, type SiteKey } from "@/i18n";
import type { AdminKey } from "@/i18n/admin";
import { isId, panel } from "@/lib/admin/panel";
import { suggestedFiles } from "@/lib/admin/queries";
import { getPrintOptions } from "@/lib/data";
import { bytes, date, dateTime, money } from "@/lib/format";
import { renderNote } from "@/lib/notify";
import { waNumber } from "@/lib/phone";
import type { Params } from "@/lib/page";

const next: Record<string, string[]> = {
  submitted: ["confirmed", "awaiting_confirmation", "rejected", "cancelled"], awaiting_confirmation: ["confirmed", "rejected", "cancelled"], confirmed: ["in_production", "ready", "awaiting_payment", "cancelled"], awaiting_payment: ["in_production", "ready", "cancelled"], in_production: ["ready", "cancelled"], ready: ["in_production", "cancelled"],
};
const Row = ({ k, children }: { k: string; children: ReactNode }) => <div className="flex justify-between gap-4 py-1.5"><dt className="text-muted">{k}</dt><dd className="text-end font-semibold">{children}</dd></div>;
export default async function OrderPage(props: Params<{ id: string }>) {
  const c = await panel(props, "orders"), { a, t, l, s, sb } = c, { id } = await props.params;
  if (!isId(id)) notFound();
  const { data: o } = await sb.from("orders").select("*").eq("id", id).maybeSingle();
  if (!o || (!s.isOwner && o.shop_id !== s.shop_id)) notFound(); // the row rules already hide other shops
  const [{ data: items }, { data: hist }, { data: notes }, { data: quotes }, { data: pays }, { data: docs }, { data: msgs }, options, { data: serve }] = await Promise.all([
    sb.from("order_items").select("*").eq("order_id", id), sb.from("order_status_history").select("*").eq("order_id", id).order("id"), sb.from("order_notes").select("*").eq("order_id", id).order("created_at"), sb.from("quotations").select("*").eq("order_id", id).order("created_at", { ascending: false }),
    sb.from("payments").select("*").eq("order_id", id).order("created_at"), sb.from("uploaded_documents").select("*").eq("order_id", id).order("created_at"), sb.from("notifications").select("*").eq("order_id", id).order("created_at"), getPrintOptions(), sb.from("shops").select("id").eq("active", true),
  ]);
  const manager = s.isOwner || s.role === "manager", due = o.total_m === null ? null : o.total_m - o.paid_m, moves = next[o.status] ?? [], live = moves.length > 0, blocked = o.total_m === null;
  const opt = (g: string, v: unknown) => { const x = options.find((i) => i.grp === g && i.code === v); return x ? `${a(`og.${g}` as AdminKey)}: ${pick(x, "name", l)}` : ""; };
  const manual = await Promise.all((msgs ?? []).map(async (m) => {
    if (m.channel === "whatsapp" ? !o.whatsapp_consent || !o.phone : !o.email) return null;
    const r = await renderNote(m);
    return r && (m.channel === "whatsapp" ? `https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(r.body)}` : `mailto:${encodeURIComponent(o.email!)}?subject=${encodeURIComponent(r.subject)}&body=${encodeURIComponent(r.body)}`);
  }));
  const maybe = s.isOwner ? await suggestedFiles([o.id]) : [], others = (serve ?? []).filter((x) => x.id !== o.shop_id);
  return (
    <>
      <Link href={`/${l}/admin`} className="no-print mb-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{a("h.back")}</Link>
      <Head title={o.ref}><Pill s={o.status}>{t(`status.${o.status}` as SiteKey)}</Pill><Pill s={o.payment_status}>{t(`pay.${o.payment_status}` as SiteKey)}</Pill><Link href={`/${l}/admin/receipt/${o.id}`} target="_blank" className={btn("outline", true)}>{a("or.receipt")}</Link></Head>
      <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-5">
          <Panel title={a("or.items")}>
            <ul className="divide-y divide-line">{(items ?? []).map((i) => { const k = i.config as Record<string, unknown>; const spec = i.kind === "print" ? [...["format", "color", "sides", "paper", "quality", "binding"].map((g) => opt(g, k[g])), ...((k.finishing as string[] | undefined) ?? []).map((f) => opt("finishing", f)), `${a("u.pages")}: ${Number(k.pages) || 1}`].filter(Boolean) : []; return (
              <li key={i.id} className="flex justify-between gap-5 py-3"><div><strong className="text-strong">{pick(i, "name", l)}</strong> × {i.qty}{spec.length > 0 && <ul className="mt-1 text-muted">{spec.map((x) => <li key={x}>{x}</li>)}</ul>}</div><span className="font-semibold whitespace-nowrap">{i.total_m === null ? t("order.tbd") : money(i.total_m, l)}</span></li>); })}</ul>
            <dl className="mt-2 border-t border-line pt-3">{o.discount_m > 0 && <Row k={t("cart.discount")}>−{money(o.discount_m, l)}</Row>}<Row k={a("total")}><span className="text-xl text-strong">{o.total_m === null ? t("order.tbd") : money(o.total_m, l)}</span>{o.price_is_estimate && o.total_m !== null && ` (${t("order.estimate")})`}</Row>{o.paid_m > 0 && <Row k={a("or.paid")}>{money(o.paid_m, l)}</Row>}{due !== null && due > 0 && live && <Row k={a("or.due")}>{money(due, l)}</Row>}</dl>
            {o.customer_note && <p className="mt-3 rounded-field bg-[#fff6e3] p-4 whitespace-pre-line"><strong>{a("or.customerNote")}: </strong>{o.customer_note}</p>}
          </Panel>
          {maybe.length > 0 && <Panel title={a("or.files")}><SuggestedFiles c={c} files={maybe} /></Panel>}
          {(docs ?? []).length > 0 && <Panel title={a("or.files")}><ul className="divide-y divide-line">{docs!.map((d) => <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="min-w-0"><strong dir="auto" className="break-all">{d.filename}</strong><span className="block text-[0.95rem] text-muted">{d.pages} {a("u.pages")} · {bytes(d.size_bytes ?? 0, l)}{d.delete_after && d.status === "valid" && ` · ${a("or.deleteAfter")} ${date(d.delete_after, l)}`}</span></span>{d.status === "valid" ? <span className="flex flex-wrap gap-2"><FileButton id={d.id} />{s.isOwner && d.suggested_order === o.id && <SettleFile id={d.id} linked />}{manager && <DeleteFile id={d.id} />}</span> : <span className="text-muted">{a("or.deleted")}</span>}</li>)}</ul></Panel>}
          {live && <Panel title={a("or.move")}>
            {o.status === "ready" && due !== null && (due === 0 || s.can("payments")) && <div className="mb-5"><OpForm op="collect_order" withKey args={{ p_order: o.id }} label={due > 0 ? a("or.collect", { n: money(due, l) }) : a("or.handover")} /></div>}
            {blocked && <div className="mb-4"><Alert>{a("q.waiting")}</Alert></div>}
            <div className="flex flex-wrap items-start gap-2">{moves.filter((m) => !["cancelled", "rejected"].includes(m) && !(blocked && m !== "awaiting_confirmation")).map((m, i) => <OpForm key={m} op="set_order_status" args={{ p_order: o.id, p_status: m }} tone={i === 0 && o.status !== "ready" ? "solid" : "soft"} label={a(`or.act.${m}` as AdminKey)} />)}</div>
            <div className="mt-5 grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
              <OpForm key={o.eta} op="set_order_eta" args={{ p_order: o.id }} tone="outline" keepOpen label={a("or.setEta")} fields={[{ name: "p_eta", label: a("or.eta"), type: "datetime", required: true, value: o.eta ? new Date(Date.parse(o.eta) + 3600_000).toISOString().slice(0, 16) : undefined }]} />
              {manager && others.length > 0 && <OpForm op="change_pickup" args={{ p_order: o.id }} tone="outline" label={a("or.changeShop")} fields={[{ name: "p_shop", label: a("shop"), type: "select", required: true, options: others.map((x) => ({ value: x.id, label: c.shopName(x.id) })) }]} />}
            </div>
            <details className="mt-5 border-t border-line pt-3"><summary className="min-h-11 py-2 font-semibold text-danger">{a(moves.includes("rejected") ? "or.act.rejected" : "or.act.cancelled")}…</summary><div className="mt-2"><OpForm op="set_order_status" tone="danger" confirm={t("order.cancelSure")} args={{ p_order: o.id }} label={a("confirm")} fields={[{ name: "p_status", label: a("or.status"), type: "select", options: moves.filter((m) => ["rejected", "cancelled"].includes(m)).map((m) => ({ value: m, label: a(`or.act.${m}` as AdminKey) })) }, { name: "p_note", label: a("or.reason"), type: "text" }]} /></div></details>
          </Panel>}
          {o.department === "printing" && ["submitted", "awaiting_confirmation", "confirmed"].includes(o.status) && <Panel title={a("or.quote")}><OpForm op="set_quote" args={{ p_order: o.id }} label={a("or.sendQuote")} fields={[{ name: "p_amount", label: a("or.amount"), type: "money", required: true }, { name: "p_eta", label: a("or.eta"), type: "datetime" }, { name: "p_note", label: a("or.reason"), type: "textarea" }]} /></Panel>}
          {(quotes ?? []).length > 0 && <Panel title={a("m.quotations")}><ul className="divide-y divide-line">{quotes!.map((q) => <li key={q.id} className="flex flex-wrap justify-between gap-3 py-2.5"><span><strong>{money(q.amount_m, l)}</strong> · {dateTime(q.created_at, l)}{q.note && <span className="block text-muted">{q.note}</span>}</span><span className="font-semibold">{a(`q.${q.status}` as AdminKey)}</span></li>)}</ul></Panel>}
          {s.can("payments") && <Panel title={a("or.pay")}>
            {!pays?.length && <p className="mb-3 text-muted">{a("none")}</p>}{(pays ?? []).length > 0 && <ul className="mb-4 divide-y divide-line">{pays!.map((p) => <li key={p.id} className="flex justify-between gap-4 py-2"><span>{a("or.receipt")} {p.receipt_no} · {dateTime(p.created_at, l)} · {p.staff_name}{p.note && ` · ${p.note}`}</span><strong className="whitespace-nowrap">{p.kind === "refund" ? "−" : ""}{money(p.amount_m, l)}</strong></li>)}</ul>}
            <div className="grid items-start gap-6 sm:grid-cols-2">
              {live && due !== null && due > 0 && !["submitted", "awaiting_confirmation"].includes(o.status) && <OpForm op="record_payment" withKey args={{ p_order: o.id, p_kind: "payment" }} label={a("or.take")} fields={[{ name: "p_amount", label: a("or.amount"), type: "money", required: true }]} />}
              {manager && o.paid_m > 0 && <OpForm op="record_payment" withKey tone="outline" confirm={`${a("or.refund")} ?`} args={{ p_order: o.id, p_kind: "refund" }} label={a("or.refund")} fields={[{ name: "p_amount", label: a("or.amount"), type: "money", required: true }, { name: "p_note", label: a("or.reason"), type: "text" }]} />}
            </div></Panel>}
        </div>
        <div className="flex flex-col gap-5">
          <Panel title={a("or.customer")}><dl><Row k={a("f.name")}>{o.full_name}</Row>{o.phone && <Row k={a("c.phone")}><a href={`tel:${o.phone.replace(/[^\d+]/g, "")}`} dir="ltr" className="underline">{o.phone}</a></Row>}{o.email && <Row k={a("c.email")}><a href={`mailto:${o.email}`} dir="ltr" className="break-all underline">{o.email}</a></Row>}<Row k={a("or.type")}>{a(`t.${o.customer_type}` as AdminKey)}</Row><Row k={a("or.channel")}>{a(o.channel === "pos" ? "or.pos" : "or.online")}</Row><Row k={a("shop")}>{c.shopName(o.shop_id)}</Row><Row k={a("or.eta")}>{o.eta ? dateTime(o.eta, l) : "–"}</Row>{o.phone && <Row k="WhatsApp">{a(o.whatsapp_consent ? "or.consent" : "or.noConsent")}</Row>}</dl></Panel>
          <Panel title={a("or.notes")}><ul className="mb-4 flex flex-col gap-3">{(notes ?? []).map((n) => <li key={n.id} className="rounded-field bg-bg p-3"><p className="whitespace-pre-line">{n.body}</p><span className="text-[0.92rem] text-muted">{n.staff_name}, {dateTime(n.created_at, l)}</span></li>)}</ul><OpForm op="add_order_note" args={{ p_order: o.id }} tone="outline" label={a("or.addNote")} fields={[{ name: "p_body", label: a("tr.note"), type: "textarea", required: true }]} /></Panel>
          {(msgs ?? []).length > 0 && <Panel title={a("or.messages")}><ul className="divide-y divide-line">{msgs!.map((m, i) => <li key={m.id} className="flex flex-col gap-2 py-3"><span className="flex items-center justify-between gap-3"><span className="font-semibold">{a(`ev.${m.event}` as AdminKey)} · {m.channel === "email" ? a("c.email") : "WhatsApp"}</span><Pill s={m.status}>{a(`ns.${m.status}` as AdminKey)}</Pill></span>{m.last_error && <span className="text-[0.92rem] text-muted" dir="auto">{m.last_error}</span>}<span className="flex flex-wrap gap-2">{m.recipient && <OpForm op="resend_notification" args={{ p_id: m.id }} tone="soft" label={a("or.resend")} />}{manual[i] && <a href={manual[i]!} target="_blank" rel="noreferrer" className={btn("ghost", true)}>{a("or.manual")}</a>}</span></li>)}</ul></Panel>}
          <Panel title={a("or.history")}><ol className="flex flex-col gap-3">{(hist ?? []).map((h, i) => <li key={h.id} className={cx("border-s-[3px] ps-3", i === hist!.length - 1 ? "border-accent" : "border-line")}><strong>{t(`status.${h.to_status}` as SiteKey)}</strong><span className="block text-[0.95rem] text-muted">{dateTime(h.created_at, l)}{h.staff_name && ` · ${h.staff_name}`}</span>{h.note && <span className="block">{h.note}</span>}</li>)}</ol></Panel>
        </div>
      </div>
    </>
  );
}
