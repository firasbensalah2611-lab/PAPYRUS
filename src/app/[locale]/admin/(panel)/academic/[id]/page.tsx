import { ProductPage } from "@/components/admin/products";
import type { Params } from "@/lib/page";

export default function Page(props: Params<{ id: string }>) { return <ProductPage props={props} dep="academic" />; }
