"use client";
import { useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { Check, Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { useLocale, useT } from "@/i18n/client";
import { toggleFavorite } from "@/app/actions/store";
import { btn, cx } from "./ui";

export type CartLine = { id: string; q: number };
const KEY = "papyrus_cart", EVT = "papyrus-cart", none: CartLine[] = [];
let raw: string | null = null, lines: CartLine[] = none;
function snapshot() {
  let now: string | null = null;
  try { now = localStorage.getItem(KEY); } catch { /* storage may be blocked */ }
  if (now !== raw) {
    raw = now;
    try {
      const v: unknown = JSON.parse(now ?? "[]");
      lines = Array.isArray(v) ? v.filter((x): x is CartLine => typeof x?.id === "string" && Number.isInteger(x?.q) && x.q > 0) : none;
    } catch { lines = none; }
  }
  return lines;
}
const subscribe = (f: () => void) => {
  addEventListener("storage", f); addEventListener(EVT, f);
  return () => { removeEventListener("storage", f); removeEventListener(EVT, f); };
};
export const useCart = () => useSyncExternalStore(subscribe, snapshot, () => none);
export function setCart(next: CartLine[]) {
  try { localStorage.setItem(KEY, JSON.stringify(next.slice(0, 60))); } catch { /* storage may be blocked */ }
  dispatchEvent(new Event(EVT));
}
export function addToCart(id: string, q: number) {
  const c = snapshot(), had = c.find((x) => x.id === id);
  setCart(had ? c.map((x) => (x.id === id ? { id, q: Math.min(1000, x.q + q) } : x)) : [...c, { id, q }]);
}

export function CartLink({ className }: { className?: string }) {
  const n = useCart().reduce((a, x) => a + x.q, 0), t = useT(), l = useLocale();
  return (
    <Link href={`/${l}/cart`} aria-label={`${t("nav.cart")}${n ? ` (${n})` : ""}`} className={cx("relative grid size-11 place-items-center rounded-full hover:bg-tint", className)}>
      <ShoppingBag aria-hidden size={23} />
      {n > 0 && <span aria-hidden className="absolute -end-0.5 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-[#b3261e] px-1 text-xs font-bold text-white">{n}</span>}
    </Link>
  );
}
export function QtyInput({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const t = useT();
  return (
    <span className="inline-flex items-center rounded-btn border-[1.5px] border-line bg-surface" dir="ltr">
      <button type="button" className="grid size-11 place-items-center disabled:opacity-30" disabled={value <= 1} aria-label={`${t("shop.qty")} −`} onClick={() => onChange(value - 1)}><Minus aria-hidden size={18} /></button>
      <input aria-label={label} inputMode="numeric" value={value} onChange={(e) => { const n = Number.parseInt(e.target.value, 10); if (n >= 1 && n <= 1000) onChange(n); }} className="w-11 bg-transparent text-center font-bold" />
      <button type="button" className="grid size-11 place-items-center" aria-label={`${t("shop.qty")} +`} onClick={() => onChange(Math.min(1000, value + 1))}><Plus aria-hidden size={18} /></button>
    </span>
  );
}
export function AddToCart({ id, name }: { id: string; name: string }) {
  const t = useT(), l = useLocale(), [q, setQ] = useState(1), [done, setDone] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <QtyInput value={q} onChange={setQ} label={`${t("shop.qty")}, ${name}`} />
        <button type="button" className={btn()} onClick={() => { addToCart(id, q); setDone(true); }}>{t("shop.add")}</button>
      </div>
      <p role="status" className={cx("flex flex-wrap items-center gap-x-4 font-semibold", !done && "sr-only")}>
        {done && <><span className="inline-flex items-center gap-2"><Check aria-hidden size={20} />{t("shop.added")}</span><Link href={`/${l}/cart`} className="inline-flex min-h-11 items-center underline underline-offset-4">{t("shop.viewCart")}</Link></>}
      </p>
    </div>
  );
}
export function RepeatOrder({ items }: { items: CartLine[] }) {
  const t = useT(), l = useLocale(), [done, setDone] = useState(false);
  return done
    ? <p role="status" className="flex flex-wrap items-center gap-x-4 font-semibold">{t("order.repeatDone")} <Link href={`/${l}/cart`} className="underline underline-offset-4">{t("shop.viewCart")}</Link></p>
    : <button type="button" className={btn("soft")} onClick={() => { items.forEach((i) => addToCart(i.id, i.q)); setDone(true); }}>{t("order.repeat")}</button>;
}
export function FavoriteButton({ id, on, loggedIn }: { id: string; on: boolean; loggedIn: boolean }) {
  const t = useT(), l = useLocale(), [fav, setFav] = useState(on), [busy, go] = useTransition();
  const cls = "inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline";
  if (!loggedIn) return <Link href={`/${l}/login`} className={cls}><Heart aria-hidden size={21} />{t("shop.fav")}</Link>;
  return (
    <button type="button" aria-pressed={fav} disabled={busy} className={cls} onClick={() => go(async () => { const r = await toggleFavorite(id, !fav); if (r.ok) setFav(!fav); })}>
      <Heart aria-hidden size={21} fill={fav ? "currentColor" : "none"} />{t(fav ? "shop.unfav" : "shop.fav")}
    </button>
  );
}
