import { Head, Tabs } from "@/components/admin/parts";
import { Records } from "@/components/admin/records";
import { panel } from "@/lib/admin/panel";
import type { Params } from "@/lib/page";

const tabs = { "": "print_services", options: "print_options", rates: "print_rates" } as const;
export default async function Printing(props: Params) {
  const c = await panel(props, "printing"), tab = c.sp.tab === "options" || c.sp.tab === "rates" ? c.sp.tab : "";
  return <><Head title={c.a("m.printing")} /><Tabs items={(Object.keys(tabs) as (keyof typeof tabs)[]).map((k) => ({ href: `${c.base}${k ? `?tab=${k}` : ""}`, label: c.a(`r.${tabs[k]}`), on: k === tab }))} /><Records l={c.l} name={tabs[tab]} /></>;
}
