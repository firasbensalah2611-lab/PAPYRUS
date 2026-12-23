import { Materials } from "@/components/materials";
import { lang, meta, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/student/packages", t("student.packages"), t("student.yearsSub")); }
export default async function Page({ params, searchParams }: Params) { const { l, t } = await lang(params); return <Materials l={l} sp={await searchParams} path="/student/packages" title={t("student.packages")} sub={t("student.yearsSub")} packages art="warqa-cheer" />; }
