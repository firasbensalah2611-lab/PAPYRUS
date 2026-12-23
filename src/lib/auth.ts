import "server-only";
import { cache } from "react";
import { userClient } from "./supabase/server";

export type Perm = "orders" | "payments" | "pos" | "inventory" | "discounts" | "catalog" | "reports" | "expenses";
export const PERMS: Perm[] = ["orders", "payments", "pos", "inventory", "discounts", "catalog", "reports", "expenses"];

export const getUser = cache(async () => {
  const sb = await userClient();
  const { data } = await sb.auth.getUser();
  return data.user;
});
export const getStudent = cache(async () => {
  const u = await getUser();
  if (!u) return null;
  const { data } = await (await userClient()).from("students").select("*, academic_years(name_fr,name_ar,name_en,number), universities(name_fr,name_ar,name_en)").eq("user_id", u.id).maybeSingle();
  return data ? { ...data, email: u.email ?? "" } : null;
});
export const getStaff = cache(async () => {
  const u = await getUser();
  if (!u) return null;
  const { data } = await (await userClient()).from("staff").select("*").eq("user_id", u.id).eq("active", true).maybeSingle();
  if (!data) return null;
  const manager: Perm[] = ["orders", "payments", "pos", "inventory", "discounts", "reports", "expenses"];
  // Mirrors app.staff_can in the database, which is what actually enforces it.
  const can = (p: Perm) => data.role === "owner" || data.permissions.includes(p) || (data.role === "manager" && manager.includes(p));
  return { ...data, can, isOwner: data.role === "owner" };
});
export type Staff = NonNullable<Awaited<ReturnType<typeof getStaff>>>;
