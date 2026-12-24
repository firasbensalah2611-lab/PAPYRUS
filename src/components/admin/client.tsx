"use client";
import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Trash2, X } from "lucide-react";
import { pick } from "@/i18n";
import { adminError, getA, type AdminKey } from "@/i18n/admin";
import { useLocale } from "@/i18n/client";
import { addStaff, deleteDocument, deleteExpense, deleteRecord, documentLink, findProducts, importProducts, operate, productAction, saveRecord, saveSettings, saveStaff, sendWaiting, setHandled, setServiceShops, settleFile, staffLink, uploadImage, type Operation, type Pick } from "@/app/actions/admin";
import type { Json } from "@/lib/database.types";
import { money, parseMoney } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { AppError, Result } from "@/lib/result";
import { Alert, btn, Button, cx, Field } from "../ui";

export function useA() { const l = useLocale(); return useMemo(() => getA(l), [l]); }
export function useAct() {
  const l = useLocale(), [err, setErr] = useState<AppError | null>(null), [done, setDone] = useState(false), [busy, go] = useTransition();
  const run = <R,>(call: () => Promise<Result<R>>, then?: (r: R) => void) => {
    setErr(null); setDone(false);
    go(async () => { try { const r = await call(); if (r.ok) { setDone(true); then?.(r.data); } else setErr(r.error); } catch { setErr({ code: "GENERIC" }); } });
  };
  return { run, busy, done, setErr, error: adminError(l, err) };
}

export type OpField = { name: string; label: string; type: "money" | "int" | "text" | "textarea" | "datetime" | "date" | "select" | "bool"; options?: { value: string; label: string }[]; value?: string; required?: boolean; hint?: string };
/** A small form for one database operation. Prices are typed in dinars and sent in millimes. */
export function OpForm({ op, args = {}, fields = [], label, tone = "solid", withKey, confirm, row, big, keepOpen }: { op: Operation; args?: Record<string, Json>; fields?: OpField[]; label: string; tone?: "solid" | "outline" | "danger" | "soft"; withKey?: boolean; confirm?: string; row?: boolean; big?: boolean; keepOpen?: boolean }) {
  const a = useA(), act = useAct(), key = useRef(""), [ask, setAsk] = useState<FormData | null>(null), form = useRef<HTMLFormElement>(null);
  function send(f: FormData) {
    const out: Record<string, unknown> = { ...args };
    for (const x of fields) {
      const v = String(f.get(x.name) ?? "").trim();
      if (x.type === "bool") { out[x.name] = f.get(x.name) === "on"; continue; }
      if (!v) { if (x.required) return act.setErr({ code: x.type === "money" ? "BAD_AMOUNT" : x.type === "int" ? "BAD_QUANTITY" : "INVALID", detail: x.label }); if (x.type !== "money" && x.type !== "int") out[x.name] = null; continue; }
      if (x.type === "money") { const m = parseMoney(v); if (m === null) return act.setErr({ code: "BAD_AMOUNT" }); out[x.name] = m; }
      else if (x.type === "int") { if (!/^\d+$/.test(v)) return act.setErr({ code: "BAD_QUANTITY" }); out[x.name] = Number(v); }
      else out[x.name] = x.type === "datetime" ? `${v}:00+01:00` : v;
    }
    if (withKey) out.p_key = key.current ||= crypto.randomUUID();
    act.run(() => operate(op, out), () => { key.current = ""; setAsk(null); if (!keepOpen) form.current?.reset(); });
  }
  return (
    <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); if (confirm && !ask) setAsk(f); else send(f); }} className={cx("flex gap-3", row ? "flex-wrap items-end" : "flex-col")}>
      {fields.map((x) => x.type === "bool"
        ? <label key={x.name} className="flex min-h-11 items-center gap-3"><input type="checkbox" name={x.name} className="size-5 accent-accent" />{x.label}</label>
        : <div key={x.name} className={cx(row && "min-w-40 flex-1")}><Field label={x.label} hint={x.hint} optional={x.required ? undefined : a("optional")}>
          {x.type === "select" ? <select name={x.name} defaultValue={x.value ?? x.options?.[0]?.value} className="field">{x.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            : x.type === "textarea" ? <textarea name={x.name} rows={2} defaultValue={x.value} className="field" />
            : <input name={x.name} defaultValue={x.value} type={x.type === "datetime" ? "datetime-local" : x.type === "date" ? "date" : "text"} inputMode={x.type === "money" ? "decimal" : x.type === "int" ? "numeric" : undefined} dir={x.type === "text" ? undefined : "ltr"} className="field rtl:text-right" />}
        </Field></div>)}
      {ask ? <div className="flex flex-wrap items-center gap-3"><span className="font-semibold">{confirm}</span><button className={btn(tone, true)} disabled={act.busy}>{act.busy ? a("working") : a("confirm")}</button><Button small tone="soft" onClick={() => setAsk(null)}>{a("cancel")}</Button></div>
        : <button className={cx(btn(tone, !big), big ? "w-full" : !row && "self-start")} disabled={act.busy}>{act.busy ? a("working") : label}</button>}
      <Alert>{act.error}</Alert>
    </form>
  );
}
/** Brings new orders in by themselves. It waits while someone is typing or the page is hidden. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => { const i = setInterval(() => { if (!document.hidden && !document.activeElement?.matches("input, textarea, select")) router.refresh(); }, 30_000); return () => clearInterval(i); }, [router]);
  return null;
}
/** Asks once before doing something that can't be undone. */
export function Sure({ label, question, onYes, icon, tone = "outline" }: { label: string; question: string; onYes: () => Promise<Result<unknown>>; icon?: ReactNode; tone?: "outline" | "ghost" | "soft" }) {
  const a = useA(), act = useAct(), [ask, setAsk] = useState(false);
  if (!ask) return <Button small tone={tone} onClick={() => setAsk(true)}>{icon}{label}</Button>;
  return <span className="inline-flex flex-wrap items-center gap-2"><span className="font-semibold">{question}</span><Button small tone="danger" disabled={act.busy} onClick={() => act.run(onYes, () => setAsk(false))}>{label}</Button><Button small tone="soft" onClick={() => setAsk(false)}>{a("cancel")}</Button><Alert>{act.error}</Alert></span>;
}
export const PrintButton = () => { const a = useA(); return <Button small tone="outline" className="no-print" onClick={() => window.print()}>{a("print")}</Button>; };
export function CopyLink({ url, hint }: { url: string; hint?: string }) {
  const a = useA(), [ok, setOk] = useState(false);
  return <div role="status" className="flex flex-col gap-2 rounded-field bg-tint p-4"><strong>{a("e.link")}</strong><span className="text-[0.95rem]">{hint ?? a("e.linkHint")}</span><span className="flex gap-2"><input readOnly value={url} dir="ltr" aria-label={a("e.link")} className="field" onFocus={(e) => e.target.select()} /><Button small onClick={() => { void navigator.clipboard?.writeText(url).then(() => setOk(true)); }}>{a(ok ? "e.copied" : "e.copy")}</Button></span></div>;
}
export function FileButton({ id }: { id: string }) {
  const a = useA(), act = useAct();
  return <span><Button small tone="soft" disabled={act.busy} onClick={() => act.run(() => documentLink(id), (u) => location.assign(u))}>{a("or.download")}</Button><Alert>{act.error}</Alert></span>;
}
export const DeleteFile = ({ id }: { id: string }) => { const a = useA(); return <Sure label={a("u.deleteNow")} question={a("deleteSure")} tone="ghost" onYes={() => deleteDocument(id)} />; };
/** Says whether a file kept for an order is really that order's file. */
export function SettleFile({ id, linked }: { id: string; linked?: boolean }) {
  const a = useA();
  if (linked) return <Sure label={a("h.wrongFile")} question={a("h.wrongFileSure")} tone="ghost" onYes={() => settleFile(id, "undo")} />;
  return <span className="flex flex-wrap items-center gap-2"><YesFile id={id} /><Sure label={a("h.fileNo")} question={a("h.fileNoSure")} onYes={() => settleFile(id, "no")} /></span>;
}
function YesFile({ id }: { id: string }) { const a = useA(), act = useAct(); return <><Button small disabled={act.busy} onClick={() => act.run(() => settleFile(id, "yes"))}>{a("h.fileYes")}</Button><Alert>{act.error}</Alert></>; }
export const DeleteExpense = ({ id }: { id: string }) => { const a = useA(); return <Sure label={a("delete")} question={a("deleteSure")} tone="ghost" onYes={() => deleteExpense(id)} />; };
export function HandledButton({ id, handled }: { id: string; handled: boolean }) { const a = useA(), act = useAct(); return <Button small tone={handled ? "ghost" : "soft"} disabled={act.busy} onClick={() => act.run(() => setHandled(id, !handled))}>{a(handled ? "ct.reopen" : "ct.handled")}</Button>; }
export function SendWaiting() {
  const a = useA(), act = useAct(), [r, setR] = useState<{ sent: number; failed: number; awaiting_config: number } | null>(null);
  return <div className="flex flex-wrap items-center gap-3"><Button small tone="outline" disabled={act.busy} onClick={() => act.run(sendWaiting, setR)}>{act.busy ? a("working") : a("n.retry")}</Button>{r && <span role="status">{a("n.ran", { s: r.sent, f: r.failed, a: r.awaiting_config })}</span>}<Alert>{act.error}</Alert></div>;
}

// ───────── simple records ─────────
export type FormField = { key: string; label: string; type: string; required: boolean; value: string | boolean; options?: { value: string; label: string }[]; hint?: string; lang?: "fr" | "ar" | "en" | null; locked?: boolean; onlyIf?: { field: string; is: string } };
export function RecordForm({ name, rowKey, fields, back }: { name: string; rowKey: string | null; fields: FormField[]; back: string }) {
  const a = useA(), act = useAct(), router = useRouter(), [scope, setScope] = useState(String(fields.find((f) => f.key === "scope")?.value ?? ""));
  return (
    <form noValidate className="flex max-w-2xl flex-col gap-5" onSubmit={(e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.currentTarget)); act.run(() => saveRecord(name, rowKey, v), () => { router.push(back); router.refresh(); }); }}>
      {fields.map((f) => f.onlyIf && scope !== f.onlyIf.is ? null : f.type === "bool"
        ? <label key={f.key} className="flex min-h-11 items-center gap-3 font-semibold text-strong"><input type="checkbox" name={f.key} defaultChecked={!!f.value} className="size-5 accent-accent" />{f.label}</label>
        : <Field key={f.key} label={f.label} hint={f.hint} optional={f.required || f.locked ? undefined : a("optional")}>
          {f.type === "select" ? <select name={f.key} disabled={f.locked} defaultValue={String(f.value)} onChange={f.key === "scope" ? (e) => setScope(e.target.value) : undefined} className="field">{!f.required && <option value=""></option>}{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            : f.type === "textarea" ? <textarea name={f.key} rows={f.key.startsWith("body") ? 12 : 3} dir={f.lang === "ar" ? "rtl" : f.lang ? "ltr" : "auto"} defaultValue={String(f.value)} className="field" />
            : <input name={f.key} readOnly={f.locked} type={f.type === "datetime" ? "datetime-local" : "text"} inputMode={f.type === "money" ? "decimal" : f.type === "int" ? "numeric" : undefined} dir={f.lang === "ar" ? "rtl" : f.lang || f.type !== "text" ? "ltr" : "auto"} defaultValue={String(f.value)} className="field" />}
        </Field>)}
      <Alert>{act.error}</Alert>
      <div className="flex flex-wrap gap-3"><button className={btn("solid", true)} disabled={act.busy}>{act.busy ? a("working") : a("save")}</button><Link href={back} className={btn("soft", true)}>{a("cancel")}</Link></div>
    </form>
  );
}
export const DeleteRecord = ({ name, id }: { name: string; id: string }) => { const a = useA(); return <Sure label={a("delete")} question={a("deleteSure")} tone="ghost" onYes={() => deleteRecord(name, id)} />; };
export function ServiceShops({ service, shops, on }: { service: string; shops: { id: string; label: string }[]; on: string[] }) {
  const a = useA(), act = useAct(), [v, setV] = useState(on);
  return <fieldset className="mt-8 max-w-2xl"><legend className="mb-2 font-bold text-strong">{a("ps.shops")}</legend>{shops.map((s) => <label key={s.id} className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-accent" checked={v.includes(s.id)} disabled={act.busy} onChange={(e) => { const n = e.target.checked ? [...v, s.id] : v.filter((x) => x !== s.id); act.run(() => setServiceShops(service, n), () => setV(n)); }} />{s.label}</label>)}<Alert>{act.error}</Alert></fieldset>;
}

// ───────── photos: made smaller in the browser before they are sent ─────────
async function shrink(file: File): Promise<File> {
  try {
    const img = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.86));
    return b && b.size < file.size ? new File([b], "photo.webp", { type: b.type }) : file;
  } catch { return file; }
}
export function Photos({ value, onChange, max = 8 }: { value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const a = useA(), act = useAct(), input = useRef<HTMLInputElement>(null);
  function add(files: FileList | null) {
    const list = [...(files ?? [])].slice(0, max === 1 ? 1 : max - value.length);
    if (list.length) act.run(async () => {
      const got: string[] = [];
      for (const f of list) { const d = new FormData(); d.set("file", await shrink(f)); const r = await uploadImage(d); if (!r.ok) { if (got.length) onChange([...value, ...got]); return r; } got.push(r.data); }
      onChange(max === 1 ? got : [...value, ...got]);
      return { ok: true, data: undefined } as const;
    });
    if (input.current) input.current.value = "";
  }
  return (
    <div className="flex flex-col gap-2" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}>
      <div className="flex flex-wrap items-center gap-3">
        {value.map((p) => <span key={p} className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl(p)!} alt="" className="size-24 rounded-field border border-line bg-white object-contain" /><button type="button" aria-label={a("delete")} onClick={() => onChange(value.filter((x) => x !== p))} className="absolute -end-2 -top-2 grid size-8 place-items-center rounded-full border border-line bg-surface"><X aria-hidden size={16} /></button></span>)}
        {(max === 1 || value.length < max) && <label className={cx(btn("outline", true), "min-h-24 border-dashed has-focus-visible:outline-3")}><input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} className="sr-only" onChange={(e) => add(e.target.files)} />{act.busy ? a("working") : a(max === 1 ? "ct.replace" : "f.addPhoto")}</label>}
      </div><Alert>{act.error}</Alert>
    </div>
  );
}
export function ProductRowActions({ id, archived, edit, sold }: { id: string; archived: boolean; edit: string; sold: boolean }) {
  const a = useA(), act = useAct(), router = useRouter();
  return (
    <span className="flex flex-wrap items-center gap-1"><Link href={`${edit}/${id}`} className={btn("soft", true)}>{a("edit")}</Link>
      <Button small tone="ghost" disabled={act.busy} onClick={() => act.run(() => productAction(id, "duplicate"), (n) => router.push(`${edit}/${n}`))}>{a("duplicate")}</Button>
      <Button small tone="ghost" disabled={act.busy} onClick={() => act.run(() => productAction(id, archived ? "unarchive" : "archive"))}>{a(archived ? "unarchive" : "archive")}</Button>
      {!sold && <Sure tone="ghost" label={a("delete")} question={a("deleteSure")} onYes={() => productAction(id, "delete")} />}<Alert>{act.error}</Alert></span>
  );
}
export function ImportCsv({ department }: { department: "academic" | "general" }) {
  const a = useA(), act = useAct(), [r, setR] = useState<{ n: number; bad: number[] } | null>(null);
  return <details className="rounded-card border border-line bg-surface p-4"><summary className="min-h-8 font-semibold">{a("p.import")}</summary><p className="my-3 max-w-2xl" dir="auto">{a("p.importHint")}</p><input type="file" accept=".csv,text/csv" aria-label={a("p.import")} disabled={act.busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) act.run(async () => importProducts(department, await f.text()), setR); e.target.value = ""; }} />{act.busy && <p role="status">{a("working")}</p>}{r && <p role="status" className="mt-3 font-semibold">{a("p.imported", { n: r.n, e: r.bad.length, d: r.bad.length ? `(${r.bad.slice(0, 20).join(", ")})` : "" })}</p>}<Alert>{act.error}</Alert></details>;
}

/** Search box used to pick products; a barcode scanner types the code and presses Enter. */
export function ProductPicker({ onPick, label, shop, autoFocus, noPackages }: { onPick: (p: Pick) => void; label: string; shop?: string; autoFocus?: boolean; noPackages?: boolean }) {
  const a = useA(), l = useLocale(), [q, setQ] = useState(""), [found, setFound] = useState<{ q: string; rows: Pick[] }>({ q: "", rows: [] }), box = useRef<HTMLInputElement>(null);
  const ok = (rows: Pick[]) => rows.filter((r) => !noPackages || !r.is_package);
  useEffect(() => { if (!q.trim()) return; let live = true; const t = setTimeout(() => { void findProducts(q).then((rows) => { if (live) setFound({ q, rows }); }); }, 250); return () => { live = false; clearTimeout(t); }; }, [q]);
  const choose = (p: Pick) => { onPick(p); setQ(""); box.current?.focus(); };
  const rows = q.trim() ? ok(found.rows) : [];
  return (
    <div className="relative">
      <label className="font-semibold text-strong">{label}<span className="relative mt-1.5 block"><Search aria-hidden size={20} className="absolute start-3.5 top-3.5 text-muted" />
        <input ref={box} value={q} autoFocus={autoFocus} autoComplete="off" onChange={(e) => setQ(e.target.value)} className="field !ps-11" onKeyDown={(e) => { if (e.key !== "Enter") return; e.preventDefault(); const code = q.trim(); if (code) void findProducts(code).then((r) => { const x = ok(r); if (x.length === 1 || x[0]?.barcode === code) choose(x[0]); else setFound({ q, rows: x }); }); }} /></span></label>
      {rows.length > 0 && <ul className="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-field border border-line bg-surface shadow-lg">{rows.map((p) => <li key={p.id}><button type="button" onClick={() => choose(p)} className="flex min-h-12 w-full items-center justify-between gap-4 px-4 py-2 text-start hover:bg-tint"><span><strong>{pick(p, "name", l)}</strong> <span className="text-muted" dir="ltr">{p.sku}</span></span><span className="whitespace-nowrap">{money(p.price_m, l)}{shop && <span className="ms-3 text-muted">{a("pos.stock", { n: p.stock[shop] ?? 0 })}</span>}</span></button></li>)}</ul>}
      {q.trim() && found.q === q && rows.length === 0 && <p role="status" className="mt-2 text-muted">{a("pos.notFound")}</p>}
    </div>
  );
}
type Opt = { value: string; label: string };
export function StockForm({ shops }: { shops: Opt[] }) {
  const a = useA(), l = useLocale(), act = useAct(), [p, setP] = useState<Pick | null>(null), [kind, setKind] = useState("add");
  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), form = e.currentTarget, qty = String(f.get("qty")).trim(), cost = String(f.get("cost") ?? "").trim(), c = cost ? parseMoney(cost) : null;
      if (!p) return act.setErr({ code: "INVALID", detail: a("in.product") }); if (!/^\d+$/.test(qty)) return act.setErr({ code: "BAD_QUANTITY" }); if (cost && c === null) return act.setErr({ code: "BAD_AMOUNT" });
      act.run(() => operate("adjust_stock", { p_product: p.id, p_shop: f.get("shop"), p_kind: kind, p_qty: Number(qty), p_reason: String(f.get("reason") ?? ""), ...(c !== null ? { p_cost: c } : {}) }), () => { form.reset(); setP(null); setKind("add"); }); }}>
      {p ? <p className="flex items-center justify-between gap-3 rounded-field bg-tint px-4 py-2"><strong>{pick(p, "name", l)}</strong><button type="button" aria-label={a("cancel")} onClick={() => setP(null)} className="grid size-11 place-items-center"><X aria-hidden size={18} /></button></p> : <ProductPicker label={a("in.pick")} onPick={setP} noPackages />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={a("shop")}><select name="shop" className="field">{shops.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field>
        <Field label={a("in.kind")}><select value={kind} onChange={(e) => setKind(e.target.value)} className="field">{(["add", "remove", "damaged", "lost", "return", "correction"] as const).map((k) => <option key={k} value={k}>{a(`k.${k}`)}</option>)}</select></Field>
        <Field label={a(kind === "correction" ? "in.newqty" : "in.qty")}><input name="qty" inputMode="numeric" dir="ltr" className="field" /></Field>
        {kind === "add" ? <Field label={a("in.unitCost")} optional={a("optional")}><input name="cost" inputMode="decimal" dir="ltr" className="field" /></Field> : <Field label={a("in.reason")}><input name="reason" className="field" /></Field>}
      </div>
      <Alert>{act.error}</Alert>{act.done && <Alert tone="good">{a("saved")}</Alert>}
      <button className={cx(btn("solid", true), "self-start")} disabled={act.busy}>{act.busy ? a("working") : a("save")}</button>
    </form>
  );
}
type Line = { p: Pick; q: number };
const Lines = ({ lines, set, price }: { lines: Line[]; set: (l: Line[]) => void; price?: boolean }) => {
  const a = useA(), l = useLocale();
  return <ul className="flex flex-col divide-y divide-line">{lines.map((x) => <li key={x.p.id} className="flex flex-wrap items-center gap-3 py-2.5"><span className="min-w-40 flex-1 font-semibold">{pick(x.p, "name", l)}</span><input aria-label={`${a("in.qty")}, ${pick(x.p, "name", l)}`} inputMode="numeric" value={x.q || ""} onChange={(e) => set(lines.map((y) => (y === x ? { ...y, q: Math.min(1000, Number.parseInt(e.target.value, 10) || 0) } : y)))} className="field !w-20 text-center" />{price && <strong className="min-w-28 text-end">{money(x.p.price_m * x.q, l)}</strong>}<button type="button" aria-label={`${a("delete")}: ${pick(x.p, "name", l)}`} onClick={() => set(lines.filter((y) => y !== x))} className="grid size-11 place-items-center rounded-full hover:bg-tint"><Trash2 aria-hidden size={18} /></button></li>)}</ul>;
};
const push = (lines: Line[], p: Pick) => (lines.some((x) => x.p.id === p.id) ? lines.map((x) => (x.p.id === p.id ? { ...x, q: x.q + 1 } : x)) : [...lines, { p, q: 1 }]);
export function TransferForm({ from, to }: { from: Opt[]; to: Opt[] }) {
  const a = useA(), act = useAct(), [lines, setLines] = useState<Line[]>([]), [src, setSrc] = useState(from[0]?.value ?? ""), dest = to.filter((x) => x.value !== src);
  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), form = e.currentTarget; act.run(() => operate("transfer_stock", { p_from: src, p_to: f.get("to"), p_items: lines.map((x) => ({ product_id: x.p.id, qty: x.q })), p_note: String(f.get("note") ?? "") }), () => { setLines([]); form.reset(); }); }}>
      <div className="grid gap-4 sm:grid-cols-2"><Field label={a("tr.from")}><select value={src} onChange={(e) => setSrc(e.target.value)} className="field">{from.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field><Field label={a("tr.to")}><select name="to" key={src} className="field">{dest.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field></div>
      <ProductPicker label={a("in.pick")} shop={src} onPick={(p) => setLines((x) => push(x, p))} noPackages /><Lines lines={lines} set={setLines} />
      <Field label={a("tr.note")} optional={a("optional")}><input name="note" className="field" /></Field><Alert>{act.error}</Alert>{act.done && <Alert tone="good">{a("saved")}</Alert>}
      <button className={cx(btn("solid", true), "self-start")} disabled={act.busy || !lines.length}>{act.busy ? a("working") : a("tr.do")}</button>
    </form>
  );
}
export function Pos({ shops, open, canDiscount }: { shops: Opt[]; open: string[]; canDiscount: boolean }) {
  const a = useA(), l = useLocale(), act = useAct(), key = useRef(""), [shop, setShop] = useState(shops[0]?.value ?? ""), [lines, setLines] = useState<Line[]>([]), [disc, setDisc] = useState(""), [given, setGiven] = useState(""), [sale, setSale] = useState<{ id: string; ref: string; total: number; change: number } | null>(null);
  const sub = lines.reduce((s, x) => s + x.p.price_m * x.q, 0), d = disc ? parseMoney(disc) : 0, g = given ? parseMoney(given) : null, total = Math.max(0, sub - (d ?? 0)), change = g === null ? 0 : g - total;
  if (sale) return (
    <div className="flex max-w-xl flex-col items-start gap-4 rounded-card border border-line bg-surface p-7" role="status"><h2 className="text-2xl">{a("pos.done")}</h2><p dir="ltr">{sale.ref}</p><p className="text-lg">{a("total")}: <strong>{money(sale.total, l)}</strong></p>{sale.change > 0 && <p className="text-2xl font-bold text-strong">{a("pos.change")}: {money(sale.change, l)}</p>}
      <div className="flex flex-wrap gap-3"><Button autoFocus onClick={() => { setSale(null); setLines([]); setDisc(""); setGiven(""); }}>{a("pos.new")}</Button><Link href={`/${l}/admin/receipt/${sale.id}`} target="_blank" className={btn("outline")}>{a("or.receipt")}</Link></div></div>);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5">
        {shops.length > 1 && <Field label={a("shop")}><select value={shop} onChange={(e) => setShop(e.target.value)} className="field">{shops.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field>}
        <ProductPicker autoFocus label={a("pos.scan")} shop={shop} onPick={(p) => setLines((x) => push(x, p))} />
        {lines.length ? <Lines price lines={lines} set={setLines} /> : <p className="py-10 text-center text-muted">{a("pos.empty")}</p>}
      </div>
      <form noValidate className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 lg:sticky lg:top-5" onSubmit={(e) => { e.preventDefault(); if (d === null || (given && g === null) || (g !== null && change < 0)) return act.setErr({ code: "BAD_AMOUNT" }); key.current ||= crypto.randomUUID();
        act.run(() => operate("pos_sale", { p_shop: shop, p_items: lines.map((x) => ({ product_id: x.p.id, qty: x.q })), p_discount: d ?? 0, p_key: key.current, p_note: "" }), (r) => { key.current = ""; const x = r as { id: string; ref: string }; setSale({ ...x, total, change }); }); }}>
        {canDiscount && <Field label={a("pos.discount")} optional={a("optional")}><input value={disc} onChange={(e) => setDisc(e.target.value)} inputMode="decimal" dir="ltr" className="field" /></Field>}
        <p className="flex items-baseline justify-between border-t border-line pt-4 text-strong"><span className="text-lg font-bold">{a("total")}</span><strong className="text-3xl">{money(total, l)}</strong></p>
        <Field label={a("pos.given")} optional={a("optional")}><input value={given} onChange={(e) => setGiven(e.target.value)} inputMode="decimal" dir="ltr" className="field text-xl" /></Field>
        {g !== null && change >= 0 && <p className="flex justify-between text-lg"><span>{a("pos.change")}</span><strong>{money(change, l)}</strong></p>}
        {!open.includes(shop) && <p className="text-[0.95rem] text-[#7a4a00]">{a("pos.noRegister")}</p>}
        <Alert>{act.error}</Alert><button className={btn()} disabled={act.busy || !lines.length || lines.some((x) => !x.q)}>{act.busy ? a("working") : a("pos.pay")}</button>
      </form>
    </div>
  );
}

// ───────── team ─────────
export type Member = { id: string; name: string; email: string; role: "owner" | "manager" | "employee"; shop: string; permissions: string[]; active: boolean };
export function StaffForm({ m, shops, perms }: { m?: Member; shops: Opt[]; perms: string[] }) {
  const a = useA(), l = useLocale(), act = useAct(), lk = useAct(), [role, setRole] = useState<string>(m?.role ?? "employee"), [url, setUrl] = useState("");
  return (
    <div className="flex flex-col gap-4">
      <form noValidate className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), form = e.currentTarget, v = { name: String(f.get("name")), role, shop: role === "owner" ? "" : String(f.get("shop") ?? ""), permissions: perms.filter((p) => f.get(`p_${p}`) === "on"), active: f.get("active") === "on" };
        if (m) act.run(() => saveStaff(m.id, v)); else act.run(() => addStaff({ ...v, email: String(f.get("email")) }, l), (u) => { setUrl(u); form.reset(); setRole("employee"); }); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={a("f.name")}><input name="name" defaultValue={m?.name} className="field" /></Field>
          <Field label={a("c.email")}><input name="email" type="email" readOnly={!!m} defaultValue={m?.email} dir="ltr" className="field" /></Field>
          <Field label={a("e.role")}><select value={role} onChange={(e) => setRole(e.target.value)} className="field">{(["employee", "manager", "owner"] as const).map((r) => <option key={r} value={r}>{a(`role.${r}`)}</option>)}</select></Field>
          {role !== "owner" && <Field label={a("shop")}><select name="shop" defaultValue={m?.shop || shops[0]?.value} className="field">{shops.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></Field>}
        </div>
        {role !== "owner" && <fieldset><legend className="font-semibold text-strong">{a("e.perms")}</legend><p className="mb-1 text-[0.95rem] text-muted">{a("e.permsHint")}</p><div className="flex flex-wrap gap-x-6">{perms.map((p) => <label key={p} className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name={`p_${p}`} defaultChecked={m?.permissions.includes(p)} className="size-5 accent-accent" />{a(`pm.${p}` as AdminKey)}</label>)}</div></fieldset>}
        {m && <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="active" defaultChecked={m.active} className="size-5 accent-accent" />{a("f.active")}</label>}
        <Alert>{act.error || lk.error}</Alert>{m && act.done && <Alert tone="good">{a("saved")}</Alert>}
        <div className="flex flex-wrap gap-3"><button className={btn("solid", true)} disabled={act.busy}>{act.busy ? a("working") : a(m ? "save" : "add")}</button>{m && <Button small tone="outline" disabled={lk.busy} onClick={() => lk.run(() => staffLink(m.id, l), setUrl)}>{a("e.newLink")}</Button>}</div>
      </form>{url && <CopyLink url={url} />}
    </div>
  );
}

// ───────── settings and content ─────────
export type SettingField = { path: string; label: string; type: "text" | "int" | "bool" | "image" | "langs" | "textarea"; value: string | number | boolean | string[]; hint?: string; dir?: "rtl" | "ltr" };
/** Edits one or more settings. "hero_customer.title_fr" means the title_fr part of hero_customer. */
export function SettingsForm({ fields, base }: { fields: SettingField[]; base: Record<string, unknown> }) {
  const a = useA(), act = useAct(), [img, setImg] = useState<Record<string, string>>({});
  return (
    <form noValidate className="flex max-w-2xl flex-col gap-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), out: Record<string, unknown> = structuredClone(base);
      for (const x of fields) { const [k, sub] = x.path.split("."), v = x.type === "bool" ? f.get(x.path) === "on" : x.type === "langs" ? f.getAll(x.path) : x.type === "image" ? (img[x.path] ?? x.value) : x.type === "int" ? Number(f.get(x.path)) : String(f.get(x.path) ?? "").trim(); if (sub) out[k] = { ...(out[k] as object), [sub]: v }; else out[k] = v; }
      act.run(() => saveSettings(out)); }}>
      {fields.map((x) => x.type === "bool" ? <label key={x.path} className="flex min-h-11 items-center gap-3 font-semibold text-strong"><input type="checkbox" name={x.path} defaultChecked={!!x.value} className="size-5 accent-accent" />{x.label}</label>
        : x.type === "langs" ? <fieldset key={x.path}><legend className="font-semibold text-strong">{x.label}</legend><div className="flex flex-wrap gap-6">{(["fr", "ar", "en"] as const).map((g) => <label key={g} className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name={x.path} value={g} defaultChecked={(x.value as string[]).includes(g)} className="size-5 accent-accent" />{{ fr: "Français", ar: "العربية", en: "English" }[g]}</label>)}</div></fieldset>
        : x.type === "image" ? <div key={x.path} className="flex flex-col gap-1.5"><span className="font-semibold text-strong">{x.label}</span><Photos max={1} value={[String(img[x.path] ?? x.value)].filter(Boolean)} onChange={(v) => setImg({ ...img, [x.path]: v[0] ?? "" })} />{x.hint && <span className="text-[0.95rem] text-muted">{x.hint}</span>}</div>
        : <Field key={x.path} label={x.label} hint={x.hint}>{x.type === "textarea" ? <textarea name={x.path} rows={2} dir={x.dir} defaultValue={String(x.value)} className="field" /> : <input name={x.path} inputMode={x.type === "int" ? "numeric" : undefined} dir={x.dir} defaultValue={String(x.value)} className="field" />}</Field>)}
      <Alert>{act.error}</Alert>{act.done && <Alert tone="good">{a("saved")}</Alert>}<button className={cx(btn("solid", true), "self-start")} disabled={act.busy}>{act.busy ? a("working") : a("save")}</button>
    </form>
  );
}
