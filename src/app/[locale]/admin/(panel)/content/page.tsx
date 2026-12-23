import { HandledButton, SettingsForm, type SettingField } from "@/components/admin/client";
import { Head, Pages, Panel, Table, Tabs } from "@/components/admin/parts";
import { Records } from "@/components/admin/records";
import { panel, span } from "@/lib/admin/panel";
import { getSettings } from "@/lib/data";
import { dateTime } from "@/lib/format";
import type { Params } from "@/lib/page";

const tabs = ["content_pages", "home", "banners", "announcements", "testimonials", "messages"] as const;
export default async function Content(props: Params) {
  const c = await panel(props, "content"), { a, l } = c, tab = tabs.find((x) => x === c.sp.tab) ?? "content_pages", settings = await getSettings();
  const label = (x: (typeof tabs)[number]) => (x === "home" ? a("ct.heroC") : x === "messages" ? a("ct.messages") : a(`r.${x}`));
  const hero = (k: "hero_customer" | "hero_student"): SettingField[] => (["title", "sub"] as const).flatMap((f) => (["fr", "ar", "en"] as const).map((g) => ({ path: `${k}.${f}_${g}`, label: `${a(f === "title" ? "ct.title" : "ct.sub")} (${a(`l.${g}`)})`, type: f === "title" ? "text" as const : "textarea" as const, value: settings[k][`${f}_${g}`] ?? "", dir: g === "ar" ? "rtl" as const : "ltr" as const })));
  const { data, count } = tab === "messages" ? await c.sb.from("contact_messages").select("*", { count: "exact" }).order("handled").order("created_at", { ascending: false }).range(...span(c.page)) : { data: [], count: 0 };
  return (
    <>
      <Head title={a("m.content")} /><Tabs items={tabs.map((x) => ({ href: `${c.base}?tab=${x}`, label: label(x), on: x === tab }))} />
      {tab === "home" ? <div className="flex flex-col gap-6">
        <Panel title={a("ct.faculty")}><p className="mb-4 max-w-2xl text-muted">{a("ct.facultyHint")}</p><SettingsForm base={{ faculty_logo: settings.faculty_logo }} fields={[{ path: "faculty_logo.show", label: a("ct.facultyShow"), type: "bool", value: settings.faculty_logo.show }, { path: "faculty_logo.path", label: a("ct.faculty"), type: "image", value: settings.faculty_logo.path }]} /></Panel>
        {(["hero_customer", "hero_student"] as const).map((k) => <Panel key={k} title={a(k === "hero_customer" ? "ct.heroC" : "ct.heroS")}><p className="mb-4 text-muted">{a("ct.heroHint")}</p><SettingsForm base={{ [k]: settings[k] }} fields={hero(k)} /></Panel>)}</div>
        : tab === "messages" ? <Panel><Table none={a("none")} heads={[a("date"), a("f.name"), a("c.phone"), a("n.body"), ""]} rows={(data ?? []).map((m) => ({ key: m.id, muted: m.handled, cells: [dateTime(m.created_at, l), m.full_name, <span key="c" dir="ltr" className="break-all">{m.contact}</span>, <span key="m" className="block max-w-xl whitespace-pre-line" dir="auto">{m.message}</span>, <HandledButton key="h" id={m.id} handled={m.handled} />] }))} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
        : <Records l={l} name={tab} />}
    </>
  );
}
