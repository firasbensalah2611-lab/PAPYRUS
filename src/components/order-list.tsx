import Link from "next/link";
import { getT, pick, type Locale, type SiteKey } from "@/i18n";
import { date, money } from "@/lib/format";
import { userClient } from "@/lib/supabase/server";
import { ButtonLink, Empty, Pill } from "./ui";
export async function OrderList({ l, userId, limit = 100 }: { l: Locale; userId: string; limit?: number }) {
  const t = getT(l), { data } = await (await userClient()).from("orders").select("id, ref, status, total_m, created_at, shops(name_fr,name_ar,name_en), order_items(name_fr,name_ar,name_en,qty)").eq("user_id", userId).order("created_at", { ascending: false }).limit(limit);
  if (!data?.length) return <Empty student title={t("account.noOrders")} sub={t("cart.emptySub")}><ButtonLink href={`/${l}/student/materials`}>{t("nav.materials")}</ButtonLink></Empty>;
  return (
    <ul className="flex flex-col gap-3">{data.map((o) => (
      <li key={o.id}><Link href={`/${l}/order/${o.ref}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-card border border-line bg-surface p-5 transition hover:border-accent">
        <span className="min-w-0"><strong className="block text-lg text-strong" dir="ltr">{o.ref}</strong><span className="block text-muted">{o.order_items.map((i) => `${pick(i, "name", l)} × ${i.qty}`).join(l === "ar" ? "، " : ", ")}</span><span className="text-muted">{date(o.created_at, l)}, {pick(o.shops, "name", l)}</span></span>
        <span className="flex items-center gap-4"><strong>{o.total_m === null ? t("order.tbd") : money(o.total_m, l)}</strong><Pill s={o.status}>{t(`status.${o.status}` as SiteKey)}</Pill></span></Link></li>))}</ul>
  );
}
