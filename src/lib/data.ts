import "server-only";
import { cache } from "react";
import type { Database } from "./database.types";
import { publicClient } from "./supabase/server";

type Row<V extends keyof Database["public"]["Views"]> = Database["public"]["Views"][V]["Row"];
type Raw = Row<"catalog">;
export type Product = { [K in keyof Raw]: K extends "id" | "slug" | "name_fr" | "department" | "sku" ? NonNullable<Raw[K]> : K extends "price_m" | "discount_m" | "student_discount_m" | "sold_count" ? number : K extends "stock" ? Record<string, number> : Raw[K] };
export type Shop = Database["public"]["Tables"]["shops"]["Row"];
export type Service = Database["public"]["Tables"]["print_services"]["Row"];
export type PrintOption = Database["public"]["Tables"]["print_options"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];

export type Business = { name: string; tagline_fr: string; tagline_ar: string; tagline_en: string; email: string; phone: string; whatsapp: string; logo: string; facebook: string; instagram: string };
export type Settings = {
  business: Business; languages: string[]; manual_print_price: boolean; upload_max_mb: number; upload_max_files: number; document_retention_days: number;
  hero_customer: Record<string, string>; hero_student: Record<string, string>; analytics: { plausible_domain?: string };
  faculty_logo: { show: boolean; path: string };
};
export const getSettings = cache(async (): Promise<Settings> => {
  const { data } = await publicClient().from("settings").select("key,value").eq("is_public", true);
  const s = Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as unknown as Partial<Settings>;
  return {
    business: { name: "PAPYRUS", tagline_fr: "", tagline_ar: "", tagline_en: "", email: "", phone: "", whatsapp: "", logo: "", facebook: "", instagram: "", ...s.business },
    languages: s.languages?.length ? s.languages : ["fr", "ar", "en"], manual_print_price: s.manual_print_price !== false, upload_max_mb: Number(s.upload_max_mb ?? 30), upload_max_files: Number(s.upload_max_files ?? 5), document_retention_days: Number(s.document_retention_days ?? 30),
    hero_customer: s.hero_customer ?? {}, hero_student: s.hero_student ?? {}, analytics: s.analytics ?? {}, faculty_logo: s.faculty_logo ?? { show: false, path: "" },
  };
});
const active = { active: true };
export const getShops = cache(async () => (await publicClient().from("shops").select("*").match(active).order("sort")).data ?? []);
export const getCategories = cache(async (dep?: "academic" | "general") => {
  const q = publicClient().from("categories").select("*").match(active).order("sort");
  return (await (dep ? q.eq("department", dep) : q)).data ?? [];
});
export const getUniversities = cache(async () => (await publicClient().from("universities").select("*").match(active).order("sort")).data ?? []);
export const getYears = cache(async () => (await publicClient().from("academic_years").select("*, universities!inner(name_fr,name_ar,name_en,active)").match(active).eq("universities.active", true).order("number")).data ?? []);
export const getSubjects = cache(async () => (await publicClient().from("subjects").select("*, academic_years!inner(id,number,name_fr,name_ar,name_en,university_id,active)").match(active).eq("academic_years.active", true).order("sort").order("name_fr")).data ?? []);
export const getServices = cache(async () => (await publicClient().from("print_services").select("*, shop_services(shop_id)").match(active).order("sort")).data ?? []);
export const getPrintOptions = cache(async () => (await publicClient().from("print_options").select("*").match(active).order("sort")).data ?? []);

export type CatalogQuery = { department?: "academic" | "general"; q?: string; category?: string; university?: string; year?: string; subject?: string; shop?: string; sort?: string; page?: number; packages?: boolean; featured?: boolean; offers?: "all" | "student"; ids?: string[]; limit?: number };
const uuid = /^[0-9a-f-]{36}$/;
export async function getProducts(f: CatalogQuery) {
  const size = f.limit ?? 24, from = ((f.page ?? 1) - 1) * size;
  let q = publicClient().from("catalog").select("*", { count: "exact" });
  if (f.department) q = q.eq("department", f.department);
  if (f.packages !== undefined) q = q.eq("is_package", f.packages);
  if (f.featured) q = q.eq("featured", true);
  if (f.offers) q = q.gt(f.offers === "student" ? "student_discount_m" : "discount_m", 0);
  if (f.ids) q = q.in("id", f.ids);
  for (const [k, v] of [["university_id", f.university], ["year_id", f.year], ["subject_id", f.subject]] as const) if (v && uuid.test(v)) q = q.eq(k, v);
  if (f.shop && uuid.test(f.shop)) q = q.gt(`stock->${f.shop}`, 0);
  if (f.category) {
    const cats = await getCategories(f.department);
    const c = cats.find((x) => x.slug === f.category);
    q = q.in("category_id", c ? [c.id, ...cats.filter((x) => x.parent_id === c.id).map((x) => x.id)] : ["00000000-0000-0000-0000-000000000000"]);
  }
  for (const word of (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6)) q = q.ilike("search", `%${word.replace(/[%_\\]/g, "\\$&")}%`);
  q = f.sort === "asc" ? q.order("price_m") : f.sort === "desc" ? q.order("price_m", { ascending: false }) : f.sort === "pop" ? q.order("sold_count", { ascending: false }) : q.order("created_at", { ascending: false });
  const { data, count, error } = await q.order("id").range(from, from + size - 1);
  if (error) console.error("catalog", error.message);
  return { items: (data ?? []) as unknown as Product[], count: count ?? 0, pages: Math.max(1, Math.ceil((count ?? 0) / size)) };
}
export const getProduct = cache(async (slug: string, department: "academic" | "general") => {
  const sb = publicClient();
  const { data } = await sb.from("catalog").select("*").eq("slug", slug).eq("department", department).maybeSingle();
  if (!data) return null;
  const p = data as unknown as Product;
  const [{ data: images }, { data: parts }] = await Promise.all([
    sb.from("product_images").select("path").eq("product_id", p.id).order("sort"),
    p.is_package ? sb.from("package_items").select("qty, product_id").eq("package_id", p.id) : Promise.resolve({ data: [] as { qty: number; product_id: string }[] }),
  ]);
  const { items } = parts?.length ? await getProducts({ ids: parts.map((x) => x.product_id), limit: 60 }) : { items: [] as Product[] };
  return { ...p, images: (images ?? []).map((i) => i.path), contents: (parts ?? []).flatMap((x) => { const i = items.find((y) => y.id === x.product_id); return i ? [{ qty: x.qty, product: i }] : []; }) };
});
export const getPage = cache(async (slug: string) => (await publicClient().from("content_pages").select("*").eq("slug", slug).maybeSingle()).data);
export const getBanner = cache(async (exp: "customer" | "student") => (await publicClient().from("banners").select("*").in("experience", [exp, "both"]).order("created_at", { ascending: false }).limit(1)).data?.[0] ?? null);
export const getTestimonials = cache(async (exp: "customer" | "student") => (await publicClient().from("testimonials").select("*").match(active).in("experience", [exp, "both"]).order("created_at", { ascending: false }).limit(6)).data ?? []);
export const getAnnouncements = cache(async (year?: string | null) => {
  const q = publicClient().from("announcements").select("*").match(active).order("created_at", { ascending: false }).limit(3);
  return (await (year && uuid.test(year) ? q.or(`year_id.is.null,year_id.eq.${year}`) : q.is("year_id", null))).data ?? [];
});
