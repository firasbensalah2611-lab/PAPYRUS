import Link from "next/link";
import type { SiteKey } from "@/i18n";
import type { Panel } from "@/lib/admin/panel";
import type { Database } from "@/lib/database.types";
import { dateTime, money } from "@/lib/format";
import { Pill } from "../ui";
import { Table } from "./parts";

type Order = Database["public"]["Tables"]["orders"]["Row"];
export const OrderLink = ({ l, o }: { l: string; o: { id: string; ref: string } }) => <Link href={`/${l}/admin/orders/${o.id}`} dir="ltr" className="inline-flex min-h-8 items-center font-bold whitespace-nowrap text-strong underline underline-offset-4">{o.ref}</Link>;
export function OrderTable({ c, rows }: { c: Panel; rows: Order[] }) {
  const { a, t, l } = c;
  return <Table none={a("none")} end={[6]} heads={[a("or.ref"), a("date"), a("or.customer"), a("shop"), a("or.status"), a("or.pay"), a("total")]} rows={rows.map((o) => ({ key: o.id, cells: [
    <OrderLink key="r" l={l} o={o} />, dateTime(o.created_at, l), <span key="c"><strong>{o.full_name}</strong><span className="block text-[0.92rem] text-muted">{a(`t.${o.customer_type}` as "t.guest")} · {a(`d.${o.department}`)}</span></span>, c.shopName(o.shop_id),
    <Pill key="s" s={o.status}>{t(`status.${o.status}` as SiteKey)}</Pill>, <Pill key="p" s={o.payment_status}>{t(`pay.${o.payment_status}` as SiteKey)}</Pill>, o.total_m === null ? t("order.tbd") : money(o.total_m, l)] }))} />;
}
