import { OrderList } from "@/components/order-list";
import { getStudent } from "@/lib/auth";
import { lang, type Params } from "@/lib/page";
export default async function Orders({ params }: Params) { const { l, t } = await lang(params); return <><h1 className="mb-6 text-4xl">{t("student.reservations")}</h1><OrderList l={l} userId={(await getStudent())!.user_id} /></>; }
