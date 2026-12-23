import { Materials } from "@/components/materials";
import { lang, meta, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/student/exam-prep", t("nav.examPrep"), t("student.examSub")); }
export default async function Page({ params, searchParams }: Params) { const { l, t } = await lang(params); return <Materials l={l} sp={await searchParams} path="/student/exam-prep" title={t("nav.examPrep")} sub={t("student.examSub")} category="preparation-examens" art="warqa-study" />; }
