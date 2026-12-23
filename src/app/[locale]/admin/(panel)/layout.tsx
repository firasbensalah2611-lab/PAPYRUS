import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { LangSwitch, MobileMenu } from "@/components/chrome";
import { SideNav } from "@/components/admin/side-nav";
import { btn, Logo } from "@/components/ui";
import { getA } from "@/i18n/admin";
import { pick } from "@/i18n";
import { allowed, daily, modules } from "@/lib/admin/panel";
import { getStaff } from "@/lib/auth";
import { getSettings, getShops } from "@/lib/data";
import { mediaUrl } from "@/lib/media";
import { lang, priv } from "@/lib/page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { const { t } = await lang(params); return { title: t("announce.staff"), ...priv }; }
export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { l, t } = await lang(params), a = getA(l), s = await getStaff();
  if (!s) redirect(`/${l}/admin/login`);
  const [{ business, languages }, shops] = await Promise.all([getSettings(), getShops()]);
  const open = modules.filter((m) => allowed(s, m[0])), item = (m: (typeof modules)[number]) => ({ href: `/${l}/admin${m[1]}`, label: a(`m.${m[0]}`) });
  const groups = (["sales", "catalog", "money", "site"] as const).map((g) => ({ label: a(`g.${g}`), items: open.filter((m) => m[3] === g && !daily.includes(m[0])).map(item) })).filter((g) => g.items.length);
  const main = daily.flatMap((k) => open.filter((m) => m[0] === k).map(item)), more = { label: a("more"), groups };
  const place = shops.find((x) => x.id === s.shop_id);
  return (
    <div data-exp="admin" className="min-h-dvh bg-bg font-body text-ink lg:grid lg:grid-cols-[16.5rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:bg-white focus:p-3">{t("nav.skip")}</a>
      <aside className="no-print sticky top-0 hidden h-dvh flex-col gap-4 overflow-y-auto bg-night px-3 py-5 text-[#d5ddea] lg:flex"><Link href={`/${l}/admin`} className="px-3"><Logo light name={business.name} src={mediaUrl(business.logo)} /></Link><SideNav items={main} more={more} label={t("nav.menu")} /></aside>
      <div className="flex min-w-0 flex-col">
        <header className="no-print flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2 sm:px-7">
          <div className="flex min-w-0 items-center gap-2"><MobileMenu items={main} more={more} extra={[{ href: `/${l}`, label: a("site") }]} langs={languages} className="lg:hidden" /><p className="truncate"><strong className="text-strong">{s.full_name}</strong><span className="text-muted max-sm:hidden"> · {a(`role.${s.role}`)}{place ? ` · ${pick(place, "name", l)}` : ""}</span></p></div>
          <div className="flex items-center gap-1"><LangSwitch langs={languages} className="max-sm:hidden" /><Link href={`/${l}/home`} className={`${btn("ghost", true)} max-md:!hidden`}>{a("site")}</Link><form action={logout.bind(null, l)}><button className={btn("ghost", true)}>{a("logout")}</button></form></div>
        </header>
        <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-7 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
