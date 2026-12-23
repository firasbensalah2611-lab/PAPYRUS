import { PageHead } from "@/components/bits";
import { PrintForm } from "@/components/checkout";
import { getPrintOptions, getServices, getSettings, getShops } from "@/lib/data";
import { getMe } from "@/lib/me";
import { lang, meta, type Params } from "@/lib/page";

export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/upload", t("upload.title"), t("upload.sub")); }
export default async function Upload({ params }: Params) {
  const { t } = await lang(params);
  const [services, options, shops, set, me] = await Promise.all([getServices(), getPrintOptions(), getShops(), getSettings(), getMe()]);
  return <><PageHead title={t("upload.title")} sub={t("upload.sub")} /><div className="wrap pb-16"><PrintForm services={services} options={options} shops={shops} me={me} manual={set.manual_print_price} maxMb={set.upload_max_mb} maxFiles={set.upload_max_files} /></div></>;
}
