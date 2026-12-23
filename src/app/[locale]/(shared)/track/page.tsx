import { PageHead } from "@/components/bits";
import { TrackForm } from "@/components/forms";
import { Alert } from "@/components/ui";
import { lang, meta, one, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/track", t("track.title"), t("track.sub")); }
export default async function Track({ params, searchParams }: Params) {
  const { t } = await lang(params), sp = await searchParams;
  return <><PageHead title={t("track.title")} sub={t("track.sub")} /><div className="wrap flex flex-col gap-5 pb-20 *:max-w-lg">{sp.locked && <Alert>{t("track.expired")}</Alert>}<TrackForm initialRef={one(sp.ref)?.slice(0, 30)} /></div></>;
}
