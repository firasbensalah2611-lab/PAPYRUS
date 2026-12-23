import { redirect } from "next/navigation";
import { LangSwitch } from "@/components/chrome";
import { LoginForm } from "@/components/forms";
import { Card, Logo } from "@/components/ui";
import { getStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { mediaUrl } from "@/lib/media";
import { lang, one, priv, type Params } from "@/lib/page";

export async function generateMetadata({ params }: Params) { return { title: (await lang(params)).t("announce.staff"), ...priv }; }
export default async function AdminLogin({ params, searchParams }: Params) {
  const { l, t } = await lang(params), next = one((await searchParams).next);
  if (await getStaff()) redirect(`/${l}/admin`);
  const { business, languages } = await getSettings();
  return (
    <main data-exp="admin" className="grid min-h-dvh place-items-center bg-bg p-5 font-body text-ink">
      <div className="flex w-full max-w-md flex-col gap-6"><div className="flex items-center justify-between"><Logo name={business.name} src={mediaUrl(business.logo)} /><LangSwitch langs={languages} /></div><Card><h1 className="mb-5 text-2xl">{t("announce.staff")}</h1><LoginForm staff next={next?.startsWith("/admin") ? next : "/admin"} /></Card></div>
    </main>
  );
}
