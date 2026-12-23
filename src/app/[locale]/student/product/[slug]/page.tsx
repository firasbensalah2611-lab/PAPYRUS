import { ProductPage, productMeta } from "@/components/product-page";
import { lang, type Params } from "@/lib/page";
type P = Params<{ slug: string }>;
export async function generateMetadata({ params }: P) { return (await productMeta((await params).slug, "academic", (await lang(params)).l)) ?? {}; }
export default async function Page({ params }: P) { return <ProductPage slug={(await params).slug} dep="academic" l={(await lang(params)).l} />; }
