import { TransferForm } from "@/components/admin/client";
import { Head, Pages, Panel, Table } from "@/components/admin/parts";
import { pick } from "@/i18n";
import { panel, span } from "@/lib/admin/panel";
import { dateTime } from "@/lib/format";
import type { Params } from "@/lib/page";

export default async function Transfers(props: Params) {
  const c = await panel(props, "transfers"), { a, l } = c, { data, count } = await c.sb.from("stock_transfers").select("*, staff(full_name)", { count: "exact" }).order("created_at", { ascending: false }).range(...span(c.page));
  const { data: moves } = data?.length ? await c.sb.from("inventory_movements").select("transfer_id, qty, product_id, products(name_fr,name_ar,name_en)").in("transfer_id", data.map((x) => x.id)) : { data: [] };
  const what = (id: string) => [...new Map((moves ?? []).filter((m) => m.transfer_id === id).map((m) => [m.product_id, `${pick(m.products, "name", l)} × ${Math.abs(m.qty)}`])).values()];
  return (
    <>
      <Head title={a("m.transfers")} />
      <Panel className="mb-6"><TransferForm from={c.opts} to={c.shops.filter((x) => x.active).map((x) => ({ value: x.id, label: pick(x, "name", l) }))} /></Panel>
      <Panel><Table none={a("none")} heads={[a("date"), a("tr.from"), a("tr.to"), a("or.items"), a("tr.note"), a("by")]} rows={(data ?? []).map((x) => ({ key: x.id, cells: [dateTime(x.created_at, l), c.shopName(x.from_shop), c.shopName(x.to_shop), <ul key="i">{what(x.id).map((w) => <li key={w}>{w}</li>)}</ul>, x.note, x.staff?.full_name ?? "–"] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
    </>
  );
}
