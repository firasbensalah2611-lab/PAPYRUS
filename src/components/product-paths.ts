import type { Locale } from "@/i18n";
import type { Product } from "@/lib/data";

const generalArt = new Set(["cahiers", "stylos", "calculatrices", "classement", "cles-usb", "telephonie", "chargeurs", "cadeaux"]);
export const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Drawn cover shown until the owner uploads a photo. */
export const artFor = (p: Pick<Product, "department" | "category_slug" | "id" | "is_package">) =>
  p.department === "academic" ? (p.is_package ? "pack" : `s-${hash(p.id) % 5}`) : `p-${generalArt.has(p.category_slug ?? "") ? p.category_slug : "general"}`;
export const productHref = (l: Locale, p: Pick<Product, "department" | "slug">) => `/${l}/${p.department === "academic" ? "student/product" : "shop"}/${p.slug}`;
