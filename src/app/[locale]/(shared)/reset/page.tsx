import { AuthFrame } from "@/components/auth-frame";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/components/forms";
import { getUser } from "@/lib/auth";
import { lang, priv, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { return { title: (await lang(params)).t("auth.newPassword"), ...priv }; }
export default async function Page({ params }: Params) {
  const { l, t } = await lang(params);
  if (!(await getUser())) redirect(`/${l}/forgot`);
  return <AuthFrame l={l} title={t("auth.newPassword")} sub={undefined}><PasswordForm /></AuthFrame>;
}
