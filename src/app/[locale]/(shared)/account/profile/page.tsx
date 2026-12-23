import { ProfileForm } from "@/components/forms";
import { ButtonLink, Card } from "@/components/ui";
import { getStudent } from "@/lib/auth";
import { getYears } from "@/lib/data";
import { lang, type Params } from "@/lib/page";
export default async function Profile({ params }: Params) { const { l, t } = await lang(params); return <><h1 className="mb-6 text-4xl">{t("account.profile")}</h1><Card className="max-w-xl"><ProfileForm student={(await getStudent())!} years={await getYears()} /></Card><ButtonLink href={`/${l}/reset`} tone="outline" small className="mt-6">{t("account.password")}</ButtonLink></>; }
