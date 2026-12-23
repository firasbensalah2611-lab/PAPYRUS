import { notFound } from "next/navigation";
import { pick } from "@/i18n";
import { PageHead, Section } from "@/components/bits";
import { Grid } from "@/components/product";
import { SubjectGrid } from "@/components/student";
import { ButtonLink, Empty } from "@/components/ui";
import { getStudent } from "@/lib/auth";
import { getProducts, getSubjects, getYears } from "@/lib/data";
import { lang, meta, type Params } from "@/lib/page";
type P = Params<{ id: string }>;
const find = async (id: string) => (await getYears()).find((y) => y.id === id);
export async function generateMetadata({ params }: P) { const { l } = await lang(params), y = await find((await params).id); return y ? meta(l, `/student/years/${y.id}`, `${pick(y, "name", l)}, ${pick(y.universities, "name", l)}`) : {}; }
export default async function Year({ params }: P) {
  const { l, t } = await lang(params), y = await find((await params).id);
  if (!y) notFound();
  const [subjects, r, me] = await Promise.all([getSubjects(), getProducts({ department: "academic", year: y.id, limit: 12 }), getStudent()]), own = subjects.filter((s) => s.year_id === y.id);
  return (
    <><PageHead title={pick(y, "name", l)} sub={pick(y.universities, "name", l)} />
      {own.length > 0 && <Section title={t("student.subjects")} className="!pt-4"><SubjectGrid subjects={own} l={l} /></Section>}
      <Section title={t("nav.materials")} className="!pt-4" more={r.count > 12 ? { href: `/${l}/student/materials?year=${y.id}`, label: t("home.allProducts") } : undefined}>{r.items.length ? <Grid items={r.items} l={l} student={!!me} /> : <Empty student title={t("student.empty")} sub={t("student.emptySub")}><ButtonLink href={`/${l}/student/years`} tone="soft">{t("student.allYears")}</ButtonLink></Empty>}</Section></>
  );
}
