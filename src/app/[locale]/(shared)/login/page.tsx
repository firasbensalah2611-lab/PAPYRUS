import { AuthFrame } from "@/components/auth-frame";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms";
import { getUser } from "@/lib/auth";
import { one } from "@/lib/page";
import { lang, priv, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { return { title: (await lang(params)).t("auth.loginTitle"), ...priv }; }
export default async function Page({ params, searchParams }: Params) {
  const { l, t } = await lang(params);
  // sp: the page to return to
  if (await getUser()) redirect(`/${l}/account`);
  return <AuthFrame l={l} title={t("auth.loginTitle")} sub={undefined}><LoginForm next={one((await searchParams).next)} /></AuthFrame>;
}
