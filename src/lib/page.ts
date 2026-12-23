import "server-only";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getT, isLocale, locales, type Locale } from "@/i18n";

export type Params<P extends object = object> = { params: Promise<{ locale: string } & P>; searchParams: Promise<Record<string, string | string[] | undefined>> };
/** The page's language and its translator. */
export async function lang(params: Promise<{ locale: string }>) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  return { l, t: getT(l) };
}
export type Exp = "customer" | "student";
export async function getExp(): Promise<Exp | null> {
  const v = (await cookies()).get("px")?.value;
  return v === "customer" || v === "student" ? v : null;
}
/** Title, description, canonical address and the same page in the other languages. */
export function meta(l: Locale, path: string, title: string, description?: string | null, extra: Metadata = {}): Metadata {
  return {
    title, description: description || undefined,
    alternates: { canonical: `/${l}${path}`, languages: { ...Object.fromEntries(locales.map((x) => [x, `/${x}${path}`])), "x-default": `/fr${path}` } },
    openGraph: { title, description: description || undefined, url: `/${l}${path}`, images: ["/og.png"] }, ...extra,
  };
}
export const priv: Metadata = { robots: { index: false, follow: false } };
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
