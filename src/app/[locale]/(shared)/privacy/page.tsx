import { InfoPage, infoMeta } from "@/components/info-page";
import { lang, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { return infoMeta("privacy", (await lang(params)).l); }
export default async function Page({ params }: Params) { return <InfoPage slug="privacy" l={(await lang(params)).l} />; }
