import { Materials } from "@/components/materials";
import { lang, meta, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/student/materials", t("nav.materials"), t("student.yearsSub")); }
export default async function Page({ params, searchParams }: Params) { const { l, t } = await lang(params); return <Materials l={l} sp={await searchParams} path="/student/materials" title={t("nav.materials")} sub={t("student.yearsSub")} />; }
