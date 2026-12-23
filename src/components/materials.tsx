import { getT, pick, type Locale } from "@/i18n";
import { getStudent } from "@/lib/auth";
import { getCategories, getProducts, getShops, getSubjects, getUniversities, getYears } from "@/lib/data";
import { PageHead } from "./bits";
import { Filters, Grid, Pager, readQuery } from "./product";
import { Art, ButtonLink, Empty } from "./ui";
/** The academic catalogue, whole or narrowed to one kind of material. */
export async function Materials({ l, sp, path, title, sub, category, packages, art }: { l: Locale; sp: Record<string, string | string[] | undefined>; path: string; title: string; sub?: string; category?: string; packages?: boolean; art?: string }) {
  const t = getT(l), { values, query, page } = readQuery(sp, ["university", "year", "subject", ...(category ? [] : ["category"]), "shop"]), action = `/${l}${path}`;
  const [cats, unis, years, subjects, shops, me, r] = await Promise.all([getCategories("academic"), getUniversities(), getYears(), getSubjects(), getShops(), getStudent(), getProducts({ ...query, department: "academic", category: category ?? query.category, packages })]);
  const o = <R extends { id: string }>(rows: R[], label = (x: R) => pick(x, "name", l)) => rows.map((x) => ({ value: x.id, label: label(x) }));
  return (
    <><div className="wrap flex items-end justify-between gap-6"><PageHead title={title} sub={sub} />{art && <Art name={art} className="w-40 max-md:hidden" />}</div>
      <div className="wrap pb-20">
        <Filters l={l} action={action} values={values} filters={[
          ...(unis.length > 1 ? [{ name: "university", label: t("shop.university"), options: o(unis) }] : []), { name: "year", label: t("shop.year"), options: o(years, (y) => (unis.length > 1 ? `${pick(y, "name", l)}, ${pick(y.universities, "name", l)}` : pick(y, "name", l))) },
          { name: "subject", label: t("shop.subject"), options: o(subjects.filter((s) => !values.year || s.year_id === values.year)) }, ...(category || packages ? [] : [{ name: "category", label: t("shop.type"), options: cats.map((c) => ({ value: c.slug, label: pick(c, "name", l) })) }]), { name: "shop", label: t("shop.at"), options: o(shops) },
        ]} />
        <p className="mb-5 text-muted" role="status">{t("shop.count", { n: r.count })}</p>
        {r.items.length ? <Grid items={r.items} l={l} student={!!me} /> : Object.keys(values).length ? <Empty student title={t("shop.none")} sub={t("shop.noneSub")}><ButtonLink href={action} tone="soft">{t("shop.reset")}</ButtonLink></Empty> : <Empty student title={t("student.empty")} sub={t("student.emptySub")} />}
        <Pager l={l} page={page} pages={r.pages} path={action} values={values} />
      </div></>
  );
}
