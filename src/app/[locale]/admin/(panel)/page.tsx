import Link from "next/link";
import { AutoRefresh } from "@/components/admin/client";
import { OrderCard } from "@/components/admin/orders";
import { Head, Pages, Panel, Tabs } from "@/components/admin/parts";
import { Alert, btn } from "@/components/ui";
import type { AdminKey } from "@/i18n/admin";
import { clean, panel, span } from "@/lib/admin/panel";
import { suggestedFiles } from "@/lib/admin/queries";
import { getPrintOptions } from "@/lib/data";
import { num } from "@/lib/format";
import type { Params } from "@/lib/page";

/** The four steps an order goes through, as the shop sees them. */
const steps = { new: ["submitted", "awaiting_confirmation"], work: ["confirmed", "awaiting_payment", "in_production"], ready: ["ready"], done: ["collected", "cancelled", "rejected"] } as const;
type Step = keyof typeof steps;
/** The page the dashboard opens on: every online order with its customer, files, price and next step together. */
export default async function Home(props: Params) {
  const c = await panel(props, "overview"), { a, l, s, sb, sp, shop, url } = c, denied = sp.denied && <div className="mb-5"><Alert>{a("noAccess")}</Alert></div>;
  if (!s.can("orders")) return <><Head title={a("welcome")} />{denied}{s.can("pos") && <Panel><Link href={`/${l}/admin/pos`} className={btn()}>{a("m.pos")}</Link></Panel>}</>;
  const step: Step = sp.step && Object.hasOwn(steps, sp.step) ? (sp.step as Step) : "new", text = clean(sp.q), digits = text.replace(/\D/g, "");
  const tally = async (k: Step) => { let q = sb.from("orders").select("id", { count: "exact", head: true }).eq("channel", "online").in("status", steps[k]); if (shop) q = q.eq("shop_id", shop); return (await q).count ?? 0; };
  let list = sb.from("orders").select("*, order_items(id, kind, name_fr, name_ar, name_en, qty, config), uploaded_documents(id, filename, pages, status, suggested_order), quotations(status)", { count: "exact" }).eq("channel", "online").order("created_at", { ascending: false }).order("id");
  if (shop) list = list.eq("shop_id", shop);
  // A search looks through every step.
  list = text ? list.or(`ref.ilike.%${text}%,full_name.ilike.%${text}%,email.ilike.%${text}%${digits.length >= 3 ? `,phone_norm.ilike.%${digits}%` : ""}`) : list.in("status", steps[step]);
  const [{ data, count, error }, fresh, work, ready, options] = await Promise.all([list.range(...span(c.page)), tally("new"), tally("work"), tally("ready"), getPrintOptions()]), n = { new: fresh, work, ready, done: null }, files = s.isOwner ? await suggestedFiles((data ?? []).map((o) => o.id)) : [];
  return (
    <>
      <AutoRefresh />
      <Head title={a("m.overview")}><form method="get" role="search" className="flex gap-2">{shop && s.isOwner && <input type="hidden" name="shop" value={shop} />}<input name="q" type="search" defaultValue={sp.q} aria-label={a("or.searchHint")} placeholder={a("or.searchHint")} className="field min-w-0" /><button className={btn("outline", true)}>{a("search")}</button></form></Head>
      {denied}
      <Tabs items={(Object.keys(steps) as Step[]).map((k) => ({ href: url({ step: k, q: undefined }), label: `${a(`h.${k}` as AdminKey)}${n[k] === null ? "" : ` (${num(n[k], l)})`}`, on: !text && k === step }))} />
      {error ? <Alert>{c.t("err.GENERIC")}</Alert> : !data?.length ? <Panel><p className="py-8 text-center text-lg text-muted">{a(text ? "none" : `h.${step}None` as AdminKey)}</p></Panel> : <ul className="grid gap-5">{data.map((o) => <OrderCard key={o.id} c={c} o={o} options={options} suggested={files.filter((f) => f.suggested_order === o.id)} />)}</ul>}
      <Pages l={l} page={c.page} count={count ?? 0} url={url} />
    </>
  );
}
