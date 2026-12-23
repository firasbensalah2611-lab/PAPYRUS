import Link from "next/link";
import { OpForm, SendWaiting } from "@/components/admin/client";
import { OrderLink } from "@/components/admin/orders";
import { Filters, Head, Pages, Panel, Table } from "@/components/admin/parts";
import { btn, Pill } from "@/components/ui";
import type { AdminKey } from "@/i18n/admin";
import { panel, span } from "@/lib/admin/panel";
import { env } from "@/lib/env";
import { dateTime } from "@/lib/format";
import type { Params } from "@/lib/page";

const states = ["queued", "sending", "sent", "failed", "skipped", "awaiting_config"] as const, events = ["order_submitted", "order_confirmed", "quotation_ready", "production_started", "ready_for_pickup", "order_cancelled", "order_rejected"] as const;
export default async function Notifications(props: Params) {
  const c = await panel(props, "notifications"), { a, l, sp } = c, state = states.find((x) => x === sp.status), ev = events.find((x) => x === sp.event), ch = (["email", "whatsapp"] as const).find((x) => x === sp.channel);
  let q = c.sb.from("notifications").select("*, orders!inner(id, ref, shop_id)", { count: "exact" }).order("created_at", { ascending: false });
  if (c.shop) q = q.eq("orders.shop_id", c.shop);
  if (state) q = q.eq("status", state);
  if (ev) q = q.eq("event", ev);
  if (ch) q = q.eq("channel", ch);
  const { data, count } = await q.range(...span(c.page)), note = "rounded-field bg-[#fff0d6] px-4 py-3 text-[#7a4a00]";
  return (
    <>
      <Head title={a("m.notifications")}>{c.s.isOwner && <><Link href={`/${l}/admin/settings?tab=templates`} className={btn("outline", true)}>{a("r.notification_templates")}</Link><SendWaiting /></>}</Head>
      <div className="mb-5 flex flex-col gap-2">{!env.email && <p className={note}>{a("n.emailOff")}</p>}{!env.whatsapp && <p className={note}>{a("n.waOff")}</p>}</div>
      <Filters l={l} sp={sp} shops={c.opts} selects={[{ name: "status", label: a("or.status"), options: states.map((x) => ({ value: x, label: a(`ns.${x}`) })) }, { name: "event", label: a("n.event"), options: events.map((x) => ({ value: x, label: a(`ev.${x}`) })) }, { name: "channel", label: a("n.channel"), options: [{ value: "email", label: a("c.email") }, { value: "whatsapp", label: "WhatsApp" }] }]} />
      <Panel><Table none={a("none")} heads={[a("date"), a("or.ref"), a("n.event"), a("n.to"), a("or.status"), a("n.attempts"), ""]} rows={(data ?? []).map((n) => ({ key: n.id, cells: [dateTime(n.sent_at ?? n.created_at, l), <OrderLink key="o" l={l} o={n.orders} />, `${a(`ev.${n.event}` as AdminKey)} · ${n.channel === "email" ? a("c.email") : "WhatsApp"}`, <span key="t" dir="ltr" className="break-all">{n.recipient ?? "–"}</span>, <span key="s"><Pill s={n.status}>{a(`ns.${n.status}`)}</Pill>{n.last_error && <span className="mt-1 block max-w-64 text-[0.88rem] text-muted" dir="auto">{n.last_error}</span>}</span>, n.attempts, n.recipient ? <OpForm key="r" op="resend_notification" args={{ p_id: n.id }} tone="soft" label={a("or.resend")} /> : null] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
