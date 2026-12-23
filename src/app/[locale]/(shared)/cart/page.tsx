import { PageHead } from "@/components/bits";
import { CartView } from "@/components/checkout";
import { lang, priv, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { return { title: (await lang(params)).t("cart.title"), ...priv }; }
export default async function Cart({ params }: Params) { const { t } = await lang(params); return <><PageHead title={t("cart.title")} /><div className="wrap pb-16"><CartView /></div></>; }
