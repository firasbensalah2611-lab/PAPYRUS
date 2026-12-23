import { pick } from "@/i18n";
import { ClaimButton } from "@/components/forms";
import { OrderList } from "@/components/order-list";
import { Grid } from "@/components/product";
import { Art, ButtonLink, Card } from "@/components/ui";
import { getStudent } from "@/lib/auth";
import { getAnnouncements, getProducts } from "@/lib/data";
import { lang, type Params } from "@/lib/page";
export default async function Account({ params }: Params) {
  const { l, t } = await lang(params), s = (await getStudent())!;
  const [news, mine] = await Promise.all([getAnnouncements(s.year_id), getProducts({ department: "academic", year: s.year_id ?? undefined, limit: 4 })]);
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-wrap items-center gap-6 rounded-card bg-soft p-6 sm:p-8"><Art name="warqa-wave" className="w-28" /><div className="flex-1"><h1 className="text-[clamp(2rem,4vw,3rem)]">{t("student.back", { name: s.full_name.split(" ")[0] })}</h1><p className="mt-1 text-lg">{s.academic_years ? `${pick(s.academic_years, "name", l)}, ${pick(s.universities, "name", l)}` : t("err.YEAR_REQUIRED")}</p></div><ButtonLink href={`/${l}/account/profile`} tone="outline" small>{t("account.edit")}</ButtonLink></div>
      {news.length > 0 && <section><h2 className="mb-4 text-3xl">{t("student.news")}</h2><div className="grid gap-4 md:grid-cols-3">{news.map((n) => <Card key={n.id}><h3 className="text-xl">{pick(n, "title", l)}</h3><p className="mt-2 whitespace-pre-line">{pick(n, "body", l)}</p></Card>)}</div></section>}
      <section><h2 className="mb-4 text-3xl">{t("account.orders")}</h2><OrderList l={l} userId={s.user_id} limit={5} /></section>
      {mine.items.length > 0 && <section><h2 className="mb-6 text-3xl">{t("student.seeMine")}</h2><Grid items={mine.items} l={l} student /></section>}
      <Card><h2 className="mb-3 text-2xl">{t("account.claim")}</h2><ClaimButton /></Card>
    </div>
  );
}
