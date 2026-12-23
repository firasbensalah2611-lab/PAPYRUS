import { notFound, redirect } from "next/navigation";
import { PrintButton } from "@/components/admin/client";
import { Logo } from "@/components/ui";
import { pick, type SiteKey } from "@/i18n";
import { getA } from "@/i18n/admin";
import { isId } from "@/lib/admin/panel";
import { getStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { dateTime, money } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { lang, priv, type Params } from "@/lib/page";
import { userClient } from "@/lib/supabase/server";

export const metadata = priv;
export default async function Receipt({ params }: Params<{ id: string }>) {
  const { l, t } = await lang(params), { id } = await params, a = getA(l), s = await getStaff();
  if (!s) redirect(`/${l}/admin/login`);
  if (!isId(id)) notFound();
  const sb = await userClient(), [{ data: o }, { data: items }, { data: pays }, { business }] = await Promise.all([sb.from("orders").select("*, shops(*)").eq("id", id).maybeSingle(), sb.from("order_items").select("*").eq("order_id", id), sb.from("payments").select("*").eq("order_id", id).order("created_at"), getSettings()]);
  if (!o || (!s.isOwner && o.shop_id !== s.shop_id)) notFound();
  const line = "flex justify-between gap-4 py-1", due = o.total_m === null ? 0 : o.total_m - o.paid_m;
  return (
    <main data-exp="admin" className="min-h-dvh bg-bg p-4 font-body text-ink print:bg-white print:p-0">
      <article className="mx-auto w-full max-w-[22rem] bg-white p-6 text-[0.98rem] print:max-w-none print:p-0">
        <div className="flex flex-col items-center gap-1 border-b border-dashed border-ink/40 pb-4 text-center"><Logo name={business.name} src={mediaUrl(business.logo)} /><strong className="mt-2">{pick(o.shops, "name", l)}</strong>{pick(o.shops, "address", l) && <span>{pick(o.shops, "address", l)}</span>}{o.shops?.phone && <span dir="ltr">{o.shops.phone}</span>}</div>
        <div className="border-b border-dashed border-ink/40 py-3"><p className={line}><span>{t("order.ref")}</span><strong dir="ltr">{o.ref}</strong></p><p className={line}><span>{a("date")}</span><span>{dateTime(pays?.at(-1)?.created_at ?? o.created_at, l)}</span></p>{o.channel === "online" && <p className={line}><span>{a("or.customer")}</span><span>{o.full_name}</span></p>}{pays && pays.length > 0 && <p className={line}><span>{a("or.receipt")}</span><span dir="ltr">{pays.map((p) => p.receipt_no).join(", ")}</span></p>}</div>
        <ul className="border-b border-dashed border-ink/40 py-3">{(items ?? []).map((i) => <li key={i.id} className={line}><span>{pick(i, "name", l)} × {i.qty}</span><span className="whitespace-nowrap">{i.total_m === null ? t("order.tbd") : money(i.total_m, l)}</span></li>)}</ul>
        <div className="py-3">{o.discount_m > 0 && <p className={line}><span>{t("cart.discount")}</span><span>−{money(o.discount_m, l)}</span></p>}<p className={`${line} text-lg font-bold`}><span>{a("total")}</span><span>{o.total_m === null ? t("order.tbd") : money(o.total_m, l)}</span></p>
          {(pays ?? []).map((p) => <p key={p.id} className={line}><span>{a(p.kind === "refund" ? "or.refund" : "or.paid")}</span><span>{p.kind === "refund" ? "−" : ""}{money(p.amount_m, l)}</span></p>)}{due > 0 && !["cancelled", "rejected"].includes(o.status) && <p className={`${line} font-bold`}><span>{a("or.due")}</span><span>{money(due, l)}</span></p>}<p className={line}><span>{a("or.status")}</span><span>{t(`status.${o.status}` as SiteKey)}</span></p></div>
        <div className="no-print flex justify-center pt-3"><PrintButton /></div>
      </article>
    </main>
  );
}
