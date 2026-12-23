import { pick } from "@/i18n";
import { PageHead } from "@/components/bits";
import { Filters, Grid, Pager, readQuery } from "@/components/product";
import { Empty } from "@/components/ui";
import { getStudent } from "@/lib/auth";
import { getCategories, getProducts, getShops } from "@/lib/data";
import { lang, meta, type Params } from "@/lib/page";

export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/shop", t("nav.shop"), t("home.categories")); }
export default async function ShopPage({ params, searchParams }: Params) {
  const { l, t } = await lang(params), { values, query, page } = readQuery(await searchParams, ["category", "shop"]);
  const [cats, shops, r, student] = await Promise.all([getCategories("general"), getShops(), getProducts({ ...query, department: "general" }), getStudent()]);
  return (
    <><PageHead title={t("nav.shop")} />
      <div className="wrap pb-16">
        <Filters l={l} action={`/${l}/shop`} values={values} filters={[{ name: "category", label: t("shop.category"), options: cats.map((c) => ({ value: c.slug, label: pick(c, "name", l) })) }, { name: "shop", label: t("shop.at"), options: shops.map((s) => ({ value: s.id, label: pick(s, "name", l) })) }]} />
        <p className="mb-5 text-muted" role="status">{t("shop.count", { n: r.count })}</p>
        {r.items.length ? <Grid items={r.items} l={l} student={!!student} /> : <Empty title={t(Object.keys(values).length ? "shop.none" : "home.empty")} sub={Object.keys(values).length ? t("shop.noneSub") : undefined} />}
        <Pager l={l} page={page} pages={r.pages} path={`/${l}/shop`} values={values} />
      </div></>
  );
}
