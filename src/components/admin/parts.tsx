import type { ReactNode } from "react";
import Link from "next/link";
import { getA } from "@/i18n/admin";
import type { Locale } from "@/i18n";
import { SIZE } from "@/lib/admin/panel";
import { addDays, today } from "@/lib/format";
import { btn, cx } from "../ui";

export const Head = ({ title, children }: { title: string; children?: ReactNode }) => <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="min-w-0 text-[1.75rem] [overflow-wrap:anywhere] sm:text-[2rem]">{title}</h1><div className="no-print flex flex-wrap items-center gap-2">{children}</div></div>;
export const Panel = ({ title, children, className, more }: { title?: string; children: ReactNode; className?: string; more?: ReactNode }) => <section className={cx("rounded-card border border-line bg-surface p-5", className)}>{(title || more) && <div className="mb-4 flex flex-wrap items-center justify-between gap-3">{title && <h2 className="text-xl">{title}</h2>}{more}</div>}{children}</section>;
export const Stat = ({ label, value, hint, href, warn }: { label: string; value: ReactNode; hint?: string; href?: string; warn?: boolean }) => {
  const body = <><span className="text-[0.95rem] text-muted">{label}</span><strong className={cx("text-[1.6rem] leading-tight", warn ? "text-danger" : "text-strong")}>{value}</strong>{hint && <span className="text-[0.9rem] text-muted">{hint}</span>}</>, c = "flex min-w-0 flex-col gap-0.5 [overflow-wrap:anywhere] rounded-card border border-line bg-surface p-4";
  return href ? <Link href={href} className={cx(c, "hover:border-accent")}>{body}</Link> : <div className={c}>{body}</div>;
};
/** A table on wide screens; each row becomes a labelled card on phones. */
export function Table({ heads, rows, none, end = [] }: { heads: string[]; rows: { key: string; cells: ReactNode[]; muted?: boolean }[]; none: string; end?: number[] }) {
  if (!rows.length) return <p className="py-8 text-center text-muted">{none}</p>;
  return (
    <div className="overflow-x-auto max-md:overflow-visible">
      <table className="w-full border-collapse text-start text-[0.97rem] max-md:block">
        <thead className="max-md:hidden"><tr>{heads.map((h, i) => <th key={i} scope="col" className={cx("border-b border-line px-3 py-2.5 text-start font-semibold whitespace-nowrap text-muted", end.includes(i) && "text-end")}>{h}</th>)}</tr></thead>
        <tbody className="max-md:block">{rows.map((r) => <tr key={r.key} className={cx("border-b border-line last:border-0 max-md:block max-md:py-3", r.muted && "opacity-60")}>{r.cells.map((c, i) => c === null || c === "" ? <td key={i} className="max-md:hidden" /> : <td key={i} className={cx("px-3 py-2.5 align-middle max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:px-0 max-md:py-1 max-md:text-end", end.includes(i) && "md:text-end md:whitespace-nowrap")}>{heads[i] && <span aria-hidden className="shrink-0 text-start text-[0.92rem] text-muted md:hidden">{heads[i]}</span>}<div className="min-w-0 [overflow-wrap:anywhere] md:[overflow-wrap:normal]">{c}</div></td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
export const Tabs = ({ items }: { items: { href: string; label: string; on: boolean }[] }) => <nav className="no-print mb-6 flex flex-wrap gap-1 border-b border-line">{items.map((i) => <Link key={i.href} href={i.href} aria-current={i.on ? "page" : undefined} className={cx("-mb-px inline-flex min-h-11 items-center border-b-[3px] px-3.5 font-semibold", i.on ? "border-accent text-strong" : "border-transparent text-muted hover:text-strong")}>{i.label}</Link>)}</nav>;
export function Pages({ l, page, count, url }: { l: Locale; page: number; count: number; url: (c: Record<string, string | undefined>) => string }) {
  const a = getA(l), last = Math.max(1, Math.ceil(count / SIZE));
  if (last < 2) return null;
  return <nav className="no-print mt-5 flex items-center justify-center gap-4">{page > 1 && <Link href={url({ page: String(page - 1) })} className={btn("soft", true)}>{a("prev")}</Link>}<span>{page} / {last}</span>{page < last && <Link href={url({ page: String(page + 1) })} className={btn("soft", true)}>{a("next")}</Link>}</nav>;
}
export type Filter = { name: string; label: string; options: { value: string; label: string }[] };
/** A plain GET form: every filtered view has its own address and works without JavaScript. */
export function Filters({ l, sp, search, selects = [], dates, keep = [], shops }: { l: Locale; sp: Record<string, string | undefined>; search?: string; selects?: Filter[]; dates?: boolean; keep?: string[]; shops?: { value: string; label: string }[] }) {
  const a = getA(l), all = shops && shops.length > 1 ? [{ name: "shop", label: a("shop"), options: shops }, ...selects] : selects, now = today();
  const active = all.some((x) => sp[x.name]) || !!(dates && (sp.from || sp.to)), fold = all.length + (dates ? 2 : 0) > 3;
  return (
    <form method="get" className="no-print mb-5 flex flex-wrap items-end gap-3">
      {keep.map((k) => sp[k] && <input key={k} type="hidden" name={k} value={sp[k]} />)}
      {search && <label className="min-w-52 flex-1 text-[0.95rem] font-semibold">{a("search")}<input name="q" type="search" defaultValue={sp.q} placeholder={search} className="field mt-1" /></label>}
      {fold && <label className="inline-flex min-h-11 items-center gap-2.5 font-semibold sm:hidden"><input type="checkbox" defaultChecked={active} className="size-5 accent-accent" />{a("filters")}</label>}
      <div className={cx("contents", fold && "max-sm:in-[form:not(:has(input[type=checkbox]:checked))]:hidden")}>
      {all.map((s) => <label key={s.name} className="min-w-36 text-[0.95rem] font-semibold max-sm:flex-1">{s.label}<select name={s.name} defaultValue={sp[s.name] ?? ""} className="field mt-1"><option value="">{a("all")}</option>{s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>)}
      {dates && <><label className="text-[0.95rem] font-semibold max-sm:flex-1">{a("from")}<input type="date" name="from" defaultValue={sp.from} max={now} className="field mt-1" /></label><label className="text-[0.95rem] font-semibold max-sm:flex-1">{a("to")}<input type="date" name="to" defaultValue={sp.to} max={now} className="field mt-1" /></label></>}
      </div>
      <button className={btn("outline", true)}>{a("filter")}</button>
    </form>
  );
}
export function Presets({ l, from, to, url }: { l: Locale; from: string; to: string; url: (c: Record<string, string | undefined>) => string }) {
  const a = getA(l), n = today();
  return <div className="flex flex-wrap gap-1">{([["today", 0], ["week", 6], ["month", 29]] as const).map(([k, d]) => { const f = addDays(n, -d), on = from === f && to === n; return <Link key={k} href={url({ from: f, to: n })} aria-current={on ? "true" : undefined} className={cx("inline-flex min-h-11 items-center rounded-btn px-4 font-semibold", on ? "bg-strong text-white" : "bg-surface hover:bg-tint")}>{a(k)}</Link>; })}</div>;
}
/** One series, so one colour; the day and amount are written out for screen readers and on hover. */
export function DayBars({ data, fmt, label }: { data: { day: string; v: number }[]; fmt: (n: number) => string; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.v)), every = Math.ceil(data.length / 8);
  return (
    <figure><figcaption className="sr-only">{label}</figcaption>
      <div className="mb-1 text-[0.9rem] text-muted">{fmt(max)}</div>
      <ol className="flex h-44 items-end gap-[2px] border-y border-line" dir="ltr">{data.map((d) => <li key={d.day} title={`${d.day}: ${fmt(d.v)}`} className="group flex h-full min-w-0 flex-1 items-end"><span className="block w-full rounded-t-[3px] bg-accent group-hover:bg-strong" style={{ height: d.v > 0 ? `max(3px, ${(d.v / max) * 100}%)` : 0 }} /><span className="sr-only">{d.day}: {fmt(d.v)}</span></li>)}</ol>
      <div aria-hidden className="mt-1 flex text-[0.85rem] text-muted" dir="ltr">{data.map((d, i) => <span key={d.day} className="min-w-0 flex-1 overflow-visible whitespace-nowrap">{i % every === 0 ? `${d.day.slice(8)}/${d.day.slice(5, 7)}` : ""}</span>)}</div>
    </figure>
  );
}
export const Export = ({ l, kind, url, label }: { l: Locale; kind: string; label?: string; url: (c: Record<string, string | undefined>, path: string) => string }) => <a href={url({ l }, `/api/export/${kind}`)} className={btn("outline", true)}>{getA(l)("export")}{label && `: ${label}`}</a>;
