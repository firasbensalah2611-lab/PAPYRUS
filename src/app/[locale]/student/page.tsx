import Link from "next/link";
import { pick } from "@/i18n";
import { Quotes, Section } from "@/components/bits";
import { OrderList } from "@/components/order-list";
import { Grid, tint } from "@/components/product";
import { FacultyLogo } from "@/components/shell";
import { Shelf, SubjectGrid } from "@/components/student";
import { Art, btn, ButtonLink, Card, cx, Empty } from "@/components/ui";
import { getStudent } from "@/lib/auth";
import { getAnnouncements, getCategories, getProducts, getSettings, getSubjects, getTestimonials, getYears } from "@/lib/data";
import { lang, meta, type Params } from "@/lib/page";

export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/student", t("student.title"), t("student.sub")); }
export default async function StudentHome({ params }: Params) {
  const { l, t } = await lang(params), me = await getStudent(), year = me?.year_id ?? undefined;
  const [settings, years, subjects, cats, popular, fresh, packs, offers, news, quotes] = await Promise.all([
    getSettings(), getYears(), getSubjects(), getCategories("academic"), getProducts({ department: "academic", packages: false, year, sort: "pop", limit: 4 }), getProducts({ department: "academic", year, limit: 4 }),
    getProducts({ department: "academic", packages: true, year, limit: 4 }), getProducts({ department: "academic", offers: "student", limit: 4 }), getAnnouncements(year), getTestimonials("student"),
  ]);
  const hero = settings.hero_student, own = subjects.filter((s) => !year || s.year_id === year).slice(0, 8), yearName = pick(me?.academic_years, "name", l);
  return (
    <>
      <section className="overflow-hidden rounded-b-[3rem] bg-lavender">
        <div className="wrap grid items-end gap-x-6 md:grid-cols-[1fr_1.1fr]">
          <div className="rise self-center py-9 md:py-14">
            {me && <p className="mb-3 font-display text-xl font-bold">{t("student.back", { name: me.full_name.split(" ")[0] })}</p>}
            <h1 className="text-[clamp(2.6rem,5.2vw,4.4rem)] !leading-[1.05] !font-extrabold rtl:!leading-[1.3]">{pick(hero, "title", l) || t("student.title")}</h1>
            <p className="mt-5 mb-7 max-w-md text-xl">{me && yearName ? t("student.waiting", { year: yearName }) : pick(hero, "sub", l) || t("student.sub")}</p>
            <div className="flex flex-col items-start gap-6"><a href={year ? `/${l}/student/years/${year}` : "#years"} className={btn()}>{t(year ? "student.seeMine" : "student.cta")}</a><FacultyLogo settings={settings} l={l} /></div>
          </div>
          <Art name="desk" eager className="block w-full" />
        </div>
      </section>
      {news.length > 0 && <section aria-label={t("student.news")} className="wrap grid gap-4 pt-10 md:grid-cols-3">{news.map((n) => <Card key={n.id}><h2 className="text-xl">{pick(n, "title", l)}</h2><p className="mt-2 whitespace-pre-line">{pick(n, "body", l)}</p></Card>)}</section>}
      <section id="years" className="wrap grid items-center gap-x-12 gap-y-7 pt-16 pb-6 md:grid-cols-[1fr_1.9fr]"><div><h2 className="text-[clamp(1.9rem,3.5vw,2.7rem)]">{t("student.years")}</h2><p className="mt-3 text-lg text-muted">{t("student.yearsSub")}</p></div>{years.length ? <Shelf years={years} l={l} /> : <Empty student title={t("student.empty")} sub={t("student.emptySub")} />}</section>
      {own.length > 0 && <Section title={t("student.subjects")} more={{ href: `/${l}/student/subjects`, label: t("nav.subjects") }}><SubjectGrid subjects={own} l={l} showYear={!year} /></Section>}
      <Section title={t("student.types")} className="!py-6"><div className="flex flex-wrap gap-3">{cats.map((c, i) => <Link key={c.id} href={`/${l}/student/materials?category=${c.slug}`} className={cx("inline-flex min-h-13 items-center rounded-full px-6 text-[1.06rem] font-bold transition hover:-translate-y-0.5", tint(i))}>{pick(c, "name", l)}</Link>)}</div></Section>
      {popular.items.length > 0 && <Section title={t("student.popular")} more={{ href: `/${l}/student/materials?sort=pop`, label: t("nav.materials") }}><Grid items={popular.items} l={l} student={!!me} /></Section>}
      <section className="wrap py-10"><div className="flex flex-wrap items-end gap-x-10 rounded-[2.5rem] bg-[#cdebe2] px-[clamp(1.5rem,4vw,3.5rem)]"><Art name="warqa-study" className="bob w-52 pt-7 sm:w-64" /><div className="min-w-64 flex-1 self-center py-9"><h2 className="text-[clamp(1.9rem,3.5vw,2.7rem)]">{t("student.examTitle")}</h2><p className="mt-3 mb-6 max-w-lg text-lg">{t("student.examSub")}</p><div className="flex flex-wrap gap-3"><ButtonLink href={`/${l}/student/exam-prep`}>{t("student.examCta")}</ButtonLink><ButtonLink href={`/${l}/student/exams`} className="!bg-white !text-plum">{t("nav.exams")}</ButtonLink></div></div></div></section>
      {packs.items.length > 0 && <Section title={t("student.packages")} more={{ href: `/${l}/student/packages`, label: t("nav.packages") }}><Grid items={packs.items} l={l} student={!!me} /></Section>}
      {offers.items.length > 0 && <Section title={t("student.offers")}><Grid items={offers.items} l={l} student /></Section>}
      {fresh.count > 4 && <Section title={t("student.arrivals")} more={{ href: `/${l}/student/materials`, label: t("nav.materials") }}><Grid items={fresh.items} l={l} student={!!me} /></Section>}
      <Quotes items={quotes} title={t("home.testimonials")} />
      <section className="wrap py-12">
        {me ? <><h2 className="mb-6 text-[clamp(1.9rem,3.5vw,2.7rem)]">{t("student.reservations")}</h2><OrderList l={l} userId={me.user_id} limit={3} /></>
          : <div className="flex flex-wrap items-center gap-x-10 gap-y-4 rounded-[2.5rem] bg-white px-[clamp(1.5rem,4vw,3.5rem)] py-7 shadow-[var(--shadow)]"><Art name="warqa-find" className="w-44" /><div className="min-w-64 flex-1"><h2 className="text-[clamp(1.9rem,3.5vw,2.7rem)]">{t("student.noReservations")}</h2><p className="mt-2 mb-5 text-lg">{t("student.loginHint")}</p><div className="flex flex-wrap gap-3"><ButtonLink href={`/${l}/login`}>{t("auth.login")}</ButtonLink><ButtonLink tone="soft" href={`/${l}/register`}>{t("auth.register")}</ButtonLink></div></div></div>}
      </section>
    </>
  );
}
