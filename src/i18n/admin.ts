import { admin } from "./messages/admin";
import { errorText, getT, translator, type Locale } from "./index";

export type AdminKey = keyof typeof admin;
export const getA = (l: Locale) => translator(admin, l);
export type A = ReturnType<typeof getA>;
export function adminError(l: Locale, e: { code: string; detail?: string } | null | undefined) {
  if (!e) return "";
  const k = `err.${e.code}`;
  return k in admin ? getA(l)(k as AdminKey) : errorText(getT(l), e);
}
