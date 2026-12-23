import Link from "next/link";
import type { ReactNode } from "react";
import { pick, type Locale } from "@/i18n";
import { getA, type AdminKey } from "@/i18n/admin";
import { columns, resource, rowKey, type FieldDef, type ResourceName } from "@/lib/admin/resources";
import { dateTime, money } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";
import { btn } from "../ui";
import { DeleteRecord } from "./client";
import { Panel, Table } from "./parts";

type Row = Record<string, unknown>;
export type Opt = { value: string; label: string };
/** Reads any table named in lib/admin/resources.ts as the signed-in person. */
export async function readTable(table: string, order?: string): Promise<Row[]> {
  const sb = (await userClient()) as unknown as { from(t: string): { select(c: string): { limit(n: number): PromiseLike<{ data: Row[] | null }> & { order(c: string, o?: { ascending: boolean }): PromiseLike<{ data: Row[] | null }> } } } };
  const q = sb.from(table).select("*").limit(1000);
  return (await (order ? q.order(order, { ascending: order !== "created_at" }) : q)).data ?? [];
}
export async function refOptions(f: FieldDef, l: Locale, department?: string): Promise<Opt[]> {
  if (f.options) return f.options.map((o) => ({ value: o.value, label: o.label ? getA(l)(o.label) : (o.text ?? o.value) }));
  if (f.group) return (await readTable("print_options", "sort")).filter((r) => r.grp === f.group).map((r) => ({ value: String(r.code), label: pick(r, "name", l) }));
  if (!f.ref) return [];
  const rows = await readTable(f.ref, f.ref === "academic_years" ? "number" : f.ref === "products" ? "name_fr" : "sort");
  return rows.filter((r) => !department || r.department === department).map((r) => ({ value: String(r.id), label: pick(r, "name", l) }));
}
/** The list for one kind of simple record, with its add, edit and delete buttons. */
export async function Records({ name, l, filter, query = "" }: { name: ResourceName; l: Locale; filter?: (r: Row) => boolean; query?: string }) {
  const a = getA(l), r = resource(name)!, all = await readTable(r.table, r.order), rows = filter ? all.filter(filter) : all, cols = r.fields.filter((f) => f.list), here = `/${l}/admin/manage/${name}`;
  const opts = new Map(await Promise.all(cols.filter((f) => f.type === "select").map(async (f) => [f.name, new Map((await refOptions(f, l)).map((o) => [o.value, o.label]))] as const)));
  const show = (f: FieldDef, row: Row): ReactNode => {
    if (f.i18n) return pick(row, f.name, l).slice(0, 90);
    const v = row[f.name];
    if (f.type === "bool") return a(v ? "yes" : "no");
    if (v === null || v === undefined || v === "") return "–";
    if (f.type === "money") return money(Number(v), l);
    if (f.type === "promo") return row.kind === "percent" ? `${v} %` : money(Number(v), l);
    if (f.type === "datetime") return dateTime(String(v), l);
    if (f.type === "select") return opts.get(f.name)?.get(String(v)) ?? String(v);
    return String(v).slice(0, 90);
  };
  const keyCells = (row: Row) => (r.keys && name === "notification_templates" ? [`${a(`ev.${row.event}` as AdminKey)} · ${row.channel === "email" ? a("c.email") : "WhatsApp"} · ${String(row.locale).toUpperCase()}`] : []);
  return (
    <Panel title={a(`r.${name}`)} more={r.canAdd !== false && <Link href={`${here}/new${query}`} className={btn("solid", true)}>{a("add")}</Link>}>
      {r.hint && <p className="mb-3 max-w-2xl text-muted">{a(r.hint)}</p>}
      <Table none={a("none")} heads={[...(name === "notification_templates" ? [a("n.event")] : []), ...cols.map((f) => a(f.label)), ""]} rows={rows.map((row) => ({ key: rowKey(r, row), muted: row.active === false || row.enabled === false, cells: [...keyCells(row), ...cols.map((f) => show(f, row)),
        <span key="x" className="flex flex-wrap justify-end gap-1"><Link href={`${here}/${encodeURIComponent(rowKey(r, row))}`} className={btn("soft", true)}>{a("edit")}</Link>{r.canDelete !== false && <DeleteRecord name={name} id={String(row.id)} />}</span>] }))} />
    </Panel>
  );
}
export { columns };
