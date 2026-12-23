import { AuthFrame } from "@/components/auth-frame";
import { ConfirmForm } from "@/components/forms";
import { one } from "@/lib/page";
import { lang, priv, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { return { title: (await lang(params)).t("auth.confirmTitle"), ...priv }; }
export default async function Page({ params, searchParams }: Params) {
  const { l, t } = await lang(params);
  const sp = await searchParams;
  return <AuthFrame l={l} title={t("auth.confirmTitle")} sub={undefined}><ConfirmForm token={one(sp.token_hash) ?? ""} type={one(sp.type) ?? ""} next={one(sp.next)} /></AuthFrame>;
}
