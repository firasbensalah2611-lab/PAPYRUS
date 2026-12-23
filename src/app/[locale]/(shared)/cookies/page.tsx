import { InfoPage, infoMeta } from "@/components/info-page";
import { lang, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { return infoMeta("cookies", (await lang(params)).l); }
export default async function Page({ params }: Params) { return <InfoPage slug="cookies" l={(await lang(params)).l} />; }
