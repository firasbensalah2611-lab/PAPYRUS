import { DeleteFile, FileButton } from "@/components/admin/client";
import { OrderLink } from "@/components/admin/orders";
import { Filters, Head, Pages, Panel, Table } from "@/components/admin/parts";
import { Pill } from "@/components/ui";
import { clean, panel, span } from "@/lib/admin/panel";
import { bytes, date, dateTime } from "@/lib/format";
import type { Params } from "@/lib/page";
import { serviceClient } from "@/lib/supabase/server";

/** Files without an order go in the first nightly clean-up (03:00 UTC) after 24 hours. */
const cleanup = (sent: string) => { const d = new Date(Date.parse(sent) + 86400_000), at = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 3); return new Date(at > d.getTime() ? at : at + 86400_000).toISOString(); };

export default async function Uploads(props: Params) {
  const c = await panel(props, "uploads"), { a, l, s } = c, text = clean(c.sp.q), state = c.sp.status === "deleted" ? "deleted" : "valid", manager = s.isOwner || s.role === "manager";
  let q = c.sb.from("uploaded_documents").select("*, orders!inner(id, ref, full_name, shop_id)", { count: "exact" }).eq("status", state).order("created_at", { ascending: false });
  if (c.shop) q = q.eq("orders.shop_id", c.shop);
  if (text) q = q.ilike("filename", `%${text}%`);
  let loose = serviceClient().from("uploaded_documents").select("id, filename, created_at, pages, size_bytes").is("order_id", null).is("suggested_order", null).eq("status", "valid").order("created_at", { ascending: false }).limit(100);
  if (text) loose = loose.ilike("filename", `%${text}%`);
  const [{ data, count }, { data: alone }] = await Promise.all([q.range(...span(c.page)), s.isOwner && state === "valid" ? loose : { data: [] }]);
  return (
    <>
      <Head title={a("m.uploads")} />
      <Filters l={l} sp={c.sp} search={a("m.uploads")} shops={c.opts} selects={[{ name: "status", label: a("u.status"), options: [{ value: "valid", label: a("u.valid") }, { value: "deleted", label: a("or.deleted") }] }]} />
      {!!alone?.length && <Panel title={a("u.loose")} className="mb-6"><p className="mb-3 text-muted">{a("u.looseHelp")}</p><Table none={a("none")} heads={[a("or.files"), a("or.ref"), a("date"), a("u.pages"), a("u.size"), a("or.deleteAfter"), ""]} rows={alone.map((d) => ({ key: d.id, cells: [<strong key="f" dir="auto" className="break-all">{d.filename}</strong>, <Pill key="r" s="awaiting_confirmation">{a("u.unattached")}</Pill>, dateTime(d.created_at, l), d.pages, bytes(d.size_bytes ?? 0, l), dateTime(cleanup(d.created_at), l), <span key="x" className="flex flex-wrap justify-end gap-1"><FileButton id={d.id} /><DeleteFile id={d.id} /></span>] }))} /></Panel>}
      <Panel><Table none={a("none")} heads={[a("or.files"), a("or.ref"), a("date"), a("u.pages"), a("u.size"), a("or.deleteAfter"), ""]} rows={(data ?? []).map((d) => ({ key: d.id, cells: [<strong key="f" dir="auto" className="break-all">{d.filename}</strong>, <span key="r"><OrderLink l={l} o={d.orders} /><span className="block text-muted">{d.orders.full_name}</span></span>, dateTime(d.created_at, l), d.pages, bytes(d.size_bytes ?? 0, l), d.status === "deleted" ? a("or.deleted") : d.delete_after ? date(d.delete_after, l) : "–", d.status === "valid" ? <span key="x" className="flex flex-wrap justify-end gap-1"><FileButton id={d.id} />{manager && <DeleteFile id={d.id} />}</span> : null] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
