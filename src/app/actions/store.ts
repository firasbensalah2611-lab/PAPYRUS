"use server";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { locales } from "@/i18n";
import { allow, allowShared, grantOrder, hasOrderGrant, uploadSession } from "@/lib/access";
import { getStudent, getUser } from "@/lib/auth";
import { getProducts, getSettings, type Product } from "@/lib/data";
import type { Json } from "@/lib/database.types";
import { dispatch } from "@/lib/notify";
import { checkPdf } from "@/lib/pdf";
import { normPhone } from "@/lib/phone";
import { dbError, fail, ok, type Result } from "@/lib/result";
import { publicClient, serviceClient, userClient } from "@/lib/supabase/server";

const lines = z.array(z.object({ id: z.uuid(), q: z.number().int().min(1).max(1000) })).min(1).max(60);
export type CartInfo = { items: { p: Product; q: number; unit_m: number; discount_m: number }[]; missing: string[]; student: boolean };

export async function cartInfo(input: unknown): Promise<Result<CartInfo>> {
  const p = lines.safeParse(input);
  if (!p.success) return fail("EMPTY_CART");
  const student = !!(await getStudent());
  const [{ items }, { data: prices, error }] = await Promise.all([
    getProducts({ ids: p.data.map((x) => x.id), limit: 60 }),
    serviceClient().rpc("price_cart", { p_items: p.data.map((x) => ({ product_id: x.id, qty: x.q })), p_student: student }),
  ]);
  if (error) return dbError(error);
  const out: CartInfo = { items: [], missing: [], student };
  for (const x of p.data) {
    const prod = items.find((i) => i.id === x.id), pr = prices.find((i) => i.id === x.id);
    if (prod && pr) out.items.push({ p: prod, q: x.q, unit_m: pr.unit_m, discount_m: pr.discount_m });
    else out.missing.push(x.id);
  }
  return ok(out);
}

const who = z.object({
  shop: z.uuid({ error: "SHOP_REQUIRED" }), name: z.string({ error: "NAME_REQUIRED" }).trim().min(2, "NAME_REQUIRED").max(120, "NAME_REQUIRED"),
  phone: z.string({ error: "PHONE_REQUIRED" }).trim().min(8, "PHONE_REQUIRED").max(30, "PHONE_REQUIRED"),
  email: z.union([z.literal(""), z.email({ error: "EMAIL_REQUIRED" })], { error: "EMAIL_REQUIRED" }), whatsapp: z.boolean(), note: z.string().max(2000),
  agree: z.literal(true, { error: "AGREE_REQUIRED" }), locale: z.enum(locales), key: z.uuid(),
});
const printing = z.object({
  service: z.uuid(), docs: z.array(z.uuid()).max(20), wantQuote: z.boolean(), noFile: z.boolean(),
  config: z.object({
    format: z.string().max(40).optional(), paper: z.string().max(40).optional(), quality: z.string().max(40).optional(), color: z.string().max(40).optional(), sides: z.string().max(40).optional(), binding: z.string().max(40).optional(),
    finishing: z.array(z.string().max(40)).max(10), copies: z.number({ error: "BAD_PRINT_OPTIONS" }).int().min(1, "BAD_PRINT_OPTIONS").max(5000, "BAD_PRINT_OPTIONS"), pages: z.number({ error: "BAD_PRINT_OPTIONS" }).int().min(1, "BAD_PRINT_OPTIONS").max(5000, "BAD_PRINT_OPTIONS"),
  }),
});
async function place(w: z.infer<typeof who>, extra: Record<string, unknown>): Promise<Result<string>> {
  if (!(await allowShared("order")) || !(await allow("order-phone", 12, 3600, `phone:${normPhone(w.phone)}`))) return fail("RATE_LIMIT");
  const student = await getStudent();
  const { data, error } = await serviceClient().rpc("place_order", {
    p: { shop_id: w.shop, user_id: student?.user_id ?? null, full_name: w.name, phone: w.phone, email: w.email || student?.email || null, locale: w.locale, whatsapp_consent: w.whatsapp, note: w.note, idempotency_key: w.key, ...extra } as Json,
  });
  if (error) return dbError(error);
  const o = data as { id: string; ref: string };
  await grantOrder(o.id);
  after(() => dispatch());
  return ok(o.ref);
}
const code = (e: z.ZodError) => { const m = e.issues[0]?.message ?? ""; return /^[A-Z_]+$/.test(m) ? fail(m) : fail("INVALID", String(e.issues[0]?.path.at(-1) ?? "")); };

export async function reserve(input: unknown): Promise<Result<string>> {
  const p = who.extend({ items: lines }).safeParse(input);
  if (!p.success) return code(p.error);
  return place(p.data, { items: p.data.items.map((x) => ({ product_id: x.id, qty: x.q })) });
}
export async function requestPrint(input: unknown): Promise<Result<string>> {
  const p = who.extend({ print: printing }).safeParse(input);
  if (!p.success) return code(p.error);
  const { service, docs, wantQuote, noFile, config } = p.data.print;
  // An order never leaves without its file unless the customer said so.
  if (!docs.length && !noFile) {
    const { data } = await publicClient().from("print_services").select("mode").eq("id", service).maybeSingle();
    if (data?.mode !== "quote") return fail("FILE_REQUIRED");
  }
  return place(p.data, { print: { service_id: service, config, document_ids: docs, session_hash: await uploadSession(false), want_quote: wantQuote } });
}
export type Estimate = { quote: boolean; total_m: number | null; pages: number; sheets: number; copies: number };
export async function estimate(input: unknown): Promise<Result<Estimate>> {
  const p = printing.pick({ service: true, config: true }).extend({ pages: z.array(z.number().int().min(1).max(5000)).min(1).max(20) }).safeParse(input);
  if (!p.success) return fail("BAD_PRINT_OPTIONS");
  const { data, error } = await publicClient().rpc("print_estimate", { p_service: p.data.service, p_config: p.data.config as Json, p_pages: p.data.pages });
  return error ? dbError(error) : ok(data as Estimate);
}

// ───────── PDF uploads: browser to private storage, then checked here ─────────
export async function startUpload(input: { name: string; size: number }): Promise<Result<{ id: string; url: string }>> {
  const p = z.object({ name: z.string().min(1).max(300), size: z.number().int().positive() }).safeParse(input);
  if (!p.success) return fail("UPLOAD_FAILED");
  const { upload_max_mb } = await getSettings();
  if (p.data.size > upload_max_mb * 1048576) return fail("TOO_BIG");
  if (!(await allowShared("upload"))) return fail("RATE_LIMIT");
  const sb = serviceClient(), id = randomUUID(), path = `${new Date().toISOString().slice(0, 7)}/${id}.pdf`;
  const { error } = await sb.from("uploaded_documents").insert({ id, session_hash: (await uploadSession(true))!, path, filename: p.data.name.replace(/[\u0000-\u001f\\/]/g, "_").slice(-150), user_id: (await getUser())?.id ?? null });
  if (error) return dbError(error);
  const { data, error: e } = await sb.storage.from("documents").createSignedUploadUrl(path);
  if (e) { console.error("signed upload", e.message); return fail("UPLOAD_FAILED"); }
  return ok({ id, url: data.signedUrl });
}
async function ownDoc(id: string) {
  const s = await uploadSession(false);
  if (!s || !z.uuid().safeParse(id).success) return null;
  return (await serviceClient().from("uploaded_documents").select("*").eq("id", id).eq("session_hash", s).is("order_id", null).maybeSingle()).data;
}
/** Which of these files, sent earlier from this browser, can still go with an order. */
export async function keptUploads(ids: unknown): Promise<{ id: string; name: string; pages: number }[]> {
  const p = z.array(z.uuid()).max(20).safeParse(ids);
  if (!p.success) return [];
  return (await Promise.all(p.data.map(ownDoc))).flatMap((d) => (d?.status === "valid" && d.pages ? [{ id: d.id, name: d.filename, pages: d.pages }] : []));
}
export async function finishUpload(id: string): Promise<Result<{ pages: number }>> {
  const d = await ownDoc(id);
  if (!d || d.status !== "pending") return fail("DOCUMENT_MISSING");
  const sb = serviceClient(), { upload_max_mb } = await getSettings();
  const { data: file } = await sb.storage.from("documents").download(d.path);
  if (!file) return fail("UPLOAD_FAILED");
  const r = await checkPdf(new Uint8Array(await file.arrayBuffer()), upload_max_mb * 1048576);
  if (!r.ok) {
    await sb.storage.from("documents").remove([d.path]);
    await sb.from("uploaded_documents").delete().eq("id", d.id);
    return fail(r.code);
  }
  const { error } = await sb.from("uploaded_documents").update({ status: "valid", pages: r.pages, size_bytes: file.size }).eq("id", d.id);
  return error ? dbError(error) : ok({ pages: r.pages });
}
export async function removeUpload(id: string): Promise<Result> {
  const d = await ownDoc(id);
  if (d) { await serviceClient().storage.from("documents").remove([d.path]); await serviceClient().from("uploaded_documents").delete().eq("id", d.id); }
  return ok(undefined);
}

// ───────── following an order ─────────
export async function track(input: { ref: string; phone: string }): Promise<Result<string>> {
  const ref = String(input.ref ?? "").trim().toUpperCase().slice(0, 30), phone = normPhone(input.phone);
  if (!(await allowShared("track")) || !(await allow("track-ref", 10, 3600, `ref:${ref}`))) return fail("RATE_LIMIT");
  const { data } = phone.length < 8 ? { data: null } : await serviceClient().from("orders").select("id, ref").eq("ref", ref).eq("phone_norm", phone).maybeSingle();
  if (!data) return fail("TRACK_NOT_FOUND"); // the same answer whether the reference or the phone is wrong
  await grantOrder(data.id);
  return ok(data.ref);
}
async function myOrder(ref: string) {
  const { data } = await serviceClient().from("orders").select("id, user_id").eq("ref", ref).maybeSingle();
  if (!data) return null;
  if (await hasOrderGrant(data.id)) return data.id;
  const u = await getUser();
  return u && data.user_id === u.id ? data.id : null;
}
export async function answerQuote(ref: string, accept: boolean): Promise<Result> {
  const id = await myOrder(ref);
  if (!id) return fail("FORBIDDEN");
  const { error } = await serviceClient().rpc("respond_quote", { p_order: id, p_accept: accept });
  if (error) return dbError(error);
  after(() => dispatch());
  revalidatePath("/[locale]/(shared)/order/[ref]", "page");
  return ok(undefined);
}
export async function cancelOrder(ref: string): Promise<Result> {
  const id = await myOrder(ref);
  if (!id) return fail("FORBIDDEN");
  const { error } = await serviceClient().rpc("customer_cancel", { p_order: id });
  if (error) return dbError(error);
  after(() => dispatch());
  revalidatePath("/[locale]/(shared)/order/[ref]", "page");
  return ok(undefined);
}

export async function toggleFavorite(id: string, on: boolean): Promise<Result> {
  const u = await getUser();
  if (!u || !z.uuid().safeParse(id).success) return fail("FORBIDDEN");
  const sb = await userClient();
  const { error } = on ? await sb.from("favorites").upsert({ user_id: u.id, product_id: id }, { ignoreDuplicates: true }) : await sb.from("favorites").delete().eq("user_id", u.id).eq("product_id", id);
  return error ? dbError(error) : ok(undefined);
}
export async function sendContact(input: { name: string; contact: string; message: string; website: string }): Promise<Result> {
  const p = z.object({ name: z.string().trim().min(2, "NAME_REQUIRED").max(120), contact: z.string().trim().min(5, "CONTACT_REQUIRED").max(160), message: z.string().trim().min(3, "MESSAGE_REQUIRED").max(4000), website: z.string() }).safeParse(input);
  if (!p.success) return code(p.error);
  if (p.data.website) return ok(undefined); // a hidden field only bots fill in
  if (!(await allowShared("contact")) || !(await allow("contact-from", 5, 3600, `contact:${p.data.contact.toLowerCase()}`))) return fail("RATE_LIMIT");
  const { error } = await serviceClient().from("contact_messages").insert({ full_name: p.data.name, contact: p.data.contact, message: p.data.message });
  return error ? dbError(error) : ok(undefined);
}
