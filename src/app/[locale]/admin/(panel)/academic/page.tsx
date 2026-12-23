import { ProductsPage } from "@/components/admin/products";
import type { Params } from "@/lib/page";

export default function Page(props: Params) { return <ProductsPage props={props} dep="academic" />; }
