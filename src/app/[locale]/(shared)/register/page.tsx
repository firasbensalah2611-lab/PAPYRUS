import { AuthFrame } from "@/components/auth-frame";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/forms";
import { getUser } from "@/lib/auth";
import { getYears } from "@/lib/data";
import { lang, priv, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { return { title: (await lang(params)).t("auth.registerTitle"), ...priv }; }
export default async function Page({ params }: Params) {
  const { l, t } = await lang(params);
  if (await getUser()) redirect(`/${l}/account`);
  return <AuthFrame l={l} title={t("auth.registerTitle")} sub={t("auth.registerSub")}><RegisterForm years={await getYears()} /></AuthFrame>;
}
