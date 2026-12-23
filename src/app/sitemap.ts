import type { MetadataRoute } from "next";
import { locales } from "@/i18n";
import { env } from "@/lib/env";
import { publicClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const pages = ["", "/home", "/shop", "/printing", "/upload", "/locations", "/track", "/contact", "/about", "/faq", "/terms", "/privacy", "/cookies", "/student", "/student/years", "/student/subjects", "/student/materials", "/student/exams", "/student/exam-prep", "/student/packages"];
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sb = publicClient(), [{ data: products }, { data: services }, { data: years }, { data: subjects }] = await Promise.all([sb.from("catalog").select("slug, department").order("created_at", { ascending: false }).limit(1000), sb.from("print_services").select("slug").eq("active", true), sb.from("academic_years").select("id").eq("active", true), sb.from("subjects").select("id").eq("active", true)]);
  const all = [...pages, ...(products ?? []).map((p) => (p.department === "academic" ? `/student/product/${p.slug}` : `/shop/${p.slug}`)), ...(services ?? []).map((s) => `/printing/${s.slug}`), ...(years ?? []).map((y) => `/student/years/${y.id}`), ...(subjects ?? []).map((s) => `/student/subjects/${s.id}`)];
  return all.flatMap((p) => locales.map((l) => ({ url: `${env.siteUrl}/${l}${p}`, alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${env.siteUrl}/${x}${p}`])) } })));
}
