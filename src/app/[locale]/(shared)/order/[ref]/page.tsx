import { redirect } from "next/navigation";
import { pick, type SiteKey } from "@/i18n";
import { RepeatOrder } from "@/components/cart";
import { CancelOrder, QuoteAnswer } from "@/components/forms";
import { Totals } from "@/components/checkout";
import { ShopCard } from "@/components/bits";
import { Art, Card, Pill } from "@/components/ui";
import { hasOrderGrant } from "@/lib/access";
import { getUser } from "@/lib/auth";
import { getPrintOptions } from "@/lib/data";
import { dateTime, money } from "@/lib/format";
import { getExp, lang, priv, type Params } from "@/lib/page";
import { serviceClient } from "@/lib/supabase/server";

type P = Params<{ ref: string }>;
export async function generateMetadata({ params }: P) { return { title: `${(await lang(params)).t("order.ref")} ${(await params).ref}`, ...priv }; }
export default async function Order({ params, searchParams }: P) {
  const { l, t } = await lang(params), { ref } = await params, sb = serviceClient();
  const { data: o } = await sb.from("orders").select("*, shops(*)").eq("ref", ref.slice(0, 30)).maybeSingle();
  const user = await getUser();
  // Without proof of ownership an existing order and a made-up reference look the same.
  if (!o || !((o.user_id && o.user_id === user?.id) || (await hasOrderGrant(o.id)))) redirect(`/${l}/track?ref=${encodeURIComponent(ref.slice(0, 30))}&locked=1`);
  const [{ data: items }, { data: hist }, { data: quote }, { data: pays }, options, exp, sp] = await Promise.all([
    sb.from("order_items").select("*").eq("order_id", o.id), sb.from("order_status_history").select("id, to_status, created_at").eq("order_id", o.id).order("id"),
    sb.from("quotations").select("*").eq("order_id", o.id).eq("status", "sent").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    sb.from("payments").select("id, receipt_no, kind, amount_m, created_at").eq("order_id", o.id).order("created_at"), getPrintOptions(), getExp(), searchParams,
  ]);
  const st = (s: string) => t(`status.${s}` as SiteKey), opt = (g: string, c: unknown) => { const x = options.find((i) => i.grp === g && i.code === c); return x ? pick(x, "name", l) : ""; };
  const open = !["collected", "cancelled", "rejected"].includes(o.status), products = (items ?? []).filter((i) => i.product_id);
  const total = o.total_m === null ? t("order.tbd") : `${money(o.total_m, l)}${o.price_is_estimate && ["submitted", "awaiting_confirmation"].includes(o.status) ? ` (${t("order.estimate")})` : ""}`;
  return (
    <div className="wrap flex flex-col gap-8 py-10">
      {sp.new && <div className="flex flex-wrap items-center gap-6 rounded-card bg-mint p-6 text-plum">{exp === "student" && <Art name="warqa-cheer" className="w-28" />}<div><h1 className="text-3xl !text-plum">{t("order.thanks")}</h1><p className="mt-1 text-lg">{t("order.keep")}</p></div></div>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {(() => { const H = sp.new ? "h2" : "h1"; return <H className="text-[clamp(1.8rem,4vw,2.8rem)]">{t("order.ref")} <span dir="ltr">{o.ref}</span></H>; })()}
        <Pill s={o.status}>{st(o.status)}</Pill>
      </div>
      {quote && o.status === "awaiting_confirmation" && <Card className="border-2 !border-accent"><h2 className="text-2xl">{t("order.quote")}</h2><p className="my-3 text-3xl font-bold text-strong">{money(quote.amount_m, l)}</p>{quote.note && <p className="mb-4 whitespace-pre-line">{quote.note}</p>}{quote.eta && <p className="mb-4">{t("order.eta")} {dateTime(quote.eta, l)}</p>}<QuoteAnswer orderRef={o.ref} /></Card>}
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="flex flex-col gap-5"><h2 className="text-2xl">{t("order.items")}</h2>
          <ul className="flex flex-col divide-y divide-line">{(items ?? []).map((i) => { const c = i.config as Record<string, unknown>; return (
            <li key={i.id} className="flex justify-between gap-5 py-3"><span><strong className="text-strong">{pick(i, "name", l)}</strong> × {i.qty}
              {i.kind === "print" && <span className="block text-muted">{[...["format", "color", "sides", "paper", "quality", "binding"].map((g) => opt(g, c[g])), ...((c.finishing as string[]) ?? []).map((f) => opt("finishing", f)), t("upload.pages", { n: Number(c.pages) || 1 }), c.files ? `${c.files} ${t("order.file")}` : ""].filter(Boolean).join(" · ")}</span>}
            </span><span className="whitespace-nowrap">{i.total_m === null ? t("order.tbd") : money(i.total_m, l)}</span></li>); })}</ul>
          <Totals label={t("cart.total")} total={total} rows={[...(o.discount_m ? [[t("cart.discount"), `−${money(o.discount_m, l)}`] as [string, string]] : []), ...(o.paid_m ? [[t("order.paid"), money(o.paid_m, l)] as [string, string]] : [])]} />
          {open && o.total_m !== null && <p className="font-semibold">{t("order.due")}: {money(o.total_m - o.paid_m, l)}</p>}
          {o.customer_note && <p className="whitespace-pre-line"><strong>{t("order.note")}: </strong>{o.customer_note}</p>}
          {(pays ?? []).length > 0 && <ul className="text-muted">{pays!.map((p) => <li key={p.id}>{t("order.receipt")} {p.receipt_no}: {p.kind === "refund" ? "−" : ""}{money(p.amount_m, l)}, {dateTime(p.created_at, l)}</li>)}</ul>}
          <div className="no-print flex flex-wrap items-start gap-4">{products.length > 0 && <RepeatOrder items={products.map((i) => ({ id: i.product_id!, q: i.qty }))} />}{["submitted", "awaiting_confirmation", "confirmed", "awaiting_payment"].includes(o.status) && o.paid_m === 0 && <CancelOrder orderRef={o.ref} />}</div>
        </Card>
        <Card><h2 className="mb-5 text-2xl">{t("order.history")}</h2>
          {o.eta && open && <p className="mb-4 font-semibold">{t("order.eta")} {dateTime(o.eta, l)}</p>}
          <ol className="flex flex-col gap-5 border-s-2 border-line ps-5">{(hist ?? []).map((h, i) => <li key={h.id} className="relative"><span aria-hidden className={`absolute -start-[1.72rem] top-1.5 size-3 rounded-full ${i === hist!.length - 1 ? "bg-accent" : "bg-line"}`} /><strong className="text-strong">{st(h.to_status)}</strong><span className="block text-muted">{dateTime(h.created_at, l)}</span></li>)}</ol>
        </Card>
      </div>
      <section><h2 className="mb-4 text-2xl">{t("order.pickup")}</h2><ShopCard s={o.shops!} l={l} /></section>
    </div>
  );
}
