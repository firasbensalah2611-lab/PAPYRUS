import { notFound } from "next/navigation";
import { RecordForm, ServiceShops, type FormField } from "@/components/admin/client";
import { Head } from "@/components/admin/parts";
import { readTable, refOptions } from "@/components/admin/records";
import { pick } from "@/i18n";
import { panel, type ModuleKey } from "@/lib/admin/panel";
import { columns, resource, rowKey, type ResourceName } from "@/lib/admin/resources";
import { moneyInput } from "@/lib/format";
import type { Params } from "@/lib/page";

/** Which module each kind of record belongs to: that module's permission applies, and "back" returns there. */
const home: Record<ResourceName, [ModuleKey, string]> = {
  universities: ["academic", "?tab=universities"], academic_years: ["academic", "?tab=years"], subjects: ["academic", "?tab=subjects"], categories: ["general", "?tab=categories"], print_services: ["printing", ""], print_options: ["printing", "?tab=options"], print_rates: ["printing", "?tab=rates"],
  shops: ["shops", ""], content_pages: ["content", ""], banners: ["content", "?tab=banners"], announcements: ["content", "?tab=announcements"], testimonials: ["content", "?tab=testimonials"], promotions: ["promotions", ""], notification_templates: ["settings", "?tab=templates"],
};
export default async function Manage(props: Params<{ resource: string; id: string }>) {
  const { resource: name, id: raw } = await props.params, r = resource(name), id = decodeURIComponent(raw);
  if (!r) notFound();
  const [mod, tab] = home[name as ResourceName], c = await panel(props, mod), { a, l } = c, fresh = id === "new";
  if (fresh && r.canAdd === false) notFound();
  const row = fresh ? null : (await readTable(r.table)).find((x) => rowKey(r, x) === id);
  if (!fresh && !row) notFound();
  const dep = String(row?.department ?? c.sp.department ?? "") || undefined, back = name === "categories" && dep === "academic" ? `/${l}/admin/academic?tab=categories` : `${c.base}${tab}`;
  const fields: FormField[] = (await Promise.all(r.fields.map(async (f) => {
    const options = f.type === "select" ? await refOptions(f, l, f.name === "parent_id" ? dep : undefined) : undefined;
    return columns(f).map((x): FormField => {
      const v = row ? row[x.key] : x.key === "department" ? (dep ?? f.initial) : f.type === "select" && f.required ? (f.initial ?? options?.[0]?.value) : f.initial;
      const value = f.type === "bool" ? !!v : v === null || v === undefined ? "" : f.type === "money" ? (row ? moneyInput(Number(v)) : String(v)) : f.type === "promo" ? (row?.kind === "percent" ? String(v) : moneyInput(Number(v))) : f.type === "datetime" ? new Date(Date.parse(String(v)) + 3600_000).toISOString().slice(0, 16) : String(v);
      return { key: x.key, label: x.l ? `${a(f.label)} (${a(`l.${x.l}`)})` : a(f.label), type: f.type, required: x.required, value, options: options?.filter((o) => !(f.name === "parent_id" && o.value === id)), hint: f.hint && a(f.hint), lang: x.l, locked: !!row && f.fixed, onlyIf: name === "promotions" && f.name === "category_id" ? { field: "scope", is: "category" } : name === "promotions" && f.name === "product_id" ? { field: "scope", is: "product" } : undefined };
    });
  }))).flat();
  const label = row ? pick(row, "name", l) || pick(row, "title", l) || String(row.author ?? "") : "";
  return (
    <>
      <Head title={fresh ? `${a(`r.${name as ResourceName}`)}: ${a("add")}` : label || a(`r.${name as ResourceName}`)} />
      {r.hint && <p className="mb-5 max-w-2xl text-muted">{a(r.hint)}</p>}
      <RecordForm name={name} rowKey={fresh ? null : id} fields={fields} back={back} />
      {name === "print_services" && row && <ServiceShops service={id} shops={c.opts.map((x) => ({ id: x.value, label: x.label }))} on={(await readTable("shop_services")).filter((x) => x.service_id === id).map((x) => String(x.shop_id))} />}
    </>
  );
}
