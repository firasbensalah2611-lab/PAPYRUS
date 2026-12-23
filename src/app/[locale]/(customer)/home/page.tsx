import Link from "next/link";
import { pick } from "@/i18n";
import { Quotes, Section, ShopCard } from "@/components/bits";
import { ServiceIcon } from "@/components/icons";
import { Grid } from "@/components/product";
import { Art, btn, ButtonLink, cx } from "@/components/ui";
import { getStudent } from "@/lib/auth";
import { getCategories, getProducts, getServices, getSettings, getShops, getTestimonials } from "@/lib/data";
import { lang, meta, type Params } from "@/lib/page";

export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return { ...meta(l, "/home", t("home.title"), t("home.sub")) }; }
export default async function Home({ params }: Params) {
  const { l, t } = await lang(params);
  const [settings, shops, services, cats, featured, quotes, student] = await Promise.all([getSettings(), getShops(), getServices(), getCategories("general"), getProducts({ department: "general", featured: true, limit: 8 }), getTestimonials("customer"), getStudent()]);
  const hero = settings.hero_customer, top = services.filter((s) => s.featured).slice(0, 6);
  const products = featured.items.length ? featured.items : (await getProducts({ department: "general", limit: 8 })).items;
  return (
    <>
      <section className="overflow-hidden bg-navy text-white">
        <div className="wrap grid items-end gap-x-10 md:grid-cols-[1fr_1.1fr]">
          <div className="rise self-center py-12 md:py-20">
            <h1 className="text-[clamp(2.5rem,5vw,4.25rem)] !text-white">{pick(hero, "title", l) || t("home.title")}</h1>
            <p className="mt-6 mb-9 max-w-lg text-[1.18rem] text-[#d5ddea]">{pick(hero, "sub", l) || t("home.sub")}</p>
            <div className="flex flex-wrap gap-3.5"><Link href={`/${l}/upload`} className={cx(btn(), "!bg-white !text-navy")}>{t("home.upload")}</Link><Link href={`/${l}/shop`} className={cx(btn(), "border-[1.5px] border-white !bg-transparent")}>{t("home.explore")}</Link></div>
          </div>
          <Art name="counter" eager className="block w-full self-end" />
        </div>
      </section>
      <Section title={t("nav.printing")} more={{ href: `/${l}/printing`, label: t("home.allServices") }}>
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {top.map((s) => (
            <Link key={s.id} href={`/${l}/printing/${s.slug}`} className="group flex gap-5 border-t-2 border-navy py-7"><ServiceIcon name={s.icon} />
              <span className="flex flex-1 flex-col gap-1.5"><span className="font-display text-[1.55rem] leading-tight text-strong underline-offset-4 group-hover:underline">{pick(s, "name", l)}</span><span className="text-muted">{pick(s, "desc", l)}</span></span></Link>
          ))}
        </div>
      </Section>
      <section className="bg-soft">
        <div className="wrap grid items-center gap-x-14 gap-y-8 py-14 sm:py-20 md:grid-cols-2">
          <div className="max-w-xl"><h2 className="text-[clamp(1.9rem,3.6vw,2.9rem)]">{t("home.uploadTitle")}</h2><p className="mt-4 text-lg text-muted">{t("home.uploadSub")}</p></div>
          <Link href={`/${l}/upload`} className="flex w-full flex-col items-center gap-4 border-2 border-dashed border-teal bg-white p-10 text-center transition hover:bg-tint"><span className={btn()}>{t("upload.choose")}</span><span className="text-muted">{t("upload.limit", { mb: settings.upload_max_mb, n: settings.upload_max_files })}</span></Link>
        </div>
      </section>
      <Section title={t("home.featured")} more={{ href: `/${l}/shop`, label: t("home.allProducts") }}>
        {products.length ? <Grid items={products} l={l} student={!!student} /> : <p className="text-lg text-muted">{t("home.empty")}</p>}
        <h3 className="mt-14 mb-4 text-2xl">{t("home.categories")}</h3>
        <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">{cats.filter((c) => !c.parent_id).map((c) => <li key={c.id}><Link href={`/${l}/shop?category=${c.slug}`} className="flex min-h-12 items-center border-b border-line font-semibold underline-offset-4 hover:underline">{pick(c, "name", l)}</Link></li>)}</ul>
      </Section>
      <section className="bg-navy text-white"><div className="wrap py-14 sm:py-18"><h2 className="mb-9 text-[clamp(1.9rem,3.6vw,2.9rem)] !text-white">{t("home.how")}</h2>
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{([["home.how1", "home.how1b"], ["home.how2", "home.how2b"], ["home.how3", "home.how3b"], ["home.how4", "home.how4b"]] as const).map(([a, b]) => <li key={a} className="border-t border-[#6f87a8] pt-4"><strong className="font-display text-2xl font-medium">{t(a)}</strong><p className="mt-2 text-[#d5ddea]">{t(b)}</p></li>)}</ol></div></section>
      <section className="bg-soft"><Section title={t("home.shops")} more={{ href: `/${l}/locations`, label: t("nav.locations") }}><div className="grid gap-6 md:grid-cols-2">{shops.map((s) => <ShopCard key={s.id} s={s} l={l} />)}</div></Section></section>
      <Quotes items={quotes} title={t("home.testimonials")} />
      <section className="wrap flex flex-wrap items-center justify-between gap-6 py-14"><div><h2 className="text-[clamp(1.9rem,3.6vw,2.9rem)]">{t("contact.title")}</h2><p className="mt-3 max-w-xl text-lg text-muted">{t("contact.sub")}</p></div><ButtonLink href={`/${l}/contact`} tone="outline">{t("nav.contact")}</ButtonLink></section>
    </>
  );
}
