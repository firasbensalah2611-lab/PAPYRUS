import Link from "next/link";
import { pick } from "@/i18n";
import { PageHead } from "@/components/bits";
import { ServiceIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui";
import { getServices, getSettings } from "@/lib/data";
import { lang, meta, type Params } from "@/lib/page";

export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/printing", t("print.title"), t("print.sub")); }
export default async function Printing({ params }: Params) {
  const { l, t } = await lang(params), [services, set] = await Promise.all([getServices(), getSettings()]);
  return (
    <><PageHead title={t("print.title")} sub={t("print.sub")}><ButtonLink href={`/${l}/upload`} className="mt-6">{t("home.upload")}</ButtonLink></PageHead>
      <div className="wrap grid gap-x-8 pb-16 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <Link key={s.id} href={`/${l}/printing/${s.slug}`} className="group flex gap-5 border-t-2 border-navy py-7"><ServiceIcon name={s.icon} />
            <span className="flex flex-1 flex-col gap-1.5"><span className="font-display text-[1.45rem] leading-tight text-strong underline-offset-4 group-hover:underline">{pick(s, "name", l)}</span><span className="text-muted">{pick(s, "desc", l)}</span><span className="mt-1 font-bold text-accent">{t(set.manual_print_price ? "print.shopPrice" : s.mode === "quote" ? "print.quote" : "print.calc")}</span></span></Link>
        ))}
      </div></>
  );
}
