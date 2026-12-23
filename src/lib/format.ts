import type { Locale } from "@/i18n";
const tag: Record<Locale, string> = { fr: "fr-TN", ar: "ar-TN-u-nu-latn", en: "en-GB" };
const unit: Record<Locale, string> = { fr: "DT", ar: "د.ت", en: "TND" };
/** Millimes to "4,500 DT". Latin digits everywhere, as used in Tunisia. */
export const money = (m: number | null | undefined, l: Locale) =>
  m === null || m === undefined ? "–" : `${new Intl.NumberFormat(tag[l], { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(m / 1000)}\u00a0${unit[l]}`;
export const num = (n: number, l: Locale) => new Intl.NumberFormat(tag[l]).format(n);
export const dateTime = (d: string | Date, l: Locale) => new Intl.DateTimeFormat(tag[l], { dateStyle: "medium", timeStyle: "short", hourCycle: "h23", timeZone: "Africa/Tunis" }).format(new Date(d));
export const date = (d: string | Date, l: Locale) => new Intl.DateTimeFormat(tag[l], { dateStyle: "medium", timeZone: "Africa/Tunis" }).format(new Date(d));
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(new Date());
export const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const bytes = (n: number, l: Locale) => {
  const big = n >= 1048576, u = { fr: ["Ko", "Mo"], ar: ["ك.ب", "م.ب"], en: ["KB", "MB"] }[l][big ? 1 : 0];
  return `${new Intl.NumberFormat(tag[l], { maximumFractionDigits: big ? 1 : 0 }).format(Math.max(1, n / (big ? 1048576 : 1024)))} ${u}`;
};
/** "4,5" or "4.500" to 4500 millimes; null when it isn't a price. */
export function parseMoney(s: string | null | undefined): number | null {
  const v = String(s ?? "").trim().replace(/[\s\u00a0]/g, "").replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,3})?$/.test(v)) return null;
  return Math.round(Number(v) * 1000);
}
export const moneyInput = (m: number | null | undefined) => (m === null || m === undefined ? "" : (m / 1000).toFixed(3));
export const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
