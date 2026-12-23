import { Pos } from "@/components/admin/client";
import { Head } from "@/components/admin/parts";
import { panel } from "@/lib/admin/panel";
import type { Params } from "@/lib/page";

export default async function PosPage(props: Params) {
  const c = await panel(props, "pos"), { data } = await c.sb.from("cash_sessions").select("shop_id").is("closed_at", null);
  // Someone without the payments permission can't see register state, so no warning is shown to them.
  const open = c.s.can("payments") ? (data ?? []).map((x) => x.shop_id) : c.mine.map((x) => x.id);
  return <><Head title={c.a("m.pos")} /><Pos shops={c.opts} open={open} canDiscount={c.s.can("discounts")} /></>;
}
