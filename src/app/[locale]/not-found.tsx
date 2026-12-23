import { headers } from "next/headers";
import { getT, isLocale } from "@/i18n";
import { Shell } from "@/components/shell";
import { ButtonLink, Empty } from "@/components/ui";
import { getExp } from "@/lib/page";
export default async function NotFound() {
  const h = (await headers()).get("x-locale"), l = isLocale(h) ? h : "fr", t = getT(l), exp = (await getExp()) ?? "customer";
  return <Shell exp={exp} l={l}><div className="wrap py-10"><Empty student={exp === "student"} title={t("notfound.title")} sub={t("notfound.sub")}><ButtonLink href={`/${l}`}>{t("nav.home")}</ButtonLink></Empty></div></Shell>;
}
