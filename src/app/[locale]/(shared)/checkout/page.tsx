import { PageHead } from "@/components/bits";
import { Checkout } from "@/components/checkout";
import { getShops } from "@/lib/data";
import { getMe } from "@/lib/me";
import { lang, priv, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { return { title: (await lang(params)).t("checkout.title"), ...priv }; }
export default async function Page({ params }: Params) {
  const { t } = await lang(params), [shops, me] = await Promise.all([getShops(), getMe()]);
  return <><PageHead title={t("checkout.title")} /><div className="wrap pb-16"><Checkout shops={shops} me={me} /></div></>;
}
