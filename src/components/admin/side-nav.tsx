"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "../ui";

export type NavGroups = { label: string; groups: { label: string; items: { href: string; label: string }[] }[] };
/** The few daily pages, then everything else folded away. It opens by itself on a folded page. */
export function SideNav({ items, more, label }: { items: { href: string; label: string }[]; more: NavGroups; label: string }) {
  const path = usePathname(), order = /\/admin\/orders\/./.test(path); // one order belongs to the first page
  const active = (href: string) => (order ? href.endsWith("/admin") : path === href || (!href.endsWith("/admin") && path.startsWith(`${href}/`)));
  const link = (i: { href: string; label: string }, big?: boolean) => <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined} className={cx("flex items-center rounded-field px-3", big ? "min-h-13 text-[1.1rem] font-semibold" : "min-h-10 text-[0.98rem]", active(i.href) ? "bg-teal font-bold text-white" : "hover:bg-white/10")}>{i.label}</Link>;
  return (
    <nav aria-label={label} className="flex flex-col gap-1">{items.map((i) => link(i, true))}
      {more.groups.length > 0 && <details open={more.groups.some((g) => g.items.some((i) => active(i.href)))} className="mt-3 border-t border-white/15 pt-3"><summary className="min-h-11 cursor-pointer rounded-field px-3 py-2 font-semibold hover:bg-white/10">{more.label}</summary>
        <div className="mt-2 flex flex-col gap-4">{more.groups.map((g) => <div key={g.label}><p className="mb-1 px-3 text-[0.88rem] font-semibold text-[#93a3bd]">{g.label}</p>{g.items.map((i) => link(i))}</div>)}</div></details>}</nav>
  );
}
