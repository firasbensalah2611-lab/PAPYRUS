import Link from "next/link";
import type { ReactNode } from "react";
import { getT, pick, type Locale } from "@/i18n";
import type { Shop } from "@/lib/data";
import { btn, cx } from "./ui";

export const Section = ({ title, more, children, className, id }: { title: string; more?: { href: string; label: string }; children: ReactNode; className?: string; id?: string }) => (
  <section id={id} className={cx("wrap py-12 sm:py-18", className)}>
    <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2"><h2 className="text-[clamp(1.9rem,3.5vw,2.8rem)]">{title}</h2>{more && <Link href={more.href} className="inline-flex min-h-11 items-center text-lg font-bold text-accent underline-offset-4 hover:underline">{more.label}</Link>}</div>
    {children}
  </section>
);
export const PageHead = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => (
  <div className="wrap pt-10 pb-8 sm:pt-14"><h1 className="text-[clamp(2.2rem,4.6vw,3.6rem)]">{title}</h1>{sub && <p className="mt-3 max-w-2xl text-lg text-muted">{sub}</p>}{children}</div>
);
/** The dashboard's phone field may hold several numbers, split by "/", "," or a new line. Each one gets its own call link. */
export const phoneList = (v: string | null | undefined) => (v ?? "").split(/[/,;\n]/).map((x) => x.trim()).filter(Boolean);
export const Phones = ({ v, className = "underline underline-offset-4" }: { v: string | null | undefined; className?: string }) => (
  <span className="inline-flex flex-wrap gap-x-4">{phoneList(v).map((x) => <a key={x} href={`tel:${x.replace(/[^+\d]/g, "")}`} dir="ltr" className={className}>{x}</a>)}</span>
);
export function ShopCard({ s, l, services }: { s: Shop; l: Locale; services?: string[] }) {
  const t = getT(l), soon = t("shopinfo.soon"), map = s.maps_url || (s.lat !== null && s.lng !== null ? `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}` : null);
  const row = (k: string, v: ReactNode) => <div><dt className="font-bold text-strong">{k}</dt><dd className="whitespace-pre-line">{v}</dd></div>;
  return (
    <article className="flex flex-col gap-5 rounded-card border border-line bg-surface p-6 sm:p-8">
      <h3 className="text-[1.75rem]">{pick(s, "name", l)}</h3>
      <dl className="grid gap-4 sm:grid-cols-2">
        {row(t("shopinfo.address"), pick(s, "address", l) || soon)}{row(t("shopinfo.hours"), pick(s, "hours", l) || soon)}
        {row(t("field.phone"), s.phone ? <Phones v={s.phone} /> : soon)}
        {pick(s, "pickup", l) && row(t("order.pickup"), pick(s, "pickup", l))}
        {services && services.length > 0 && <div className="sm:col-span-2"><dt className="font-bold text-strong">{t("shopinfo.services")}</dt><dd>{services.join(l === "ar" ? "، " : ", ")}</dd></div>}
      </dl>
      {map && <a href={map} target="_blank" rel="noreferrer" className={cx(btn("outline", true), "self-start")}>{t("shopinfo.directions")}</a>}
    </article>
  );
}
export function Quotes({ items, title }: { items: { id: string; author: string; body: string }[]; title: string }) {
  if (!items.length) return null;
  return <Section title={title}><div className="grid gap-6 md:grid-cols-3">{items.map((x) => <figure key={x.id} className="rounded-card bg-soft p-6"><blockquote className="text-lg whitespace-pre-line">{x.body}</blockquote><figcaption className="mt-4 font-bold text-strong">{x.author}</figcaption></figure>)}</div></Section>;
}
