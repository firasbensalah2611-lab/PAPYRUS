import { SettingsForm } from "@/components/admin/client";
import { Head, Panel, Tabs } from "@/components/admin/parts";
import { Records } from "@/components/admin/records";
import { panel } from "@/lib/admin/panel";
import { getSettings } from "@/lib/data";
import type { Params } from "@/lib/page";

const tabs = { "": "print_services", options: "print_options", rates: "print_rates" } as const;
export default async function Printing(props: Params) {
  const c = await panel(props, "printing"), tab = c.sp.tab === "options" || c.sp.tab === "rates" ? c.sp.tab : "", { manual_print_price } = await getSettings();
  return <><Head title={c.a("m.printing")} /><Panel title={c.a("ps.who")} className="mb-6"><p className="mb-3 max-w-2xl text-muted">{c.a("ps.whoHelp")}</p><SettingsForm base={{}} fields={[{ path: "manual_print_price", label: c.a("ps.manual"), type: "bool", value: manual_print_price }]} /></Panel><Tabs items={(Object.keys(tabs) as (keyof typeof tabs)[]).map((k) => ({ href: `${c.base}${k ? `?tab=${k}` : ""}`, label: c.a(`r.${tabs[k]}`), on: k === tab }))} /><Records l={c.l} name={tabs[tab]} /></>;
}
