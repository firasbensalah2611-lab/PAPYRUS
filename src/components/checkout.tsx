"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Loader2, X } from "lucide-react";
import { errorText, pick } from "@/i18n";
import { useLocale, useT } from "@/i18n/client";
import { cartInfo, estimate, finishUpload, keptUploads, removeUpload, requestPrint, reserve, startUpload, type CartInfo, type Estimate } from "@/app/actions/store";
import type { PrintOption, Service, Shop } from "@/lib/data";
import { money } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { setCart, QtyInput, useCart } from "./cart";
import { Agree, useAction } from "./forms";
import { artFor, productHref } from "./product-paths";
import { Alert, btn, ButtonLink, cx, Empty, Field } from "./ui";

export type Me = { name: string; phone: string; email: string; whatsapp: boolean; student: boolean };
type ShopLite = Pick<Shop, "id" | "name_fr" | "name_ar" | "name_en" | "address_fr" | "address_ar" | "address_en" | "hours_fr" | "hours_ar" | "hours_en">;

function useCartInfo() {
  const lines = useCart(), key = JSON.stringify(lines), [state, setState] = useState<{ key: string; info: CartInfo | null }>({ key: "", info: null });
  useEffect(() => {
    let live = true;
    if (key === "[]") return;
    void cartInfo(JSON.parse(key)).then((r) => { if (live) setState({ key, info: r.ok ? r.data : null }); }).catch(() => { if (live) setState({ key, info: null }); });
    return () => { live = false; };
  }, [key]);
  return { lines, info: lines.length ? state.info : null, loading: lines.length > 0 && state.key !== key };
}
const sums = (i: CartInfo) => { const sub = i.items.reduce((a, x) => a + x.unit_m * x.q, 0), off = i.items.reduce((a, x) => a + x.discount_m * x.q, 0); return { sub, off, total: sub - off }; };
export function Totals({ rows, total, label }: { rows?: [string, string][]; total: string; label: string }) {
  return (
    <dl className="flex flex-col gap-2">
      {rows?.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt>{k}</dt><dd className="font-semibold">{v}</dd></div>)}
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3 text-strong"><dt className="text-lg font-bold">{label}</dt><dd className="text-2xl font-bold">{total}</dd></div>
    </dl>
  );
}
const Spinner = () => <div className="grid place-items-center py-20" role="status"><Loader2 aria-label="…" className="spin" size={34} /></div>;

export function CartView() {
  const t = useT(), l = useLocale(), { lines, info, loading } = useCartInfo();
  if (!lines.length) return <Empty title={t("cart.empty")} sub={t("cart.emptySub")}><ButtonLink href={`/${l}/shop`}>{t("nav.shop")}</ButtonLink><ButtonLink tone="outline" href={`/${l}/student/materials`}>{t("nav.materials")}</ButtonLink></Empty>;
  if (!info) return loading ? <Spinner /> : <Alert>{t("err.GENERIC")}</Alert>;
  const s = sums(info), set = (id: string, q: number) => setCart(lines.map((x) => (x.id === id ? { id, q } : x))), drop = (id: string) => setCart(lines.filter((x) => x.id !== id));
  const needLogin = !info.student && info.items.some((x) => x.p.department === "academic");
  return (
    <div className={cx("grid gap-10 lg:grid-cols-[1fr_22rem]", loading && "opacity-70")}>
      <ul className="flex flex-col divide-y divide-line">
        {info.items.map(({ p, q, unit_m, discount_m }) => {
          const img = mediaUrl(p.image), name = pick(p, "name", l);
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-4 py-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img ?? `/art/${artFor(p)}.svg`} alt="" className="size-20 rounded-field bg-tint object-cover" />
              <div className="min-w-40 flex-1"><Link href={productHref(l, p)} className="text-lg font-bold text-strong underline-offset-4 hover:underline">{name}</Link><p>{money(unit_m - discount_m, l)}{discount_m > 0 && <del className="ms-2 text-muted">{money(unit_m, l)}</del>}</p></div>
              <QtyInput value={q} label={`${t("shop.qty")}, ${name}`} onChange={(n) => set(p.id, n)} />
              <strong className="min-w-28 text-end">{money((unit_m - discount_m) * q, l)}</strong>
              <button type="button" aria-label={`${t("cart.remove")}: ${name}`} onClick={() => drop(p.id)} className="grid size-11 place-items-center rounded-full hover:bg-tint"><X aria-hidden size={20} /></button>
            </li>
          );
        })}
        {info.missing.map((id) => <li key={id} className="flex items-center justify-between gap-4 py-5"><span>{t("cart.gone")}</span><button type="button" onClick={() => drop(id)} className="min-h-11 underline underline-offset-4">{t("cart.remove")}</button></li>)}
      </ul>
      <aside className="flex h-fit flex-col gap-5 rounded-card border border-line bg-surface p-6">
        <Totals label={t("cart.total")} total={money(s.total, l)} rows={s.off ? [[t("cart.subtotal"), money(s.sub, l)], [t("cart.discount"), `−${money(s.off, l)}`]] : undefined} />
        <p className="text-muted">{t("cart.cash")}</p>
        {needLogin ? <><p className="font-semibold">{t("err.STUDENT_REQUIRED")}</p><ButtonLink href={`/${l}/login?next=/checkout`}>{t("shop.login")}</ButtonLink></>
          : info.missing.length || !info.items.length ? null : <ButtonLink href={`/${l}/checkout`}>{t("cart.checkout")}</ButtonLink>}
      </aside>
    </div>
  );
}

function ShopPicker({ shops, value, onChange, note }: { shops: ShopLite[]; value: string; onChange: (id: string) => void; note?: (id: string) => { ok: boolean; text: string } | null }) {
  const t = useT(), l = useLocale();
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 font-display text-2xl text-strong">{t("checkout.pickup")}</legend>
      {shops.map((s) => {
        const n = note?.(s.id);
        return (
          <label key={s.id} className={cx("flex cursor-pointer items-start gap-4 rounded-field border-2 bg-surface p-4", value === s.id ? "border-accent" : "border-line")}>
            <input type="radio" name="shop" value={s.id} checked={value === s.id} onChange={() => onChange(s.id)} className="mt-1 size-5 shrink-0 accent-accent" />
            <span className="flex flex-col"><strong className="text-lg text-strong">{pick(s, "name", l)}</strong>
              <span className="text-muted">{pick(s, "address", l) || `${t("shopinfo.address")} : ${t("shopinfo.soon")}`}</span>
              {pick(s, "hours", l) && <span className="whitespace-pre-line text-muted">{pick(s, "hours", l)}</span>}
              {n && <span className={cx("font-semibold", n.ok ? "text-[#0b5a3c]" : "text-danger")}>{n.text}</span>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
function Details({ me, emailNeeded }: { me: Me | null; emailNeeded: boolean }) {
  const t = useT();
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-2xl">{t("checkout.you")}</h2>
      <Field label={t("field.name")}><input name="name" autoComplete="name" defaultValue={me?.name} required className="field" /></Field>
      <Field label={t("field.phone")}><input name="phone" type="tel" autoComplete="tel" dir="ltr" defaultValue={me?.phone} required className="field rtl:text-right" /></Field>
      <Field label={t("field.email")} optional={emailNeeded ? undefined : t("upload.optional")}><input name="email" type="email" autoComplete="email" dir="ltr" defaultValue={me?.email} required={emailNeeded} className="field" /></Field>
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="whatsapp" defaultChecked={me?.whatsapp} className="size-5 shrink-0 accent-accent" />{t("checkout.whatsapp")}</label>
    </section>
  );
}
const read = (f: FormData, locale: string, key: string, shop: string) => ({ shop: shop || undefined, name: String(f.get("name")), phone: String(f.get("phone")), email: String(f.get("email")).trim(), whatsapp: f.get("whatsapp") === "on", note: String(f.get("note") ?? ""), agree: f.get("agree") === "on", locale, key });

export function Checkout({ shops, me }: { shops: ShopLite[]; me: Me | null }) {
  const t = useT(), l = useLocale(), router = useRouter(), { lines, info, loading } = useCartInfo(), a = useAction(), key = useRef(""), [shop, setShop] = useState(shops.length === 1 ? shops[0].id : ""), [placed, setPlaced] = useState(false);
  if (placed) return <Spinner />;
  if (!lines.length) return <Empty title={t("cart.empty")} sub={t("cart.emptySub")}><ButtonLink href={`/${l}/shop`}>{t("nav.shop")}</ButtonLink></Empty>;
  if (!info) return loading ? <Spinner /> : <Alert>{t("err.GENERIC")}</Alert>;
  const s = sums(info), short = (id: string) => info.items.filter((x) => (x.p.stock[id] ?? 0) < x.q).map((x) => pick(x.p, "name", l));
  if (!info.student && info.items.some((x) => x.p.department === "academic")) return <Empty title={t("err.STUDENT_REQUIRED")}><ButtonLink href={`/${l}/login?next=/checkout`}>{t("auth.login")}</ButtonLink><ButtonLink tone="outline" href={`/${l}/register`}>{t("auth.register")}</ButtonLink></Empty>;
  return (
    <form noValidate className="grid gap-10 lg:grid-cols-[1fr_22rem]" onSubmit={(e) => {
      e.preventDefault();
      key.current ||= crypto.randomUUID();
      const f = new FormData(e.currentTarget);
      a.run(() => reserve({ ...read(f, l, key.current, shop), items: lines }), (ref) => { setPlaced(true); setCart([]); router.push(`/${l}/order/${ref}?new=1`); });
    }}>
      <div className="flex max-w-2xl flex-col gap-10">
        <div className="flex flex-col gap-3">
          <ShopPicker shops={shops} value={shop} onChange={setShop} note={(id) => { const m = short(id); return m.length ? { ok: false, text: t("checkout.missing", { items: m.join(l === "ar" ? "، " : ", ") }) } : { ok: true, text: t("checkout.available") }; }} />
          {shops.every((x) => short(x.id).length > 0) && <p className="font-semibold">{t("checkout.split")}</p>}
        </div>
        <Details me={me} emailNeeded={false} />
        <Field label={t("field.note")} optional={t("upload.optional")}><textarea name="note" rows={3} maxLength={2000} className="field" /></Field>
      </div>
      <aside className="flex h-fit flex-col gap-5 rounded-card border border-line bg-surface p-6 lg:sticky lg:top-6">
        <ul className="flex flex-col gap-2">{info.items.map((x) => <li key={x.p.id} className="flex justify-between gap-4"><span>{pick(x.p, "name", l)} × {x.q}</span><span>{money((x.unit_m - x.discount_m) * x.q, l)}</span></li>)}</ul>
        <Totals label={t("cart.total")} total={money(s.total, l)} />
        <p className="text-muted">{t("cart.cash")}</p><Agree /><Alert>{a.error}</Alert>
        <button className={btn()} disabled={a.busy || (!!shop && short(shop).length > 0)}>{a.busy ? t("checkout.sending") : t("checkout.submit")}</button>
      </aside>
    </form>
  );
}

type Doc = { key: string; id?: string; name: string; pages?: number; progress: number; error?: string };
/** Sent files are remembered in this tab, so a reload or a change of page or language doesn't lose them. */
const KEPT = "papyrus-files";
const kept = (): string[] => { try { const v: unknown = JSON.parse(sessionStorage.getItem(KEPT) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; } };
const keep = (change: (ids: string[]) => string[]) => { try { sessionStorage.setItem(KEPT, JSON.stringify(change(kept()))); } catch { /* storage is switched off */ } };
const groups = ["format", "color", "sides", "paper", "quality", "binding"] as const;
const put = (url: string, file: File, onProgress: (p: number) => void) => new Promise<boolean>((done) => {
  const x = new XMLHttpRequest();
  x.open("PUT", url); x.setRequestHeader("content-type", "application/pdf");
  x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
  x.onload = () => done(x.status >= 200 && x.status < 300); x.onerror = () => done(false); x.onabort = () => done(false);
  x.send(file);
});

export function PrintForm({ services, fixed, options, shops, me, manual, maxMb, maxFiles }: { services: (Service & { shop_services: { shop_id: string }[] })[]; fixed?: string; options: PrintOption[]; shops: ShopLite[]; me: Me | null; manual: boolean; maxMb: number; maxFiles: number }) {
  const t = useT(), l = useLocale(), router = useRouter(), a = useAction(), key = useRef(""), input = useRef<HTMLInputElement>(null);
  const [service, setService] = useState(fixed ?? services.find((s) => s.slug === "document")?.id ?? services[0]?.id ?? ""), [docs, setDocs] = useState<Doc[]>([]), [over, setOver] = useState(false), [fileErr, setFileErr] = useState("");
  const [cfg, setCfg] = useState<Record<string, string>>(() => Object.fromEntries(groups.map((g) => { const o = options.filter((x) => x.grp === g); return [g, (o.find((x) => x.is_default) ?? o[0])?.code ?? ""]; })));
  const [fin, setFin] = useState<string[]>([]), [copies, setCopies] = useState(1), [pages, setPages] = useState(1), [shop, setShop] = useState(""), [want, setWant] = useState(false), [noFile, setNoFile] = useState(false), [est, setEst] = useState<{ key: string; v: Estimate | null }>({ key: "", v: null });
  const svc = services.find((s) => s.id === service), open = shops.filter((s) => svc?.shop_services.some((x) => x.shop_id === s.id)), ready = docs.filter((d) => d.pages && d.id), busyUp = docs.some((d) => !d.pages && !d.error);
  const config = { ...Object.fromEntries(Object.entries(cfg).filter(([, v]) => v)), finishing: fin, copies }, ask = JSON.stringify({ service, config: { ...config, pages }, pages: ready.length ? ready.map((d) => d.pages) : [pages] });
  useEffect(() => {
    if (manual) return;
    let live = true;
    const id = setTimeout(() => { void estimate(JSON.parse(ask)).then((r) => { if (live) setEst({ key: ask, v: r.ok ? r.data : null }); }).catch(() => {}); }, 300);
    return () => { live = false; clearTimeout(id); };
  }, [ask, manual]);

  useEffect(() => {
    const ids = kept();
    if (!ids.length) return;
    let live = true;
    void keptUploads(ids).then((r) => { if (live) setDocs((d) => [...r.filter((x) => !d.some((y) => y.id === x.id)).map((x) => ({ key: x.id, id: x.id, name: x.name, pages: x.pages, progress: 100 })), ...d]); }).catch(() => {});
    return () => { live = false; };
  }, []);

  async function add(files: FileList | null) {
    setFileErr("");
    const room = maxFiles - docs.filter((d) => !d.error).length, list = [...(files ?? [])];
    if (list.length > room) setFileErr(t("err.TOO_MANY_FILES"));
    await Promise.all(list.slice(0, Math.max(0, room)).map(async (file) => {
      const k = crypto.randomUUID(), upd = (p: Partial<Doc>) => setDocs((d) => d.map((x) => (x.key === k ? { ...x, ...p } : x)));
      setDocs((d) => [...d, { key: k, name: file.name, progress: 0 }]);
      if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") return upd({ error: t("err.NOT_PDF") });
      if (file.size > maxMb * 1048576) return upd({ error: t("err.TOO_BIG") });
      try {
        const s = await startUpload({ name: file.name, size: file.size });
        if (!s.ok) return upd({ error: errorText(t, s.error) });
        if (!(await put(s.data.url, file, (progress) => upd({ progress })))) return upd({ error: t("err.UPLOAD_FAILED") });
        upd({ progress: 100 });
        const r = await finishUpload(s.data.id);
        if (r.ok) keep((x) => [...x, s.data.id]);
        upd(r.ok ? { id: s.data.id, pages: r.data.pages } : { error: errorText(t, r.error) });
      } catch { upd({ error: t("err.UPLOAD_FAILED") }); }
    }));
    if (input.current) input.current.value = "";
  }
  const v = est.key === ask ? est.v : null, quote = manual || want || svc?.mode === "quote" || v?.quote;
  return (
    <form noValidate className="grid gap-10 lg:grid-cols-[1fr_22rem]" onSubmit={(e) => {
      e.preventDefault();
      key.current ||= crypto.randomUUID();
      const f = new FormData(e.currentTarget);
      a.run(() => requestPrint({ ...read(f, l, key.current, open.length === 1 ? open[0].id : shop), print: { service, docs: ready.map((d) => d.id), wantQuote: want, noFile: noFile && !docs.length, config: { ...config, pages } } }), (ref) => { keep(() => []); router.push(`/${l}/order/${ref}?new=1`); });
    }}>
      <div className="flex max-w-2xl flex-col gap-10">
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl">{t("print.files")}{svc?.mode === "quote" && <span className="font-body text-lg font-normal text-muted"> ({t("upload.optional")})</span>}</h2>
          <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void add(e.dataTransfer.files); }}
            className={cx("flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-accent p-8 text-center", over ? "bg-tint" : "bg-surface")}>
            <span className="text-lg font-bold text-strong">{t("upload.drop")}</span>
            <input ref={input} id="pdf" type="file" accept="application/pdf,.pdf" multiple className="peer sr-only" onChange={(e) => void add(e.target.files)} />
            <label htmlFor="pdf" className={cx(btn(), "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent")}>{t("upload.choose")}</label>
            <span className="text-muted">{t("upload.limit", { mb: maxMb, n: maxFiles })}</span>
          </div>
          <Alert>{fileErr}</Alert>
          {docs.length > 0 && <ul className="flex flex-col gap-2" aria-live="polite">{docs.map((d) => (
            <li key={d.key} className={cx("flex items-center gap-3 rounded-field border px-4 py-2", d.error ? "border-danger" : "border-line")}>
              <FileText aria-hidden size={22} className="shrink-0" />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold" dir="auto">{d.name}</span><span className={d.error ? "text-danger" : "text-muted"}>{d.error ?? (d.pages ? t("upload.pages", { n: d.pages }) : d.progress < 100 ? t("upload.sending", { p: d.progress }) : t("upload.checking"))}</span></span>
              <button type="button" aria-label={`${t("upload.remove")}: ${d.name}`} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-tint" onClick={() => { setDocs((x) => x.filter((y) => y.key !== d.key)); if (d.id) { keep((x) => x.filter((y) => y !== d.id)); void removeUpload(d.id); } }}><X aria-hidden size={20} /></button>
            </li>))}</ul>}
          {!docs.length && svc?.mode !== "quote" && <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="noFile" checked={noFile} onChange={(e) => setNoFile(e.target.checked)} className="size-5 shrink-0 accent-accent" />{t("print.noFile")}</label>}
          <p className="text-muted">{t("upload.private")}</p>
        </section>
        <section className="flex flex-col gap-5">
          <h2 className="text-2xl">{t("print.options")}</h2>
          {!fixed && <Field label={t("print.service")}><select value={service} onChange={(e) => { setService(e.target.value); setShop(""); }} className="field">{services.map((s) => <option key={s.id} value={s.id}>{pick(s, "name", l)}</option>)}</select></Field>}
          <div className="grid gap-5 sm:grid-cols-2">
            {groups.map((g) => { const o = options.filter((x) => x.grp === g); return o.length > 0 && <Field key={g} label={t(`print.${g}`)}><select value={cfg[g]} onChange={(e) => setCfg({ ...cfg, [g]: e.target.value })} className="field">{o.map((x) => <option key={x.id} value={x.code}>{pick(x, "name", l)}</option>)}</select></Field>; })}
            <Field label={t("print.copies")}><input type="number" min={1} max={5000} value={copies || ""} onChange={(e) => setCopies(Math.min(5000, Math.max(0, Number.parseInt(e.target.value, 10) || 0)))} className="field" /></Field>
            {ready.length === 0 && <Field label={t("print.pages")}><input type="number" min={1} max={5000} value={pages || ""} onChange={(e) => setPages(Math.min(5000, Math.max(0, Number.parseInt(e.target.value, 10) || 0)))} className="field" /></Field>}
          </div>
          {options.some((x) => x.grp === "finishing") && <fieldset><legend className="mb-1 font-semibold text-strong">{t("print.finishing")}</legend><div className="flex flex-wrap gap-x-6">{options.filter((x) => x.grp === "finishing").map((x) => <label key={x.id} className="flex min-h-11 items-center gap-2.5"><input type="checkbox" checked={fin.includes(x.code)} onChange={(e) => setFin(e.target.checked ? [...fin, x.code] : fin.filter((y) => y !== x.code))} className="size-5 accent-accent" />{pick(x, "name", l)}</label>)}</div></fieldset>}
          <Field label={t("print.note")} optional={t("upload.optional")}><textarea name="note" rows={3} maxLength={2000} placeholder={t("print.notePh")} className="field" /></Field>
        </section>
        <ShopPicker shops={open} value={open.length === 1 ? open[0].id : shop} onChange={setShop} />
        <Details me={me} emailNeeded />
      </div>
      <aside className="flex h-fit flex-col gap-5 rounded-card border border-line bg-surface p-6 lg:sticky lg:top-6" aria-live="polite">
        {quote
          ? <div className="flex flex-col gap-2"><h2 className="text-2xl">{t(manual ? "print.shopPrice" : "print.onQuote")}</h2><p className="text-muted">{t("print.onQuoteNote")}</p></div>
          : <div className="flex flex-col gap-3"><Totals label={t("print.estimate")} total={v ? money(v.total_m, l) : "…"} rows={v ? [[t("print.pages"), String(v.pages)], [t("print.copies"), String(v.copies)]] : undefined} /><p className="text-muted">{t("print.estimateNote")}</p></div>}
        {!manual && svc?.mode !== "quote" && !v?.quote && <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={want} onChange={(e) => setWant(e.target.checked)} className="size-5 shrink-0 accent-accent" />{t("print.wantQuote")}</label>}
        <p className="text-muted">{t("cart.cash")}</p><Agree /><Alert>{a.error}</Alert>
        <button className={btn()} disabled={a.busy || busyUp}>{a.busy ? t("checkout.sending") : t("print.send")}</button>
      </aside>
    </form>
  );
}
