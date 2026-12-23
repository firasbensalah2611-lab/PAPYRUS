import { PageHead } from "@/components/bits";
import { Shelf } from "@/components/student";
import { Empty } from "@/components/ui";
import { getYears } from "@/lib/data";
import { lang, meta, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/student/years", t("nav.years"), t("student.yearsSub")); }
export default async function Years({ params }: Params) { const { l, t } = await lang(params), years = await getYears(); return <><PageHead title={t("student.years")} sub={t("student.yearsSub")} /><div className="wrap pb-20">{years.length ? <Shelf years={years} l={l} /> : <Empty student title={t("student.empty")} sub={t("student.emptySub")} />}</div></>; }
