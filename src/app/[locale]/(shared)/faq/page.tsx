import { notFound } from "next/navigation";
import { pick } from "@/i18n";
import { PageHead } from "@/components/bits";
import { infoMeta } from "@/components/info-page";
import { ButtonLink, Prose } from "@/components/ui";
import { getPage } from "@/lib/data";
import { lang, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { return infoMeta("faq", (await lang(params)).l); }
export default async function Faq({ params }: Params) {
  const { l, t } = await lang(params), p = await getPage("faq");
  if (!p) notFound();
  const [intro, ...qs] = pick(p, "body", l).split(/^## /m), list = qs.map((q) => { const i = q.indexOf("\n"); return { q: (i < 0 ? q : q.slice(0, i)).trim(), a: i < 0 ? "" : q.slice(i).trim() }; });
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: list.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) };
  return (
    <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <PageHead title={pick(p, "title", l)} />
      <div className="wrap flex flex-col gap-6 pb-16">{intro.trim() && <Prose text={intro.trim()} />}
        <div className="max-w-3xl border-t border-line">{list.map((x) => <details key={x.q} className="group border-b border-line"><summary className="flex min-h-14 items-center justify-between gap-4 py-3 text-xl font-bold text-strong marker:content-none">{x.q}<span aria-hidden className="text-2xl transition group-open:rotate-45">+</span></summary><div className="pb-5 text-lg"><Prose text={x.a} /></div></details>)}</div>
        <ButtonLink href={`/${l}/contact`} tone="outline" className="self-start">{t("contact.title")}</ButtonLink>
      </div></>
  );
}
