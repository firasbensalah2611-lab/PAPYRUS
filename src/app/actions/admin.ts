"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { isLocale } from "@/i18n";
import { columns, resource } from "@/lib/admin/resources";
import { getStaff, PERMS, type Staff } from "@/lib/auth";
import type { Database, Json } from "@/lib/database.types";
import { env } from "@/lib/env";
import { parseMoney, slugify } from "@/lib/format";
import { dispatch } from "@/lib/notify";
import { dbError, fail, ok, type Result } from "@/lib/result";
import { serviceClient, userClient } from "@/lib/supabase/server";

type Loose = { from(t: string): ReturnType<Awaited<ReturnType<typeof userClient>>["from"]> };
const refresh = () => revalidatePath("/", "layout");
const audit = async (s: Staff, action: string, entity: string, id: string, shop: string | null, data: Json = null) => {
  const { error } = await serviceClient().from("audit_logs").insert({ staff_id: s.user_id, staff_name: s.full_name, action, entity, entity_id: id, shop_id: shop, data });
  if (error) console.error("audit", error.message);
};

// ───────── operations whose rules live in the database ─────────
const operations = ["set_order_status", "set_order_eta", "add_order_note", "set_quote", "record_payment", "collect_order", "change_pickup", "adjust_stock", "transfer_stock", "pos_sale", "open_register", "close_register", "add_expense", "resend_notification"] as const;
export type Operation = (typeof operations)[number];
const notifying = new Set<string>(["set_order_status", "set_quote", "resend_notification"]);
/** Runs as the signed-in person: the database checks role, shop and permission on every call. */
export async function operate(name: Operation, args: Record<string, unknown>): Promise<Result<Json>> {
  if (!operations.includes(name) || !(await getStaff())) return fail("FORBIDDEN");
  const { data, error } = await (await userClient()).rpc(name as "collect_order", args as never);
  if (error) return dbError(error);
  if (notifying.has(name)) after(() => dispatch());
  refresh();
  return ok((data ?? null) as Json);
}
export async function sendWaiting(): Promise<Result<{ sent: number; failed: number; awaiting_config: number }>> {
  const s = await getStaff();
  if (!s?.isOwner) return fail("FORBIDDEN");
  // Messages parked for missing setup get another chance once the owner has added it.
  if (env.email || env.whatsapp) {
    const ch = [env.email && "email", env.whatsapp && "whatsapp"].filter((x): x is string => !!x);
    await serviceClient().from("notifications").update({ status: "queued", next_attempt_at: new Date().toISOString() }).eq("status", "awaiting_config").in("channel", ch);
  }
  const r = await dispatch(50);
  refresh();
  return ok(r);
}

// ───────── simple records, described in lib/admin/resources.ts ─────────
const tunis = (v: string) => { const d = new Date(`${v}:00+01:00`); return Number.isNaN(d.getTime()) ? undefined : d.toISOString(); };
export async function saveRecord(name: string, key: string | null, values: Record<string, unknown>): Promise<Result> {
  const r = resource(name), s = await getStaff();
  if (!r || !s || !(r.owner ? s.isOwner : s.can("catalog"))) return fail("FORBIDDEN");
  if (!key && r.canAdd === false) return fail("FORBIDDEN");
  const row: Record<string, unknown> = {};
  for (const f of r.fields) for (const c of columns(f)) {
    if (key && f.fixed) continue;
    const raw = values[c.key], text = String(raw ?? "").trim();
    if (f.type === "bool") { row[c.key] = raw === true || raw === "on"; continue; }
    if (!text) {
      if (c.required) return fail("INVALID", c.key.replace(/_m$/, ""));
      if (f.type === "slug") { if (!key) row[c.key] = `${slugify(String(values.name_fr ?? "")) || "x"}${name === "shops" || name === "print_options" ? "" : `-${randomUUID().slice(0, 4)}`}`; continue; }
      if (key || !["int", "money", "datetime"].includes(f.type)) row[c.key] = f.type === "int" && ["sort", "min_qty"].includes(f.name) ? (f.name === "sort" ? 0 : 1) : c.key === "base_m" ? 0 : f.name === "starts_at" ? new Date().toISOString() : (name === "content_pages" ? "" : null);
      else if (name === "print_options" && f.type === "money") row[c.key] = null;
      continue;
    }
    if (f.type === "money") { const m = parseMoney(text); if (m === null) return fail("BAD_AMOUNT"); row[c.key] = m; }
    else if (f.type === "int") { if (!/^\d{1,9}$/.test(text)) return fail("INVALID", f.name); row[c.key] = Number(text); }
    else if (f.type === "float") { const n = Number(text.replace(",", ".")); if (!Number.isFinite(n)) return fail("INVALID", f.name); row[c.key] = n; }
    else if (f.type === "datetime") { const d = tunis(text); if (!d) return fail("INVALID", f.name); row[c.key] = d; }
    else if (f.type === "slug") { const x = slugify(text); if (!x) return fail("INVALID", f.name); row[c.key] = x; }
    else if (f.type === "promo") { const v = values.kind === "percent" ? (/^\d{1,3}$/.test(text) ? Number(text) : null) : parseMoney(text); if (!v) return fail("BAD_AMOUNT"); row[c.key] = v; }
    else row[c.key] = text.slice(0, 20000);
  }
  if (name === "promotions") { if (row.scope !== "category") row.category_id = null; else if (!row.category_id) return fail("INVALID", "category"); if (row.scope !== "product") row.product_id = null; else if (!row.product_id) return fail("INVALID", "product"); }
  const sb = (await userClient()) as unknown as Loose, keys = r.keys ?? ["id"];
  if (key) {
    const parts = key.split("~");
    let q = sb.from(r.table).update(row as never);
    keys.forEach((k, i) => { q = q.eq(k as never, parts[i] as never); });
    const { data, error } = await q.select();
    if (error) return dbError(error);
    if (!data?.length) return fail("FORBIDDEN");
  } else {
    const { data, error } = await sb.from(r.table).insert(row as never).select();
    if (error) return dbError(error);
    if (name === "print_services" && data?.[0]) { // offered at every shop until the owner says otherwise
      const u = await userClient(), { data: shops } = await u.from("shops").select("id");
      await u.from("shop_services").insert((shops ?? []).map((x) => ({ shop_id: x.id, service_id: (data[0] as unknown as { id: string }).id })));
    }
  }
  refresh();
  return ok(undefined);
}
export async function deleteRecord(name: string, key: string): Promise<Result> {
  const r = resource(name), s = await getStaff();
  if (!r || r.canDelete === false || !s || !(r.owner ? s.isOwner : s.can("catalog"))) return fail("FORBIDDEN");
  const { data, error } = await ((await userClient()) as unknown as Loose).from(r.table).delete().eq("id" as never, key as never).select();
  if (error) return dbError(error);
  if (!data?.length) return fail("FORBIDDEN");
  refresh();
  return ok(undefined);
}
export async function setServiceShops(service: string, shops: string[]): Promise<Result> {
  if (!(await getStaff())?.isOwner) return fail("FORBIDDEN");
  const sb = await userClient(), { error } = await sb.from("shop_services").delete().eq("service_id", service);
  if (error) return dbError(error);
  if (shops.length) { const { error: e } = await sb.from("shop_services").insert(shops.map((shop_id) => ({ shop_id, service_id: service }))); if (e) return dbError(e); }
  refresh();
  return ok(undefined);
}
const settingRules: Record<string, z.ZodType> = {
  business: z.object({ name: z.string().trim().min(1).max(60), tagline_fr: z.string().max(200), tagline_ar: z.string().max(200), tagline_en: z.string().max(200), email: z.union([z.literal(""), z.email()]), phone: z.string().max(40), whatsapp: z.string().max(40), logo: z.string().max(200), facebook: z.union([z.literal(""), z.url({ protocol: /^https$/ })]), instagram: z.union([z.literal(""), z.url({ protocol: /^https$/ })]) }),
  languages: z.array(z.enum(["fr", "ar", "en"])).min(1), hero_customer: z.record(z.string(), z.string().max(300)), hero_student: z.record(z.string(), z.string().max(300)),
  manual_print_price: z.boolean(), upload_max_mb: z.number().int().min(1).max(50), upload_max_files: z.number().int().min(1).max(20), document_retention_days: z.number().int().min(1).max(365), low_stock_default: z.number().int().min(0).max(1000),
  analytics: z.object({ plausible_domain: z.string().regex(/^([a-z0-9-]+(\.[a-z0-9-]+)+)?$/) }), faculty_logo: z.object({ show: z.boolean(), path: z.string().max(200) }),
};
export async function saveSettings(values: Record<string, unknown>): Promise<Result> {
  if (!(await getStaff())?.isOwner) return fail("FORBIDDEN");
  const rows: { key: string; value: Json }[] = [];
  for (const [key, v] of Object.entries(values)) {
    const p = Object.hasOwn(settingRules, key) ? settingRules[key].safeParse(v) : null;
    if (!p?.success) return fail("INVALID", String(p?.error?.issues[0]?.path.join(" ") || key));
    rows.push({ key, value: p.data as Json });
  }
  const sb = await userClient();
  for (const r of rows) { const { error } = await sb.from("settings").update({ value: r.value! }).eq("key", r.key); if (error) return dbError(error); }
  refresh();
  return ok(undefined);
}

// ───────── photos ─────────
export async function uploadImage(form: FormData): Promise<Result<string>> {
  const s = await getStaff(), file = form.get("file");
  if (!s || !(s.isOwner || s.can("catalog"))) return fail("FORBIDDEN");
  if (!(file instanceof File) || file.size > 5 * 1048576) return fail("BAD_IMAGE");
  const b = new Uint8Array(await file.arrayBuffer()), at = (i: number, ...x: number[]) => x.every((v, k) => b[i + k] === v);
  const type = at(0, 0xff, 0xd8, 0xff) ? "jpeg" : at(0, 0x89, 0x50, 0x4e, 0x47) ? "png" : at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50) ? "webp" : null;
  if (!type) return fail("BAD_IMAGE");
  const path = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${type === "jpeg" ? "jpg" : type}`;
  const { error } = await serviceClient().storage.from("media").upload(path, b, { contentType: `image/${type}`, cacheControl: "31536000" });
  if (error) { console.error("image upload", error.message); return fail("UPLOAD_FAILED"); }
  return ok(path);
}

// ───────── products ─────────
const money = z.string().trim().transform((v, c) => { if (!v) return null; const m = parseMoney(v); if (m === null) c.addIssue({ code: "custom", message: "BAD_AMOUNT" }); return m; });
const text = z.string().trim().max(5000).transform((v) => v || null), id = z.union([z.uuid(), z.literal("")]).transform((v) => v || null);
const product = z.object({
  department: z.enum(["academic", "general"]), name_fr: z.string().trim().min(1, "NAME_REQUIRED").max(200), name_ar: text, name_en: text, desc_fr: text, desc_ar: text, desc_en: text,
  price: money, cost: money, sku: z.string().trim().max(60), barcode: text, category_id: id, university_id: id, year_id: id, subject_id: id, is_package: z.boolean(), package_tier: z.union([z.enum(["basic", "practice", "exam", "complete"]), z.literal("")]).transform((v) => v || null),
  available: z.boolean(), reservable: z.boolean(), featured: z.boolean(), low_stock: z.union([z.literal(""), z.string().regex(/^\d{1,6}$/)]).transform((v) => (v === "" ? null : Number(v))),
  images: z.array(z.string().max(200)).max(8), contents: z.array(z.object({ id: z.uuid(), q: z.number().int().min(1).max(100) })).max(60), stock: z.record(z.uuid(), z.string()),
});
type Row = Database["public"]["Tables"]["products"]["Insert"];
const newSlug = (n: string) => `${slugify(n) || "produit"}-${randomUUID().slice(0, 5)}`, newSku = () => `PAP-${randomUUID().slice(0, 8).toUpperCase()}`;
export async function saveProduct(pid: string | null, input: unknown): Promise<Result<string>> {
  const s = await getStaff();
  if (!s?.can("catalog")) return fail("FORBIDDEN");
  const p = product.safeParse(input);
  if (!p.success) { const i = p.error.issues[0]; return /^[A-Z_]+$/.test(i.message) ? fail(i.message) : fail("INVALID", String(i.path[0])); }
  const { price, cost, images, contents, stock, sku, ...d } = p.data;
  if (price === null) return fail("PRICE_REQUIRED");
  if (d.is_package && !contents.length) return fail("INVALID", "package");
  const sb = await userClient(), row: Row = { ...d, price_m: price, sku: sku || newSku(), slug: "" };
  let pk = pid;
  if (pid) {
    const { slug: _, ...change } = row; void _;
    if (!sku) delete (change as Partial<Row>).sku;
    const { data, error } = await sb.from("products").update(change).eq("id", pid).select("id");
    if (error) return dbError(error);
    if (!data.length) return fail("FORBIDDEN");
  } else {
    const { data, error } = await sb.from("products").insert({ ...row, slug: newSlug(d.name_fr) }).select("id").single();
    if (error) return dbError(error);
    pk = data.id;
  }
  const errs = [
    d.is_package ? null : cost === null ? (await sb.from("product_costs").delete().eq("product_id", pk!)).error : (await sb.from("product_costs").upsert({ product_id: pk!, cost_m: cost })).error,
    (await sb.from("product_images").delete().eq("product_id", pk!)).error,
    images.length ? (await sb.from("product_images").insert(images.map((path, sort) => ({ product_id: pk!, path, sort })))).error : null,
    d.is_package || pid ? (await sb.from("package_items").delete().eq("package_id", pk!)).error : null,
    d.is_package ? (await sb.from("package_items").insert(contents.map((c) => ({ package_id: pk!, product_id: c.id, qty: c.q })))).error : null,
  ].filter((e) => e !== null);
  if (errs[0]) return dbError(errs[0]);
  if (!pid && !d.is_package) for (const [shop, q] of Object.entries(stock)) if (/^[1-9]\d{0,5}$/.test(q.trim())) {
    const { error } = await sb.rpc("adjust_stock", { p_product: pk!, p_shop: shop, p_kind: "add", p_qty: Number(q) });
    if (error) return dbError(error);
  }
  refresh();
  return ok(pk!);
}
export async function productAction(pid: string, action: "duplicate" | "archive" | "unarchive" | "delete"): Promise<Result<string | null>> {
  if (!(await getStaff())?.can("catalog")) return fail("FORBIDDEN");
  const sb = await userClient();
  if (action === "delete") {
    const { data, error } = await sb.from("products").delete().eq("id", pid).select("id"); // refused by the database once it has been sold or moved
    if (error) return dbError(error);
    if (!data.length) return fail("FORBIDDEN");
  } else if (action !== "duplicate") {
    const { error } = await sb.from("products").update({ archived: action === "archive" }).eq("id", pid);
    if (error) return dbError(error);
  } else {
    const [{ data: p }, { data: c }, { data: im }, { data: k }] = await Promise.all([sb.from("products").select("*").eq("id", pid).single(), sb.from("product_costs").select("cost_m").eq("product_id", pid).maybeSingle(), sb.from("product_images").select("path, sort").eq("product_id", pid), sb.from("package_items").select("product_id, qty").eq("package_id", pid)]);
    if (!p) return fail("FORBIDDEN");
    const { id: _i, search: _s, created_at: _c, updated_at: _u, sold_count: _n, ...rest } = p; void [_i, _s, _c, _u, _n];
    const { data: n, error } = await sb.from("products").insert({ ...rest, name_fr: `${p.name_fr} (2)`, sku: newSku(), barcode: null, slug: newSlug(p.name_fr), available: false, archived: false }).select("id").single();
    if (error) return dbError(error);
    if (c) await sb.from("product_costs").insert({ product_id: n.id, cost_m: c.cost_m });
    if (im?.length) await sb.from("product_images").insert(im.map((x) => ({ ...x, product_id: n.id })));
    if (k?.length) await sb.from("package_items").insert(k.map((x) => ({ ...x, package_id: n.id })));
    refresh();
    return ok(n.id);
  }
  refresh();
  return ok(null);
}
/** Small RFC 4180 reader; accepts commas or the semicolons French Excel writes. */
function parseCsv(src: string) {
  const s = src.replace(/^\uFEFF/, ""), sep = (s.split("\n")[0].match(/;/g)?.length ?? 0) > (s.split("\n")[0].match(/,/g)?.length ?? 0) ? ";" : ",", rows: string[][] = [[""]];
  let q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i], row = rows[rows.length - 1];
    if (q) { if (c === '"' && s[i + 1] === '"') { row[row.length - 1] += '"'; i++; } else if (c === '"') q = false; else row[row.length - 1] += c; }
    else if (c === '"') q = true; else if (c === sep) row.push(""); else if (c === "\n") rows.push([""]); else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}
export async function importProducts(department: "academic" | "general", csv: string): Promise<Result<{ n: number; bad: number[] }>> {
  if (!(await getStaff())?.can("catalog")) return fail("FORBIDDEN");
  if (typeof csv !== "string" || csv.length > 900_000 || !["academic", "general"].includes(department)) return fail("INVALID", "CSV");
  const [head, ...rows] = parseCsv(csv), col = (head ?? []).map((h) => h.trim().toLowerCase());
  if (!col.includes("name_fr") || !col.includes("price")) return fail("INVALID", "name_fr, price");
  const sb = await userClient(), { data: cats } = await sb.from("categories").select("id, slug, name_fr").eq("department", department), bad: number[] = [];
  let n = 0;
  for (const [i, r] of rows.slice(0, 1000).entries()) {
    const v = (k: string) => (r[col.indexOf(k)] ?? "").trim(), price = parseMoney(v("price")), cost = v("cost") ? parseMoney(v("cost")) : null, name = v("name_fr");
    if (!name || price === null || (v("cost") && cost === null)) { bad.push(i + 2); continue; }
    const cat = cats?.find((c) => c.slug === v("category") || c.name_fr.toLowerCase() === v("category").toLowerCase()), sku = v("sku");
    const row = { department, name_fr: name.slice(0, 200), name_ar: v("name_ar") || null, name_en: v("name_en") || null, price_m: price, barcode: v("barcode") || null, category_id: cat?.id ?? null };
    const { data: old } = sku ? await sb.from("products").select("id, department").eq("sku", sku).maybeSingle() : { data: null };
    if (old && old.department !== department) { bad.push(i + 2); continue; }
    const { data, error } = old ? await sb.from("products").update(row).eq("id", old.id).select("id").single() : await sb.from("products").insert({ ...row, sku: sku || newSku(), slug: newSlug(name) }).select("id").single();
    if (error) { bad.push(i + 2); continue; }
    if (cost !== null) await sb.from("product_costs").upsert({ product_id: data.id, cost_m: cost });
    n++;
  }
  refresh();
  return ok({ n, bad });
}
export type Pick = { id: string; name_fr: string; name_ar: string | null; name_en: string | null; sku: string; barcode: string | null; price_m: number; is_package: boolean; stock: Record<string, number> };
export async function findProducts(q: string): Promise<Pick[]> {
  if (!(await getStaff())) return [];
  const s = q.replace(/["\\]/g, "").trim().slice(0, 80);
  if (!s) return [];
  const sb = await userClient(), cols = "id, name_fr, name_ar, name_en, sku, barcode, price_m, is_package, inventory(shop_id, on_hand, reserved)";
  const exact = await sb.from("products").select(cols).eq("archived", false).or(`barcode.eq."${s}",sku.eq."${s.toUpperCase()}"`).limit(1);
  let like = sb.from("products").select(cols).eq("archived", false);
  for (const w of s.toLowerCase().split(/\s+/)) like = like.ilike("search", `%${w.replace(/[%_]/g, "\\$&")}%`);
  const rows = exact.data?.length ? exact.data : (await like.order("name_fr").limit(12)).data ?? [], packs = rows.filter((r) => r.is_package).map((r) => r.id);
  const { data: st } = packs.length ? await sb.from("catalog").select("id, stock").in("id", packs) : { data: [] }; // a package's stock comes from its contents
  return rows.map(({ inventory, ...r }) => ({ ...r, stock: r.is_package ? ((st?.find((x) => x.id === r.id)?.stock ?? {}) as Record<string, number>) : Object.fromEntries(inventory.map((i) => [i.shop_id, i.on_hand - i.reserved])) }));
}

// ───────── team ─────────
const member = z.object({ name: z.string().trim().min(2, "NAME_REQUIRED").max(120), role: z.enum(["owner", "manager", "employee"]), shop: z.union([z.uuid(), z.literal("")]), permissions: z.array(z.enum(PERMS as [string, ...string[]])), active: z.boolean() });
const link = async (type: "invite" | "recovery", email: string, l: string) => {
  const { data, error } = await serviceClient().auth.admin.generateLink({ type, email });
  return error ? { error } : { user: data.user, url: `${env.siteUrl}/${isLocale(l) ? l : "fr"}/auth/confirm?token_hash=${data.properties.hashed_token}&type=${type}` };
};
export async function addStaff(input: Record<string, unknown>, l: string): Promise<Result<string>> {
  const me = await getStaff();
  if (!me?.isOwner) return fail("FORBIDDEN");
  const p = member.extend({ email: z.email({ error: "EMAIL_REQUIRED" }).trim().toLowerCase() }).safeParse({ ...input, active: true });
  if (!p.success) return fail(/^[A-Z_]+$/.test(p.error.issues[0].message) ? p.error.issues[0].message : "INVALID", String(p.error.issues[0].path[0]));
  if (p.data.role !== "owner" && !p.data.shop) return fail("SHOP_REQUIRED");
  const r = await link("invite", p.data.email, l);
  if (r.error) return fail(r.error.code === "email_exists" ? "EMAIL_EXISTS" : "GENERIC");
  const { error } = await serviceClient().from("staff").insert({ user_id: r.user!.id, full_name: p.data.name, email: p.data.email, role: p.data.role, shop_id: p.data.shop || null, permissions: p.data.permissions });
  if (error) { await serviceClient().auth.admin.deleteUser(r.user!.id); return dbError(error); }
  await audit(me, "invite", "staff", r.user!.id, p.data.shop || null, { email: p.data.email, role: p.data.role });
  refresh();
  return ok(r.url!);
}
export async function saveStaff(uid: string, input: Record<string, unknown>): Promise<Result> {
  const me = await getStaff();
  if (!me?.isOwner) return fail("FORBIDDEN");
  const p = member.safeParse(input);
  if (!p.success) return fail(/^[A-Z_]+$/.test(p.error.issues[0].message) ? p.error.issues[0].message : "INVALID", String(p.error.issues[0].path[0]));
  if (p.data.role !== "owner" && !p.data.shop) return fail("SHOP_REQUIRED");
  const sb = serviceClient();
  if (p.data.role !== "owner" || !p.data.active) {
    const { count } = await sb.from("staff").select("user_id", { count: "exact", head: true }).eq("role", "owner").eq("active", true).neq("user_id", uid);
    if (!count) return fail("LAST_OWNER");
  }
  const { error } = await sb.from("staff").update({ full_name: p.data.name, role: p.data.role, shop_id: p.data.shop || null, permissions: p.data.permissions, active: p.data.active }).eq("user_id", uid);
  if (error) return dbError(error);
  await sb.auth.admin.updateUserById(uid, { ban_duration: p.data.active ? "none" : "876000h" });
  await audit(me, "update_access", "staff", uid, p.data.shop || null, { role: p.data.role, permissions: p.data.permissions, active: p.data.active });
  refresh();
  return ok(undefined);
}
export async function staffLink(uid: string, l: string): Promise<Result<string>> {
  const me = await getStaff();
  if (!me?.isOwner) return fail("FORBIDDEN");
  const { data } = await serviceClient().from("staff").select("email, shop_id").eq("user_id", uid).maybeSingle();
  if (!data) return fail("FORBIDDEN");
  const r = await link("recovery", data.email, l);
  if (r.error) return fail("GENERIC");
  await audit(me, "access_link", "staff", uid, data.shop_id);
  return ok(r.url!);
}

// ───────── customer files ─────────
const visibleDoc = async (docId: string) => {
  const find = (sb: Awaited<ReturnType<typeof userClient>>) => sb.from("uploaded_documents").select("id, path, filename, status, orders(ref, shop_id)").eq("id", docId), { data } = await find(await userClient()).maybeSingle();
  // A file without an order belongs to no shop, so the row rules hide it. Only the owner may reach it.
  return data ?? ((await getStaff())?.isOwner ? (await find(serviceClient()).is("order_id", null).maybeSingle()).data : null);
};
/** A link that works for five minutes, after checking this person may see this order's files. */
export async function documentLink(docId: string, inline = false): Promise<Result<string>> {
  const s = await getStaff(), d = s && (await visibleDoc(docId));
  if (!d || d.status !== "valid") return fail("FORBIDDEN");
  const { data, error } = await serviceClient().storage.from("documents").createSignedUrl(d.path, 300, inline ? {} : { download: d.filename });
  if (error) return fail("DOCUMENT_MISSING");
  await audit(s, "open_file", "uploaded_documents", d.orders?.ref ?? d.id, d.orders?.shop_id ?? null, { file: d.filename });
  return ok(data.signedUrl);
}
/** The owner's answer about a file that probably belongs to an order. "undo" takes back an earlier yes. */
export async function settleFile(docId: string, answer: "yes" | "no" | "undo"): Promise<Result> {
  const s = await getStaff();
  if (!s?.isOwner) return fail("FORBIDDEN");
  const sb = serviceClient(), { data: d } = await sb.from("uploaded_documents").select("id, filename, order_id, suggested_order").eq("id", docId).eq("status", "valid").maybeSingle();
  if (!d?.suggested_order || (answer === "undo" ? d.order_id !== d.suggested_order : d.order_id !== null)) return fail("DOCUMENT_MISSING");
  const { data: o } = await sb.from("orders").select("id, ref, shop_id").eq("id", d.suggested_order).maybeSingle();
  if (!o) return fail("DOCUMENT_MISSING");
  const { error } = await sb.from("uploaded_documents").update(answer === "yes" ? { order_id: o.id } : answer === "undo" ? { order_id: null } : { suggested_order: null }).eq("id", d.id);
  if (error) return dbError(error);
  await audit(s, `file_match_${answer}`, "uploaded_documents", o.ref, o.shop_id, { file: d.filename });
  refresh();
  return ok(undefined);
}
export async function deleteDocument(docId: string): Promise<Result> {
  const s = await getStaff(), d = s && (await visibleDoc(docId));
  if (!s || !d || !(s.isOwner || s.role === "manager")) return fail("FORBIDDEN");
  const sb = serviceClient(), { error } = await sb.storage.from("documents").remove([d.path]);
  if (error) return fail("GENERIC");
  await sb.from("uploaded_documents").update({ status: "deleted", deleted_at: new Date().toISOString() }).eq("id", d.id);
  await audit(s, "delete_file", "uploaded_documents", d.orders?.ref ?? d.id, d.orders?.shop_id ?? null, { file: d.filename });
  refresh();
  return ok(undefined);
}
export async function setHandled(messageId: string, handled: boolean): Promise<Result> {
  const { data, error } = await (await userClient()).from("contact_messages").update({ handled }).eq("id", messageId).select("id");
  if (error) return dbError(error);
  if (!data.length) return fail("FORBIDDEN");
  refresh();
  return ok(undefined);
}
export async function deleteExpense(expenseId: string): Promise<Result> {
  const { data, error } = await (await userClient()).from("expenses").delete().eq("id", expenseId).select("id"); // owner only, and never one taken from a register
  if (error) return dbError(error);
  if (!data.length) return fail("FORBIDDEN");
  refresh();
  return ok(undefined);
}
