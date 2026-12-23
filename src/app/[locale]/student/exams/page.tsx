import { Materials } from "@/components/materials";
import { lang, meta, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/student/exams", t("nav.exams"), t("student.examSub")); }
export default async function Page({ params, searchParams }: Params) { const { l, t } = await lang(params); return <Materials l={l} sp={await searchParams} path="/student/exams" title={t("nav.exams")} sub={t("student.examSub")} category="anciens-examens" art="warqa-study" />; }
