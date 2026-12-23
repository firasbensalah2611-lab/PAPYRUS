import Link from "next/link";
import { notFound } from "next/navigation";
import { pick } from "@/i18n";
import { PageHead } from "@/components/bits";
import { PrintForm } from "@/components/checkout";
import { getPrintOptions, getServices, getSettings, getShops } from "@/lib/data";
import { getMe } from "@/lib/me";
import { lang, meta, type Params } from "@/lib/page";

type P = Params<{ slug: string }>;
const find = async (slug: string) => (await getServices()).find((s) => s.slug === slug);
export async function generateMetadata({ params }: P) { const { l } = await lang(params), s = await find((await params).slug); return s ? meta(l, `/printing/${s.slug}`, pick(s, "name", l), pick(s, "desc", l)) : {}; }
export default async function Service({ params }: P) {
  const { l, t } = await lang(params), s = await find((await params).slug);
  if (!s) notFound();
  const [services, options, shops, set, me] = await Promise.all([getServices(), getPrintOptions(), getShops(), getSettings(), getMe()]);
  return (
    <><PageHead title={pick(s, "name", l)} sub={pick(s, "desc", l)}><p className="mt-3 flex flex-wrap gap-x-6 font-bold text-accent"><span>{t(set.manual_print_price ? "print.shopPrice" : s.mode === "quote" ? "print.quote" : "print.calc")}</span>{s.prep_hours && <span>{t("print.prep", { n: s.prep_hours })}</span>}</p></PageHead>
      <div className="wrap pb-16"><PrintForm key={s.id} services={services} fixed={s.id} options={options} shops={shops} me={me} manual={set.manual_print_price} maxMb={set.upload_max_mb} maxFiles={set.upload_max_files} />
        <nav aria-label={t("print.other")} className="mt-16 border-t border-line pt-6"><h2 className="mb-2 text-2xl">{t("print.other")}</h2><div className="flex flex-wrap gap-x-6">{services.filter((x) => x.id !== s.id).map((x) => <Link key={x.id} href={`/${l}/printing/${x.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{pick(x, "name", l)}</Link>)}</div></nav>
      </div></>
  );
}
