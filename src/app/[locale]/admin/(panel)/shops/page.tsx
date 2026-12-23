import { Head } from "@/components/admin/parts";
import { Records } from "@/components/admin/records";
import { panel } from "@/lib/admin/panel";
import type { Params } from "@/lib/page";

export default async function Shops(props: Params) { const c = await panel(props, "shops"); return <><Head title={c.a("m.shops")} /><Records l={c.l} name="shops" /></>; }
