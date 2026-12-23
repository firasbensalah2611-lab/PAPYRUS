import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LangSwitch } from "@/components/chrome";
import { ChooseLink } from "@/components/choose";
import { FacultyLogo } from "@/components/shell";
import { Art, cx, Logo } from "@/components/ui";
import { getSettings } from "@/lib/data";
import { mediaUrl } from "@/lib/media";
import { getExp, lang, meta, type Params } from "@/lib/page";
import { env } from "@/lib/env";

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { l, t } = await lang(params);
  return { ...meta(l, "", t("welcome.title"), t("welcome.sub")), title: { absolute: t("welcome.title") } };
}
export default async function Welcome({ params, searchParams }: Params) {
  const { l, t } = await lang(params);
  const [exp, settings, sp] = await Promise.all([getExp(), getSettings(), searchParams]);
  if (exp && !sp.choose) redirect(`/${l}${exp === "student" ? "/student" : "/home"}`);
  const { business } = settings;
  const half = (kind: "customer" | "student") => {
    const s = kind === "student";
    return (
      <section data-exp={kind} className={cx("group flex flex-1 flex-col justify-between overflow-hidden font-body", s ? "bg-lavender text-plum" : "bg-navy text-white")}>
        <div className="flex flex-col items-start gap-3 px-[clamp(1.25rem,4vw,3.5rem)] pt-8 pb-6 sm:pt-10">
          <h2 className={cx("text-[clamp(2rem,3.6vw,3.1rem)]", !s && "!text-white")}>{t(s ? "welcome.student" : "welcome.customer")}</h2>
          <p className="mb-3 max-w-md text-lg">{t(s ? "welcome.studentSub" : "welcome.customerSub")}</p>
          <ChooseLink exp={kind} href={`/${l}${s ? "/student" : "/home"}`} className={cx("inline-flex min-h-13 items-center bg-white px-7 text-[1.06rem] font-bold transition hover:brightness-95", s ? "rounded-full text-plum" : "rounded text-navy")}>{t(s ? "welcome.studentCta" : "welcome.customerCta")}</ChooseLink>
          {s && <FacultyLogo settings={settings} l={l} className="mt-3" />}
        </div>
        <Art name={s ? "desk" : "counter"} eager className="block transition duration-500 group-hover:scale-[1.015] max-md:-mt-8 max-md:h-40 max-md:self-end md:w-full" />
      </section>
    );
  };
  return (
    <main className="flex min-h-dvh flex-col bg-white font-body text-navy">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: business.name, url: env.siteUrl, ...(business.logo ? { logo: mediaUrl(business.logo) } : {}), sameAs: [business.facebook, business.instagram].filter(Boolean) }).replace(/</g, "\\u003c") }} />
      <header className="flex items-center justify-between px-[clamp(1.25rem,4vw,3.5rem)] py-4"><Logo name={business.name} src={mediaUrl(business.logo)} /><LangSwitch langs={settings.languages} /></header>
      <div className="px-6 pt-4 pb-9 text-center sm:pt-6 sm:pb-11"><h1 className="text-[clamp(2.4rem,5.4vw,4.5rem)]">{t("welcome.title")}</h1><p className="mt-3 text-xl text-muted">{t("welcome.sub")}</p></div>
      <div className="flex flex-1 flex-col md:flex-row">{half("customer")}{half("student")}</div>
    </main>
  );
}
