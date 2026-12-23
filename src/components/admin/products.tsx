import Link from "next/link";
import { notFound } from "next/navigation";
import { pick, type SiteKey } from "@/i18n";
import { isId, panel, span } from "@/lib/admin/panel";
import { productQuery } from "@/lib/admin/queries";
import { money, moneyInput } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { Params } from "@/lib/page";
import { btn } from "../ui";
import { ImportCsv, ProductRowActions } from "./client";
import { Export, Filters, Head, Pages, Panel, Table, Tabs } from "./parts";
import { ProductForm, type ProductValues } from "./product-form";
import { readTable, Records } from "./records";

type Dep = "academic" | "general";
/** Academic Store and General Shop are the same screen over two separate catalogues. */
export async function ProductsPage({ props, dep }: { props: Params; dep: Dep }) {
  const c = await panel(props, dep), { a, t, l, sp } = c, tabs = dep === "academic" ? (["products", "packages", "universities", "years", "subjects", "categories"] as const) : (["products", "categories"] as const);
  const tab = tabs.find((x) => x === sp.tab) ?? "products", label = { products: a("p.products"), packages: a("p.packages"), universities: a("r.universities"), years: a("r.academic_years"), subjects: a("r.subjects"), categories: a("r.categories") };
  const nav = <Tabs items={tabs.map((x) => ({ href: `${c.base}${x === "products" ? "" : `?tab=${x}`}`, label: label[x], on: x === tab }))} />;
  if (tab !== "products" && tab !== "packages") return <><Head title={a(`m.${dep}`)} />{nav}<Records l={l} name={tab === "years" ? "academic_years" : tab} filter={tab === "categories" ? (r) => r.department === dep : undefined} query={tab === "categories" ? `?department=${dep}` : ""} /></>;
  const [{ data, count }, cats, subjects] = await Promise.all([productQuery(c.sb, dep, c).range(...span(c.page)), readTable("categories", "sort"), dep === "academic" ? readTable("subjects", "sort") : []]);
  const { data: virtual } = tab === "packages" && data?.length ? await c.sb.from("catalog").select("id, stock").in("id", data.map((p) => p.id)) : { data: null };
  return (
    <>
      <Head title={a(`m.${dep}`)}><Export l={l} kind={dep} url={c.url} /><Link href={`${c.base}/new${tab === "packages" ? "?package=1" : ""}`} className={btn("solid", true)}>{a("p.new")}</Link></Head>
      {nav}
      <Filters l={l} sp={sp} keep={["tab"]} search={a("f.name")} selects={[{ name: "category", label: a("f.category"), options: cats.filter((x) => x.department === dep).map((x) => ({ value: String(x.id), label: pick(x, "name", l) })) }, ...(dep === "academic" ? [{ name: "subject", label: a("f.subject"), options: subjects.map((x) => ({ value: String(x.id), label: pick(x, "name", l) })) }] : []), { name: "archived", label: a("archived"), options: [{ value: "1", label: a("archived") }] }]} />
      <Panel className="mb-5"><Table none={a("none")} end={[3, 4]} heads={["", a("f.name"), a("f.category"), a("f.price"), a("p.available"), ""]} rows={(data ?? []).map((p) => {
        const img = [...p.product_images].sort((x, y) => x.sort - y.sort)[0], stock = p.is_package ? Object.entries((virtual?.find((v) => v.id === p.id)?.stock ?? {}) as Record<string, number>) : p.inventory.map((i) => [i.shop_id, i.on_hand - i.reserved] as const);
        return { key: p.id, muted: !p.available, cells: [
          // eslint-disable-next-line @next/next/no-img-element
          img ? <img key="i" src={mediaUrl(img.path)!} alt="" className="size-12 rounded-[5px] border border-line bg-white object-contain" /> : null,
          <span key="n"><strong className="text-strong">{pick(p, "name", l)}</strong><span className="block text-[0.9rem] text-muted"><span dir="ltr">{p.sku}</span>{p.package_tier && ` · ${t(`tier.${p.package_tier}` as SiteKey)}`}{!p.available && ` · ${a("p.hidden")}`}</span></span>, pick(p.subjects ?? p.categories, "name", l) || "–", money(p.price_m, l),
          <span key="s">{stock.length ? stock.filter(([id]) => c.mine.some((s) => s.id === id)).map(([id, n]) => <span key={id} className="block whitespace-nowrap">{c.mine.length > 1 && <span className="text-muted">{c.shopName(id)}: </span>}{n}</span>) : "0"}</span>, <ProductRowActions key="x" id={p.id} archived={p.archived} edit={c.base} sold={p.sold_count > 0} />] };
      })} /><Pages l={l} page={c.page} count={count ?? 0} url={c.url} /></Panel>
      {tab === "products" && <ImportCsv department={dep} />}
    </>
  );
}
export async function ProductPage({ props, dep }: { props: Params<{ id: string }>; dep: Dep }) {
  const c = await panel(props, dep), { a, l, sb } = c, { id } = await props.params, fresh = id === "new";
  if (!fresh && !isId(id)) notFound();
  const [cats, years, subjects, { data: p }, { data: parts }] = await Promise.all([readTable("categories", "sort"), dep === "academic" ? readTable("academic_years", "number") : [], dep === "academic" ? readTable("subjects", "sort") : [],
    fresh ? { data: null } : sb.from("products").select("*, product_costs(cost_m), product_images(path,sort)").eq("id", id).eq("department", dep).maybeSingle(), fresh ? { data: null } : sb.from("package_items").select("product_id, qty").eq("package_id", id)]);
  if (!fresh && !p) notFound();
  const { data: inside } = parts?.length ? await sb.from("products").select("id, name_fr, name_ar, name_en").in("id", parts.map((x) => x.product_id)) : { data: [] }, s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  const v: ProductValues = {
    department: dep, name_fr: s(p?.name_fr), name_ar: s(p?.name_ar), name_en: s(p?.name_en), desc_fr: s(p?.desc_fr), desc_ar: s(p?.desc_ar), desc_en: s(p?.desc_en), price: moneyInput(p?.price_m), cost: moneyInput(p?.product_costs?.cost_m), sku: s(p?.sku), barcode: s(p?.barcode), category_id: s(p?.category_id), year_id: s(p?.year_id), subject_id: s(p?.subject_id),
    is_package: p?.is_package ?? c.sp.package === "1", package_tier: s(p?.package_tier), available: p?.available ?? true, reservable: p?.reservable ?? true, featured: p?.featured ?? false, low_stock: s(p?.low_stock), images: [...(p?.product_images ?? [])].sort((x, y) => x.sort - y.sort).map((x) => x.path), contents: (parts ?? []).map((x) => ({ id: x.product_id, q: x.qty, name: pick(inside?.find((i) => i.id === x.product_id), "name", l) })),
  };
  const opt = (x: Record<string, unknown>) => ({ value: String(x.id), label: pick(x, "name", l), year: x.year_id ? String(x.year_id) : undefined });
  return <><Head title={p ? pick(p, "name", l) : a("p.new")} /><ProductForm id={p?.id ?? null} v={v} categories={cats.filter((x) => x.department === dep).map(opt)} years={years.map(opt)} subjects={subjects.map(opt)} shops={c.opts} back={c.base} /></>;
}
