import { pick } from "@/i18n";
import { PageHead } from "@/components/bits";
import { SubjectGrid } from "@/components/student";
import { Empty } from "@/components/ui";
import { getSubjects, getYears } from "@/lib/data";
import { lang, meta, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/student/subjects", t("nav.subjects"), t("student.subjects")); }
export default async function Subjects({ params }: Params) {
  const { l, t } = await lang(params), [subjects, years] = await Promise.all([getSubjects(), getYears()]), many = new Set(years.map((y) => y.university_id)).size > 1;
  return <><PageHead title={t("student.subjects")} /><div className="wrap flex flex-col gap-12 pb-20">{subjects.length ? years.map((y) => { const s = subjects.filter((x) => x.year_id === y.id); return s.length > 0 && <section key={y.id}><h2 className="mb-5 text-3xl">{pick(y, "name", l)}{many && `, ${pick(y.universities, "name", l)}`}</h2><SubjectGrid subjects={s} l={l} /></section>; }) : <Empty student title={t("student.empty")} sub={t("student.emptySub")} />}</div></>;
}
