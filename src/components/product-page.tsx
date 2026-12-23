import Link from "next/link";
import { notFound } from "next/navigation";
import { getT, pick, type Locale } from "@/i18n";
import { getStudent, getUser } from "@/lib/auth";
import { getCategories, getProduct, getProducts, getShops } from "@/lib/data";
import { env } from "@/lib/env";
import { mediaUrl } from "@/lib/media";
import { userClient } from "@/lib/supabase/server";
import { AddToCart, FavoriteButton } from "./cart";
import { Section } from "./bits";
import { Grid, Price, ProductImage, tint } from "./product";
import { hash, productHref } from "./product-paths";
import { Button, ButtonLink, cx, Prose } from "./ui";

export async function ProductPage({ slug, dep, l }: { slug: string; dep: "academic" | "general"; l: Locale }) {
  const t = getT(l), p = await getProduct(slug, dep);
  if (!p) notFound();
  const [shops, cats, user, student] = await Promise.all([getShops(), getCategories(dep), getUser(), getStudent()]);
  const [related, fav] = await Promise.all([
    getProducts({ department: dep, category: p.category_slug ?? undefined, subject: dep === "academic" ? p.subject_id ?? undefined : undefined, limit: 5 }),
    user ? (await userClient()).from("favorites").select("product_id").eq("user_id", user.id).eq("product_id", p.id).maybeSingle() : null,
  ]);
  const cat = cats.find((c) => c.id === p.category_id), more = related.items.filter((x) => x.id !== p.id).slice(0, 4), academic = dep === "academic", name = pick(p, "name", l), any = shops.some((s) => (p.stock[s.id] ?? 0) > 0);
  const list = academic ? "/student/materials" : "/shop", photos = p.images.length ? p.images : [null];
  const ld = { "@context": "https://schema.org", "@type": "Product", name, sku: p.sku, description: pick(p, "desc", l) || undefined, image: p.images.map(mediaUrl), offers: { "@type": "Offer", priceCurrency: "TND", price: ((p.price_m - p.discount_m) / 1000).toFixed(3), availability: `https://schema.org/${any ? "InStock" : "OutOfStock"}`, url: `${env.siteUrl}${productHref(l, p)}` } };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="wrap grid gap-x-14 gap-y-8 py-8 md:grid-cols-2 md:py-12">
        <div className="flex flex-col gap-3">
          {photos.map((path, i) => <div key={path ?? i} className={cx("relative aspect-square overflow-hidden", academic ? cx("rounded-[2.25rem]", tint(hash(p.id))) : "bg-[#efe6d3]")}><ProductImage p={p} path={path} l={l} sizes="(max-width: 768px) 100vw, 600px" eager={i === 0} /></div>)}
        </div>
        <div className="flex flex-col items-start gap-5">
          <nav aria-label={t("shop.category")} className="flex flex-wrap gap-x-2 text-muted"><Link href={`/${l}${list}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{t(academic ? "nav.materials" : "nav.shop")}</Link>{cat && <><span className="self-center" aria-hidden>/</span><Link href={`/${l}${list}?category=${cat.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{pick(cat, "name", l)}</Link></>}</nav>
          <h1 className="text-[clamp(2.1rem,4vw,3.2rem)]">{name}</h1>
          <Price p={p} l={l} student={!!student} big />
          {pick(p, "desc", l) && <Prose text={pick(p, "desc", l)} />}
          {p.contents.length > 0 && <div className="w-full rounded-card bg-soft p-5"><h2 className="mb-2 text-xl">{t("shop.contents")}</h2><ul className="flex flex-col">{p.contents.map((c) => <li key={c.product.id}><Link href={productHref(l, c.product)} className="inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline">{c.qty > 1 ? `${c.qty} × ` : ""}{pick(c.product, "name", l)}</Link></li>)}</ul></div>}
          {!any ? <Button disabled>{t("shop.out")}</Button> : !p.reservable ? <p className="font-bold">{t("shop.shopOnly")}</p>
            : academic && !student ? <div className="flex flex-col items-start gap-3"><p>{t("shop.studentOnly")}</p><div className="flex flex-wrap gap-3"><ButtonLink href={`/${l}/login?next=${productHref(l, p).slice(3)}`}>{t("shop.login")}</ButtonLink><ButtonLink tone="soft" href={`/${l}/register`}>{t("auth.register")}</ButtonLink></div></div>
            : <AddToCart id={p.id} name={name} />}
          <FavoriteButton id={p.id} on={!!fav?.data} loggedIn={!!user} />
          <ul className="w-full border-t border-line">
            {shops.map((s) => { const n = p.stock[s.id] ?? 0; return <li key={s.id} className="flex flex-wrap justify-between gap-x-6 border-b border-line py-3"><span>{pick(s, "name", l)}</span><strong className={n > 0 ? "text-[#0b5a3c]" : "text-muted"}>{n === 0 ? t("shop.out") : n <= 3 ? t("shop.few", { n }) : t("shop.in")}</strong></li>; })}
          </ul>
          <p className="text-muted">{t("shop.sku")}: <span dir="ltr">{p.sku}</span></p>
        </div>
      </div>
      {more.length > 0 && <Section title={t("shop.related")}><Grid items={more} l={l} student={!!student} /></Section>}
    </>
  );
}
export async function productMeta(slug: string, dep: "academic" | "general", l: Locale) {
  const p = await getProduct(slug, dep);
  if (!p) return null;
  const { meta } = await import("@/lib/page"), m = meta(l, productHref(l, p).slice(3), pick(p, "name", l), pick(p, "desc", l).slice(0, 160) || null);
  return p.image ? { ...m, openGraph: { ...m.openGraph, images: [mediaUrl(p.image)!] } } : m;
}
