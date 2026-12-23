import { AuthFrame } from "@/components/auth-frame";
import { ForgotForm } from "@/components/forms";
import { lang, priv, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { return { title: (await lang(params)).t("auth.reset"), ...priv }; }
export default async function Page({ params }: Params) {
  const { l, t } = await lang(params);
  return <AuthFrame l={l} title={t("auth.reset")} sub={undefined}><ForgotForm /></AuthFrame>;
}
