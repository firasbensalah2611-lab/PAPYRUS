"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Menu, X } from "lucide-react";
import { localeNames, type Locale } from "@/i18n";
import { useLocale, useT } from "@/i18n/client";
import { cx } from "./ui";

export type NavItem = { href: string; label: string };
const short: Record<Locale, string> = { fr: "FR", ar: "ع", en: "EN" };

/** Remembers which experience was chosen, in one first-party cookie holding nothing but that word. */
export function remember(exp: "customer" | "student") {
  document.cookie = `px=${exp};path=/;max-age=15552000;samesite=lax`;
}
export function RememberExp({ exp }: { exp: "customer" | "student" }) {
  useEffect(() => remember(exp), [exp]);
  return null;
}
export function LangSwitch({ langs, className }: { langs: string[]; className?: string }) {
  const l = useLocale(), t = useT(), path = usePathname(), q = useSearchParams().toString();
  return (
    <nav aria-label={t("nav.language")} className={cx("flex font-semibold", className)}>
      {(Object.keys(short) as Locale[]).filter((x) => langs.includes(x)).map((x) => (
        // A full page load, so the text direction and fonts change together.
        <a key={x} href={`/${x}${path.slice(3)}${q ? `?${q}` : ""}`} lang={x} hrefLang={x} aria-label={localeNames[x]} aria-current={x === l ? "true" : undefined}
          className={cx("grid min-h-11 min-w-10 place-items-center text-[0.95rem]", x === l ? "underline decoration-2 underline-offset-[6px]" : "opacity-75 hover:opacity-100")}>{short[x]}</a>
      ))}
    </nav>
  );
}
const isActive = (path: string, href: string, home: boolean) => (home || href.endsWith("/account") ? path === href : path === href || path.startsWith(`${href}/`));

export function NavLinks({ items, pill }: { items: NavItem[]; pill?: boolean }) {
  const path = usePathname();
  return items.map((i, k) => {
    const on = isActive(path, i.href, k === 0);
    return (
      <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}
        className={cx("inline-flex min-h-11 items-center whitespace-nowrap", pill ? cx("rounded-full px-3 text-[0.94rem] font-bold", on ? "bg-plum text-white" : "hover:bg-lavender") : cx("text-[0.98rem] font-medium underline-offset-8 hover:underline", on && "underline decoration-accent decoration-2"))}>{i.label}</Link>
    );
  });
}
export function MobileMenu({ items, more, extra, langs, className }: { items: NavItem[]; more?: { label: string; groups: { label: string; items: NavItem[] }[] }; extra: NavItem[]; langs: string[]; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null), t = useT(), path = usePathname();
  useEffect(() => { ref.current?.close(); }, [path]);
  return (
    <div className={className}>
      <button type="button" aria-label={t("nav.menu")} onClick={() => ref.current?.showModal()} className="grid size-11 place-items-center rounded-field hover:bg-tint"><Menu aria-hidden size={26} /></button>
      <dialog ref={ref} aria-label={t("nav.menu")} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
        className="m-0 ms-auto h-dvh max-h-none w-[min(23rem,90vw)] max-w-none overflow-y-auto bg-bg text-ink backdrop:bg-black/45">
        <div className="flex min-h-full flex-col gap-1 p-5">
          <div className="mb-2 flex items-center justify-between">
            <LangSwitch langs={langs} />
            <button type="button" aria-label={t("nav.close")} onClick={() => ref.current?.close()} className="grid size-11 place-items-center rounded-field hover:bg-tint"><X aria-hidden size={26} /></button>
          </div>
          {items.map((i, k) => <Link key={i.href} href={i.href} onClick={() => ref.current?.close()} aria-current={isActive(path, i.href, k === 0) ? "page" : undefined} className="flex min-h-12 items-center rounded-field px-3 font-display text-xl text-strong aria-[current=page]:bg-tint">{i.label}</Link>)}
          {!!more?.groups.length && <details className="mt-3 border-t border-line pt-2"><summary className="min-h-12 cursor-pointer px-3 py-2.5 text-lg font-semibold">{more.label}</summary>{more.groups.map((g) => <div key={g.label} className="mt-2"><p className="px-3 text-[0.92rem] text-muted">{g.label}</p>{g.items.map((i) => <Link key={i.href} href={i.href} onClick={() => ref.current?.close()} aria-current={isActive(path, i.href, false) ? "page" : undefined} className="flex min-h-11 items-center rounded-field px-3 text-strong aria-[current=page]:bg-tint">{i.label}</Link>)}</div>)}</details>}
          <div className="mt-4 flex flex-col border-t border-line pt-4">
            {extra.map((i) => <Link key={i.href} href={i.href} onClick={() => ref.current?.close()} className="flex min-h-11 items-center px-3">{i.label}</Link>)}
          </div>
        </div>
      </dialog>
    </div>
  );
}
