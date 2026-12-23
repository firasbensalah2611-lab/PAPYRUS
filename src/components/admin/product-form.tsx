"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { getT, pick } from "@/i18n";
import { useLocale } from "@/i18n/client";
import { saveProduct } from "@/app/actions/admin";
import { Alert, btn, cx, Field } from "../ui";
import { Photos, ProductPicker, useA, useAct } from "./client";

type Opt = { value: string; label: string; year?: string };
export type ProductValues = {
  department: "academic" | "general"; name_fr: string; name_ar: string; name_en: string; desc_fr: string; desc_ar: string; desc_en: string; price: string; cost: string; sku: string; barcode: string; category_id: string; year_id: string; subject_id: string;
  is_package: boolean; package_tier: string; available: boolean; reservable: boolean; featured: boolean; low_stock: string; images: string[]; contents: { id: string; q: number; name: string }[];
};
/** Name, price, photo and category up front so a product takes seconds; everything else is folded away. */
export function ProductForm({ id, v, categories, years, subjects, shops, back }: { id: string | null; v: ProductValues; categories: Opt[]; years: Opt[]; subjects: Opt[]; shops: Opt[]; back: string }) {
  const a = useA(), l = useLocale(), t = getT(l), act = useAct(), router = useRouter(), [images, setImages] = useState(v.images), [pack, setPack] = useState(v.is_package), [contents, setContents] = useState(v.contents), [year, setYear] = useState(v.year_id), [round, setRound] = useState(0), academic = v.department === "academic";
  return (
    <form key={round} noValidate className="flex max-w-3xl flex-col gap-5" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k) ?? "").trim(), on = (k: string) => f.get(k) === "on", again = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "again";
      const data = { department: v.department, name_fr: g("name_fr"), name_ar: g("name_ar"), name_en: g("name_en"), desc_fr: g("desc_fr"), desc_ar: g("desc_ar"), desc_en: g("desc_en"), price: g("price"), cost: g("cost"), sku: g("sku"), barcode: g("barcode"), category_id: g("category_id"), university_id: "", year_id: g("year_id"), subject_id: g("subject_id"),
        is_package: pack, package_tier: pack ? g("package_tier") : "", available: on("available"), reservable: on("reservable"), featured: on("featured"), low_stock: g("low_stock"), images, contents: contents.map((c) => ({ id: c.id, q: c.q })), stock: Object.fromEntries(shops.map((s) => [s.value, g(`stock_${s.value}`)])) };
      act.run(() => saveProduct(id, data), () => { if (again) { setImages([]); setContents([]); setRound(round + 1); scrollTo(0, 0); } else router.push(back); router.refresh(); });
    }}>
      {!id && <p className="text-muted">{a("p.quick")}</p>}
      {act.done && <Alert tone="good">{a("saved")}</Alert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label={`${a("f.name")} (${a("l.fr")})`}><input name="name_fr" autoFocus={!id} defaultValue={v.name_fr} dir="ltr" className="field text-lg" /></Field></div>
        <Field label={a("f.price")}><input name="price" inputMode="decimal" dir="ltr" defaultValue={v.price} placeholder="0.000" className="field" /></Field>
        <Field label={a("f.category")} optional={a("optional")}><select name="category_id" defaultValue={v.category_id} className="field"><option value=""></option>{categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></Field>
        {academic && <><Field label={a("f.year")} optional={a("optional")}><select name="year_id" value={year} onChange={(e) => setYear(e.target.value)} className="field"><option value=""></option>{years.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></Field>
          <Field label={a("f.subject")} optional={a("optional")}><select name="subject_id" defaultValue={v.subject_id} className="field"><option value=""></option>{subjects.filter((s) => !year || s.year === year).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></Field></>}
      </div>
      <div className="flex flex-col gap-1.5"><span className="font-semibold text-strong">{a("f.photos")}</span><Photos value={images} onChange={setImages} /></div>
      {academic && <label className="flex min-h-11 items-center gap-3 font-semibold text-strong"><input type="checkbox" checked={pack} onChange={(e) => setPack(e.target.checked)} className="size-5 accent-accent" />{a("f.package")}</label>}
      {pack && <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5"><Field label={a("f.tier")}><select name="package_tier" defaultValue={v.package_tier || "basic"} className="field">{(["basic", "practice", "exam", "complete"] as const).map((x) => <option key={x} value={x}>{t(`tier.${x}`)}</option>)}</select></Field>
        <ProductPicker label={a("f.contents")} noPackages onPick={(p) => setContents((c) => (c.some((x) => x.id === p.id) ? c : [...c, { id: p.id, q: 1, name: pick(p, "name", l) }]))} /><p className="text-[0.95rem] text-muted">{a("f.contentsHint")}</p>
        <ul>{contents.map((c) => <li key={c.id} className="flex items-center gap-3 py-1"><span className="flex-1 font-semibold">{c.name}</span><input aria-label={`${a("in.qty")}, ${c.name}`} inputMode="numeric" value={c.q} onChange={(e) => setContents(contents.map((x) => (x.id === c.id ? { ...x, q: Math.min(100, Math.max(1, Number.parseInt(e.target.value, 10) || 1)) } : x)))} className="field !w-20 text-center" /><button type="button" aria-label={`${a("delete")}: ${c.name}`} onClick={() => setContents(contents.filter((x) => x.id !== c.id))} className="grid size-11 place-items-center"><X aria-hidden size={18} /></button></li>)}</ul></div>}
      {!id && !pack && <fieldset><legend className="mb-1.5 font-semibold text-strong">{a("f.stock")}</legend><div className="grid gap-4 sm:grid-cols-2">{shops.map((s) => <label key={s.value} className="flex items-center justify-between gap-4 rounded-field border border-line bg-surface p-3"><span>{s.label}</span><input name={`stock_${s.value}`} inputMode="numeric" dir="ltr" className="field !w-24 text-center" placeholder="0" /></label>)}</div></fieldset>}
      <details open={!!id} className="rounded-card border border-line bg-surface p-5"><summary className="font-bold text-strong">{a("f.more")}</summary>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label={`${a("f.name")} (${a("l.ar")})`} optional={a("optional")}><input name="name_ar" dir="rtl" defaultValue={v.name_ar} className="field" /></Field><Field label={`${a("f.name")} (${a("l.en")})`} optional={a("optional")}><input name="name_en" dir="ltr" defaultValue={v.name_en} className="field" /></Field>
          {!pack && <Field label={a("f.cost")} hint={a("f.costHint")} optional={a("optional")}><input name="cost" inputMode="decimal" dir="ltr" defaultValue={v.cost} className="field" /></Field>}
          <Field label={a("f.lowStock")} optional={a("optional")}><input name="low_stock" inputMode="numeric" dir="ltr" defaultValue={v.low_stock} className="field" /></Field>
          <Field label={a("f.sku")} optional={a("optional")}><input name="sku" dir="ltr" defaultValue={v.sku} className="field" /></Field><Field label={a("f.barcode")} optional={a("optional")}><input name="barcode" dir="ltr" defaultValue={v.barcode} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} className="field" /></Field>
          {(["fr", "ar", "en"] as const).map((g) => <div key={g} className="sm:col-span-2"><Field label={`${a("f.desc")} (${a(`l.${g}`)})`} optional={a("optional")}><textarea name={`desc_${g}`} rows={3} dir={g === "ar" ? "rtl" : "ltr"} defaultValue={v[`desc_${g}`]} className="field" /></Field></div>)}
          <div className={cx("flex flex-col sm:col-span-2")}>{(["available", "reservable", "featured"] as const).map((k) => <label key={k} className="flex min-h-11 items-center gap-3"><input type="checkbox" name={k} defaultChecked={v[k]} className="size-5 accent-accent" />{a(`f.${k}`)}</label>)}</div>
        </div></details>
      <Alert>{act.error}</Alert>
      <div className="flex flex-wrap gap-3"><button className={btn("solid", true)} disabled={act.busy}>{act.busy ? a("working") : a("save")}</button>{!id && <button value="again" className={btn("outline", true)} disabled={act.busy}>{a("p.saveAnother")}</button>}<Link href={back} className={btn("soft", true)}>{a("cancel")}</Link></div>
    </form>
  );
}
