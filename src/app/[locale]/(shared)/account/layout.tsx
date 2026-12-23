import { redirect } from "next/navigation";
import { NavLinks } from "@/components/chrome";
import { btn } from "@/components/ui";
import { logout } from "@/app/actions/auth";
import { getStudent, getUser } from "@/lib/auth";
import { lang, priv } from "@/lib/page";
export const metadata = priv;
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { l, t } = await lang(params);
  if (!(await getUser())) redirect(`/${l}/login?next=/account`);
  if (!(await getStudent())) redirect(`/${l}/admin`); // team accounts have no student profile
  return (
    <div className="wrap py-8 sm:py-12">
      <div className="no-print mb-9 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-3">
        <nav aria-label={t("nav.account")} className="flex flex-wrap gap-x-7"><NavLinks items={[{ href: `/${l}/account`, label: t("nav.account") }, { href: `/${l}/account/orders`, label: t("account.orders") }, { href: `/${l}/account/favorites`, label: t("account.favorites") }, { href: `/${l}/account/profile`, label: t("account.profile") }]} /></nav>
        <form action={logout.bind(null, l)}><button className={btn("ghost", true)}>{t("auth.logout")}</button></form>
      </div>
      {children}
    </div>
  );
}
