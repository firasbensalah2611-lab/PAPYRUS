import { notFound } from "next/navigation";
import { pick, type Locale } from "@/i18n";
import { getPage, getSettings } from "@/lib/data";
import { meta } from "@/lib/page";
import { PageHead } from "./bits";
import { Prose } from "./ui";

export async function infoMeta(slug: string, l: Locale) { const p = await getPage(slug); return p ? meta(l, `/${slug}`, pick(p, "title", l), pick(p, "body", l).replace(/^## /gm, "").slice(0, 155)) : {}; }
export async function InfoPage({ slug, l }: { slug: string; l: Locale }) {
  const [p, set] = await Promise.all([getPage(slug), getSettings()]);
  if (!p) notFound();
  return <><PageHead title={pick(p, "title", l)} /><div className="wrap pb-16 text-lg"><Prose text={pick(p, "body", l).replaceAll("{{retention_days}}", String(set.document_retention_days))} /></div></>;
}
