import Link from "next/link";
import { CircleCheck, CircleDashed } from "lucide-react";
import { Filters, Head, Panel, Presets, Stat } from "@/components/admin/parts";
import { OrderTable } from "@/components/admin/orders";
import { Alert } from "@/components/ui";
import type { AdminKey } from "@/i18n/admin";
import { allowed, getReport, panel, range } from "@/lib/admin/panel";
import { env } from "@/lib/env";
import { money, num } from "@/lib/format";
import { getPage, getSettings } from "@/lib/data";
import type { Params } from "@/lib/page";

export default async function Overview(props: Params) {
  const c = await panel(props, "overview"), { a, l, s, sb, shop, url } = c, r = range(c.from, c.to, 1), adm = `/${l}/admin`, canOrders = s.can("orders");
  const tally = async (status: "submitted" | "awaiting_confirmation" | "in_production" | "ready") => { let q = sb.from("orders").select("id", { count: "exact", head: true }).eq("status", status); if (shop) q = q.eq("shop_id", shop); return (await q).count ?? 0; };
  let latest = sb.from("orders").select("*").eq("channel", "online").order("created_at", { ascending: false }).limit(8), bad = sb.from("notifications").select("id, orders!inner(shop_id)", { count: "exact", head: true }).in("status", ["failed", "awaiting_config"]);
  if (shop) { latest = latest.eq("shop_id", shop); bad = bad.eq("orders.shop_id", shop); }
  const [rep, pending, waiting, prod, ready, orders, failed, messages, setup] = await Promise.all([
    s.can("reports") ? getReport(r.from, r.to, shop) : null, canOrders ? tally("submitted") : 0, canOrders ? tally("awaiting_confirmation") : 0, canOrders ? tally("in_production") : 0, canOrders ? tally("ready") : 0,
    canOrders ? latest.then((x) => x.data ?? []) : [], canOrders ? bad.then((x) => x.count ?? 0) : 0, s.isOwner ? sb.from("contact_messages").select("id", { count: "exact", head: true }).eq("handled", false).then((x) => x.count ?? 0) : 0, s.isOwner ? checklist() : null,
  ]);
  async function checklist(): Promise<[AdminKey, string, boolean][]> {
    const n = async (table: "subjects" | "products" | "print_rates") => ((await sb.from(table).select("*", { count: "exact", head: true })).count ?? 0) > 0;
    const [subjects, products, rates, settings, terms, privacy] = await Promise.all([n("subjects"), n("products"), n("print_rates"), getSettings(), getPage("terms"), getPage("privacy")]);
    return [
      ["su.address", "/shops", c.shops.every((x) => x.address_fr && x.hours_fr)], ["su.contact", "/settings", !!(settings.business.email && settings.business.phone)], ["su.years", "/academic?tab=years", subjects], ["su.products", "/general", products], ["su.rates", "/printing?tab=rates", rates],
      ["su.legal", "/content", ![terms, privacy].some((p) => /\[[^\]]{4,}\]/.test(p?.body_fr ?? "["))], ["su.email", "/settings", !!env.email], ["su.whatsapp", "/settings", !!env.whatsapp],
    ];
  }
  return (
    <>
      <Head title={a("m.overview")}><Presets l={l} from={r.from} to={r.to} url={url} /></Head>
      {c.sp.denied && <div className="mb-5"><Alert>{a("noAccess")}</Alert></div>}
      {rep && <><Filters l={l} sp={{ ...c.sp, from: r.from, to: r.to }} dates shops={c.opts} />
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4"><Stat label={a("o.revenue")} value={money(rep.revenue_m, l)} hint={a("o.revenueHint")} /><Stat label={a("o.cash")} value={money(rep.cash_in_m - rep.cash_out_m, l)} /><Stat label={a("o.sales")} value={num(rep.sales, l)} /><Stat label={a("o.new")} value={num(rep.orders_created, l)} /></div></>}
      {canOrders && <><h2 className="mt-8 mb-3 text-xl">{a("o.todo")}</h2><div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={a("o.pending")} value={num(pending, l)} href={`${adm}/orders?status=submitted`} /><Stat label={a("o.await")} value={num(waiting, l)} href={`${adm}/orders?status=awaiting_confirmation`} /><Stat label={a("o.prod")} value={num(prod, l)} href={`${adm}/orders?status=in_production`} /><Stat label={a("o.ready")} value={num(ready, l)} href={`${adm}/orders?status=ready`} />
        {rep && allowed(s, "inventory") && <Stat label={a("o.low")} value={num(rep.low_stock, l)} warn={rep.low_stock > 0} href={`${adm}/inventory?low=1`} />}{s.isOwner && <Stat label={a("o.messages")} value={num(messages, l)} href={`${adm}/content?tab=messages`} />}<Stat label={a("o.failed")} value={num(failed, l)} warn={failed > 0} href={`${adm}/notifications`} /></div></>}
      {setup?.some((x) => !x[2]) && <Panel title={a("o.setup")} className="mt-8"><ul className="grid gap-x-8 sm:grid-cols-2">{setup.map(([k, href, done]) => <li key={k}><Link href={`${adm}${href}`} className="flex min-h-11 items-center gap-3 hover:underline">{done ? <CircleCheck aria-label={a("yes")} size={22} className="text-accent" /> : <CircleDashed aria-label={a("no")} size={22} className="text-[#9a5b00]" />}<span className={done ? "text-muted" : "font-semibold"}>{a(k)}</span></Link></li>)}</ul></Panel>}
      {canOrders && <Panel title={a("o.latest")} className="mt-8" more={<Link href={`${adm}/orders`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{a("all")}</Link>}><OrderTable c={c} rows={orders} /></Panel>}
      {s.can("pos") && !canOrders && <Panel className="mt-6"><Link href={`${adm}/pos`} className="text-lg font-bold underline underline-offset-4">{a("m.pos")}</Link></Panel>}
    </>
  );
}
