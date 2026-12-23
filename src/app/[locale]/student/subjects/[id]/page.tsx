import Link from "next/link";
import { notFound } from "next/navigation";
import { pick } from "@/i18n";
import { PageHead } from "@/components/bits";
import { SubjectIcon } from "@/components/icons";
import { Grid } from "@/components/product";
import { ButtonLink, Empty } from "@/components/ui";
import { getStudent } from "@/lib/auth";
import { getCategories, getProducts, getSubjects } from "@/lib/data";
import { lang, meta, type Params } from "@/lib/page";
type P = Params<{ id: string }>;
const find = async (id: string) => (await getSubjects()).find((s) => s.id === id);
export async function generateMetadata({ params }: P) { const { l } = await lang(params), s = await find((await params).id); return s ? meta(l, `/student/subjects/${s.id}`, `${pick(s, "name", l)}, ${pick(s.academic_years, "name", l)}`) : {}; }
export default async function SubjectPage({ params }: P) {
  const { l, t } = await lang(params), s = await find((await params).id);
  if (!s) notFound();
  const [{ items }, cats, me] = await Promise.all([getProducts({ department: "academic", subject: s.id, limit: 200 }), getCategories("academic"), getStudent()]);
  const packs = items.filter((p) => p.is_package), rest = items.filter((p) => !p.is_package), other = rest.filter((p) => !cats.some((c) => c.id === p.category_id));
  const block = (title: string, list: typeof items) => list.length > 0 && <section key={title}><h2 className="mb-5 text-3xl">{title}</h2><Grid items={list} l={l} student={!!me} /></section>;
  return (
    <><PageHead title={pick(s, "name", l)}><Link href={`/${l}/student/years/${s.year_id}`} className="mt-2 inline-flex min-h-11 items-center gap-3 text-lg font-bold underline underline-offset-4"><SubjectIcon name={s.icon} size={30} />{pick(s.academic_years, "name", l)}</Link></PageHead>
      <div className="wrap flex flex-col gap-14 pb-20">{items.length ? <>{block(t("student.packages"), packs)}{cats.map((c) => block(pick(c, "name", l), rest.filter((p) => p.category_id === c.id)))}{block(t("nav.materials"), other)}</> : <Empty student title={t("student.empty")} sub={t("student.emptySub")}><ButtonLink href={`/${l}/student/subjects`} tone="soft">{t("nav.subjects")}</ButtonLink></Empty>}</div></>
  );
}
