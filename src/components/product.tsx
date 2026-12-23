import Image from "next/image";
import Link from "next/link";
import { getT, pick, type Locale } from "@/i18n";
import type { CatalogQuery, Product } from "@/lib/data";
import { money, num } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { artFor, hash, productHref } from "./product-paths";
import { btn, cx } from "./ui";


const pastel = ["bg-pink", "bg-sky", "bg-mint", "bg-peach", "bg-lavender"];
export const tint = (i: number) => pastel[i % 5];

export function ProductImage({ p, path, l, sizes, eager }: { p: Product; path?: string | null; l: Locale; sizes: string; eager?: boolean }) {
  const src = mediaUrl(path ?? p.image);
  return src
    ? <Image src={src} alt={pick(p, "name", l)} fill sizes={sizes} preload={eager} className="object-cover" />
    // eslint-disable-next-line @next/next/no-img-element
    : <img src={`/art/${artFor(p)}.svg`} alt="" className={p.department === "academic" ? "absolute inset-0 size-full object-cover" : "absolute inset-0 size-full object-contain p-[8%]"} loading={eager ? "eager" : "lazy"} />;
}
export function Price({ p, l, student, big }: { p: Product; l: Locale; student: boolean; big?: boolean }) {
  const d = student ? p.student_discount_m : p.discount_m, cls = big ? "text-3xl font-bold" : "font-bold";
  return d > 0
    ? <span className="flex flex-wrap items-baseline gap-x-2"><ins className={cx(cls, "text-[#a12a22] no-underline")}>{money(p.price_m - d, l)}</ins><del className="text-muted">{money(p.price_m, l)}</del></span>
    : <span className={cls}>{money(p.price_m, l)}</span>;
}
export const totalStock = (p: Product) => Object.values(p.stock).reduce((a, n) => a + n, 0);

export function ProductCard({ p, l, student }: { p: Product; l: Locale; student: boolean }) {
  const t = getT(l), academic = p.department === "academic", out = totalStock(p) === 0;
  return (
    <Link href={productHref(l, p)} className={cx("group flex flex-col gap-3", academic && "rounded-[1.75rem] bg-white p-3 pb-5 shadow-[var(--shadow)] transition hover:-translate-y-1")}>
      <span className={cx("relative block aspect-square overflow-hidden", academic ? cx("rounded-[1.25rem]", tint(hash(p.id))) : ["bg-[#efe6d3]", "bg-[#cfe5e1]", "bg-[#e3e7ef]"][hash(p.id) % 3])}>
        <ProductImage p={p} l={l} sizes="(max-width: 640px) 50vw, 300px" />
        {out && <span className="absolute start-3 top-3 rounded-btn bg-white px-3 py-1 text-[0.92rem] font-bold text-strong">{t("shop.out")}</span>}
      </span>
      <span className={cx("flex flex-1 flex-col gap-1", academic && "px-2")}>
        <span className={cx("text-[1.08rem] leading-snug font-bold text-strong underline-offset-4 group-hover:underline", academic && "font-display")}>{pick(p, "name", l)}</span>
        <span className="mt-auto"><Price p={p} l={l} student={student} /></span>
      </span>
    </Link>
  );
}
export const Grid = ({ items, l, student }: { items: Product[]; l: Locale; student: boolean }) => (
  <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-7 md:grid-cols-3 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} l={l} student={student} />)}</div>
);

type Opt = { value: string; label: string };
export type Filter = { name: string; label: string; options: Opt[] };
/** A plain GET form: works without JavaScript and every filtered list has its own address. */
export function Filters({ l, filters, values, action }: { l: Locale; filters: Filter[]; values: Record<string, string | undefined>; action: string }) {
  const t = getT(l), any = Object.entries(values).some(([k, v]) => v && k !== "page");
  return (
    <form action={action} className="mb-8 flex flex-wrap items-end gap-3" key={JSON.stringify(values)}>
      <label className="min-w-[15rem] flex-[2] font-semibold">{t("shop.search")}<input type="search" name="q" defaultValue={values.q} maxLength={80} className="field mt-1.5" /></label>
      {filters.filter((f) => f.options.length > 0).map((f) => (
        <label key={f.name} className="min-w-[9.5rem] flex-1 font-semibold">{f.label}
          <select name={f.name} defaultValue={values[f.name] ?? ""} className="field mt-1.5"><option value="">{t("shop.all")}</option>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </label>
      ))}
      <label className="min-w-[9.5rem] flex-1 font-semibold">{t("shop.sort")}
        <select name="sort" defaultValue={values.sort ?? ""} className="field mt-1.5"><option value="">{t("shop.sortNew")}</option><option value="pop">{t("shop.sortPop")}</option><option value="asc">{t("shop.sortAsc")}</option><option value="desc">{t("shop.sortDesc")}</option></select>
      </label>
      <button className={btn()}>{t("shop.apply")}</button>
      {any && <Link href={action} className="inline-flex min-h-12 items-center px-2 font-semibold underline underline-offset-4">{t("shop.reset")}</Link>}
    </form>
  );
}
export function Pager({ l, page, pages, path, values }: { l: Locale; page: number; pages: number; path: string; values: Record<string, string | undefined> }) {
  if (pages < 2) return null;
  const t = getT(l), to = (n: number) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries(values)) if (v && k !== "page") q.set(k, v); if (n > 1) q.set("page", String(n)); return `${path}?${q}`; };
  return (
    <nav aria-label={t("shop.page", { n: page, m: pages })} className="mt-12 flex flex-wrap items-center justify-center gap-4">
      {page > 1 && <Link href={to(page - 1)} rel="prev" className={btn("outline", true)}>{t("shop.prev")}</Link>}
      <span>{t("shop.page", { n: num(page, l), m: num(pages, l) })}</span>
      {page < pages && <Link href={to(page + 1)} rel="next" className={btn("outline", true)}>{t("shop.next")}</Link>}
    </nav>
  );
}
export function readQuery(sp: Record<string, string | string[] | undefined>, keys: string[]) {
  const v: Record<string, string | undefined> = {};
  for (const k of [...keys, "q", "sort", "page"]) { const x = sp[k]; const s = (Array.isArray(x) ? x[0] : x)?.trim().slice(0, 80); if (s) v[k] = s; }
  const page = Math.min(500, Math.max(1, Number.parseInt(v.page ?? "1", 10) || 1));
  return { values: v, query: { ...v, page } as CatalogQuery, page };
}
