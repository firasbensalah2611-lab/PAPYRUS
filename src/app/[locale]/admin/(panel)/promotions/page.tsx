import { Head } from "@/components/admin/parts";
import { Records } from "@/components/admin/records";
import { panel } from "@/lib/admin/panel";
import type { Params } from "@/lib/page";

export default async function Promotions(props: Params) { const c = await panel(props, "promotions"); return <><Head title={c.a("m.promotions")} /><Records l={c.l} name="promotions" /></>; }
