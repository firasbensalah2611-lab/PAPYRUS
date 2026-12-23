import { site } from "./messages/site";
export const locales = ["fr", "ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (x: unknown): x is Locale => locales.includes(x as Locale);
export const dir = (l: Locale) => (l === "ar" ? "rtl" : "ltr");
export const localeNames: Record<Locale, string> = { fr: "Français", ar: "العربية", en: "English" };

type Dict = Record<string, readonly [string, string, string]>;
export type Vars = Record<string, string | number>;
export function translator<D extends Dict>(dict: D, l: Locale) {
  const i = locales.indexOf(l);
  return (k: keyof D & string, vars?: Vars) => {
    let s: string = dict[k]?.[i] ?? k;
    if (vars) for (const [n, v] of Object.entries(vars)) s = s.replaceAll(`{${n}}`, String(v));
    return s;
  };
}
export type SiteKey = keyof typeof site;
export const getT = (l: Locale) => translator(site, l);
export type T = ReturnType<typeof getT>;

/** Picks the right language of a database row, falling back to French. */
export function pick<R extends object>(row: R | null | undefined, field: string, l: Locale): string {
  const r = row as Record<string, unknown> | null | undefined;
  return String(r?.[`${field}_${l}`] || r?.[`${field}_fr`] || "");
}
export function errorText(t: T, e: { code: string; detail?: string } | null | undefined) {
  if (!e) return "";
  const k = `err.${e.code}` as SiteKey;
  return k in site ? t(k, { detail: e.detail ?? "" }) : t("err.GENERIC");
}
