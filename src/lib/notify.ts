import "server-only";
import { createTransport } from "nodemailer";
import { Resend } from "resend";
import { isLocale, pick, type Locale } from "@/i18n";
import type { Database } from "./database.types";
import { allow } from "./access";
import { env } from "./env";
import { dateTime, money } from "./format";
import { waNumber } from "./phone";
import { serviceClient } from "./supabase/server";

type Note = Database["public"]["Tables"]["notifications"]["Row"];
type Sent = { status: "sent" | "failed" | "awaiting_config"; detail: string; id?: string };
export const fill = (text: string, v: Record<string, string>) => text.replace(/\{\{(\w+)\}\}/g, (_, k: string) => v[k] ?? "");
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Anyone can type a name on an order, and the shop then writes to the address they gave. The name must never carry a link. */
export const plainName = (s: string) => s.replace(/https?:\/\/|www\./gi, " ").replace(/[./:@\\](?=\S)/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);

export async function orderVars(orderId: string, l: Locale) {
  const sb = serviceClient();
  const [{ data: o }, { data: items }, { data: quote }] = await Promise.all([
    sb.from("orders").select("*, shops(*)").eq("id", orderId).single(),
    sb.from("order_items").select("*").eq("order_id", orderId),
    sb.from("quotations").select("note").eq("order_id", orderId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (!o) return null;
  const tbd = { fr: "sur devis", ar: "حسب العرض", en: "to be quoted" }[l], soon = { fr: "à venir", ar: "سيُعلن قريبًا", en: "to be announced" }[l];
  return {
    order: o,
    vars: {
      name: plainName(o.full_name), ref: o.ref, items: (items ?? []).map((i) => `- ${pick(i, "name", l)} × ${i.qty}`).join("\n"),
      total: o.total_m === null ? tbd : money(o.total_m, l), shop: pick(o.shops, "name", l), address: pick(o.shops, "address", l) || soon,
      hours: pick(o.shops, "hours", l) || soon, pickup: pick(o.shops, "pickup", l), eta: o.eta ? dateTime(o.eta, l) : soon,
      link: `${env.linkUrl}/${l}/track?ref=${o.ref}`, note: quote?.note ?? "",
    } as Record<string, string>,
  };
}
export async function renderNote(n: Pick<Note, "event" | "channel" | "locale" | "order_id">) {
  const l: Locale = isLocale(n.locale) ? n.locale : "fr";
  const [ctx, { data: tpl }] = await Promise.all([
    orderVars(n.order_id, l),
    serviceClient().from("notification_templates").select("*").eq("event", n.event).eq("channel", n.channel).eq("locale", l).maybeSingle(),
  ]);
  if (!ctx || !tpl) return null;
  return { l, tpl, vars: ctx.vars, subject: fill(tpl.subject ?? "", ctx.vars), body: fill(tpl.body, ctx.vars).replace(/\n{3,}/g, "\n\n") };
}
async function sendEmail(n: Note): Promise<Sent> {
  const mail = env.email;
  if (!mail) return { status: "awaiting_config", detail: "No email service is set (Resend or Gmail)" };
  // Anyone can order with somebody else's address. The order always goes through; past 12 an hour its email waits for a later try.
  if (n.event === "order_submitted" && !(await allow("order-mail", 12, 3600, `mail:${n.recipient!.toLowerCase()}`))) return { status: "failed", detail: "Too many order emails to this address in one hour" };
  const m = await renderNote(n);
  if (!m) return { status: "failed", detail: "template or order missing" };
  const html = `<div dir="${m.l === "ar" ? "rtl" : "ltr"}" lang="${m.l}" style="font:16px/1.6 Arial,sans-serif;color:#20283a;max-width:560px;margin:auto;padding:24px"><p style="font:600 22px Georgia,serif;letter-spacing:1px;color:#14284b;margin:0 0 20px">PAPYRUS</p>${esc(m.body).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#0f766e">$1</a>').replace(/\n/g, "<br>")}</div>`;
  if (mail.via === "gmail") {
    // Gmail has no repeat protection, so the fixed Message-ID at least lets mailboxes group a retry with the first copy.
    const r = await createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: mail.user, pass: mail.pass }, connectionTimeout: 10000, socketTimeout: 15000 })
      .sendMail({ from: mail.from, to: n.recipient!, subject: m.subject, text: m.body, html, messageId: `<papyrus-${n.id}@${mail.user.split("@")[1]}>` });
    return r.accepted.length ? { status: "sent", detail: "", id: r.messageId } : { status: "failed", detail: r.response };
  }
  // The same key on every retry: the provider drops a repeat instead of writing to the customer twice.
  const { data, error } = await new Resend(mail.key).emails.send({ from: mail.from, to: n.recipient!, subject: m.subject, text: m.body, html }, { idempotencyKey: `papyrus-${n.id}` });
  return error ? { status: "failed", detail: `${error.name}: ${error.message}` } : { status: "sent", detail: "", id: data?.id };
}
async function sendWhatsapp(n: Note): Promise<Sent> {
  if (!env.whatsapp) return { status: "awaiting_config", detail: "WHATSAPP_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not set" };
  const m = await renderNote(n);
  if (!m) return { status: "failed", detail: "template or order missing" };
  // Meta only lets a business start a conversation with a template it has approved.
  if (!m.tpl.provider_template) return { status: "awaiting_config", detail: "No approved WhatsApp template name for this message" };
  const flat = (s: string) => s.replace(/\s+/g, " ").trim() || "-";
  const params = [m.vars.name, m.vars.ref, m.vars.total, m.vars.shop, m.vars.address, m.vars.hours].map((x) => ({ type: "text", text: flat(x) }));
  const r = await fetch(`https://graph.facebook.com/${env.whatsapp.version}/${env.whatsapp.phoneId}/messages`, {
    method: "POST", signal: AbortSignal.timeout(15000), headers: { authorization: `Bearer ${env.whatsapp.token}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: waNumber(n.recipient), type: "template", template: { name: m.tpl.provider_template, language: { code: m.l }, components: [{ type: "body", parameters: params }] } }),
  });
  const j = (await r.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
  return r.ok && j.messages?.[0] ? { status: "sent", detail: "", id: j.messages[0].id } : { status: "failed", detail: j.error?.message ?? `HTTP ${r.status}` };
}
/** Sends whatever is waiting. A failure in one message or channel never stops the others, and never touches the order. */
export async function dispatch(limit = 20) {
  const sb = serviceClient(), count = { sent: 0, failed: 0, awaiting_config: 0 };
  const { data, error } = await sb.rpc("claim_notifications", { p_limit: limit });
  if (error) { console.error("claim notifications", error.message); return count; }
  await Promise.all((data ?? []).map(async (n) => {
    let r: Sent;
    try { r = await (n.channel === "email" ? sendEmail(n) : sendWhatsapp(n)); } catch (e) { r = { status: "failed", detail: e instanceof Error ? e.message : "unknown" }; }
    count[r.status]++;
    const { error: e } = await sb.rpc("finish_notification", { p_id: n.id, p_status: r.status, p_detail: r.detail, p_provider_id: r.id ?? "" });
    if (e) console.error("finish notification", e.message);
  }));
  return count;
}
