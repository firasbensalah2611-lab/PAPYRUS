"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "../ui";

export function SideNav({ groups, label }: { groups: { label: string; items: { href: string; label: string }[] }[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="flex flex-col gap-4">{groups.map((g) => <div key={g.label}><p className="mb-1 px-3 text-[0.88rem] font-semibold text-[#93a3bd]">{g.label}</p>
      {g.items.map((i) => { const on = path === i.href || (!i.href.endsWith("/admin") && path.startsWith(`${i.href}/`)); return <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} className={cx("flex min-h-10 items-center rounded-field px-3 text-[0.98rem]", on ? "bg-teal font-bold text-white" : "hover:bg-white/10")}>{i.label}</Link>; })}</div>)}</nav>
  );
}
