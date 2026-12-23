import { CircleCheck, CircleDashed } from "lucide-react";
import { SettingsForm } from "@/components/admin/client";
import { Head, Panel, Tabs } from "@/components/admin/parts";
import { Records } from "@/components/admin/records";
import { panel } from "@/lib/admin/panel";
import { getSettings } from "@/lib/data";
import { env } from "@/lib/env";
import type { Params } from "@/lib/page";

export default async function Settings(props: Params) {
  const c = await panel(props, "settings"), { a, l } = c, s = await getSettings(), b = s.business, templates = c.sp.tab === "templates";
  const { data: low } = await c.sb.from("settings").select("value").eq("key", "low_stock_default").maybeSingle();
  const text = (k: keyof typeof b, label: string, dir?: "rtl" | "ltr") => ({ path: `business.${k}`, label, type: "text" as const, value: b[k], dir });
  return (
    <>
      <Head title={a("m.settings")} /><Tabs items={[{ href: c.base, label: a("m.settings"), on: !templates }, { href: `${c.base}?tab=templates`, label: a("r.notification_templates"), on: templates }]} />
      {templates ? <Records l={l} name="notification_templates" /> : <div className="flex flex-col gap-6">
        <Panel title={a("s.connections")}><ul>{([["Supabase", true], [`${a("c.email")} (${env.email?.via === "gmail" ? "Gmail" : "Resend"})`, !!env.email], ["WhatsApp Business", !!env.whatsapp]] as const).map(([n, ok]) => <li key={n} className="flex min-h-10 items-center gap-3">{ok ? <CircleCheck aria-hidden size={21} className="text-accent" /> : <CircleDashed aria-hidden size={21} className="text-[#9a5b00]" />}<strong>{n}</strong> {a(ok ? "s.connected" : "s.missing")}</li>)}</ul><p className="mt-2 text-muted">{a("s.currency")}</p></Panel>
        <Panel title={a("s.brand")}><SettingsForm base={{ business: b }} fields={[text("name", a("s.name")), text("tagline_fr", `${a("s.tagline")} (${a("l.fr")})`, "ltr"), text("tagline_ar", `${a("s.tagline")} (${a("l.ar")})`, "rtl"), text("tagline_en", `${a("s.tagline")} (${a("l.en")})`, "ltr"), text("email", a("c.email"), "ltr"), text("phone", a("c.phone"), "ltr"), text("whatsapp", "WhatsApp", "ltr"), text("facebook", "Facebook (https://)", "ltr"), text("instagram", "Instagram (https://)", "ltr"), { path: "business.logo", label: a("s.logo"), type: "image", value: b.logo }]} /></Panel>
        <Panel title={a("s.uploads")}><SettingsForm base={{}} fields={[{ path: "upload_max_mb", label: a("s.maxMb"), type: "int", value: s.upload_max_mb }, { path: "upload_max_files", label: a("s.maxFiles"), type: "int", value: s.upload_max_files }, { path: "document_retention_days", label: a("s.retention"), type: "int", value: s.document_retention_days }, { path: "low_stock_default", label: a("s.low"), type: "int", value: Number(low?.value ?? 5) }]} /></Panel>
        <Panel title={a("s.languages")}><SettingsForm base={{ analytics: s.analytics }} fields={[{ path: "languages", label: a("s.languages"), type: "langs", value: s.languages }, { path: "analytics.plausible_domain", label: a("s.analytics"), type: "text", value: s.analytics.plausible_domain ?? "", dir: "ltr" }]} /></Panel></div>}
    </>
  );
}
