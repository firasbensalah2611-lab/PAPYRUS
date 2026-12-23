import Link from "next/link";
import { CircleUserRound } from "lucide-react";
import { getT, pick, type Locale } from "@/i18n";
import { getStaff, getUser } from "@/lib/auth";
import { getBanner, getSettings, type Settings } from "@/lib/data";
import { mediaUrl } from "@/lib/media";
import type { Exp } from "@/lib/page";
import { CartLink } from "./cart";
import { LangSwitch, MobileMenu, NavLinks, RememberExp } from "./chrome";
import { cx, Logo } from "./ui";

/** Names the faculty the shop serves. Hidden from Website Content, and always worded as independent. */
export function FacultyLogo({ settings, l, className }: { settings: Settings; l: Locale; className?: string }) {
  const f = settings.faculty_logo, src = f.show ? mediaUrl(f.path) : null, t = getT(l);
  if (!src) return null;
  return (
    <span className={cx("inline-flex items-center gap-3 rounded-2xl bg-white py-2 ps-2.5 pe-4 text-plum", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={t("faculty.alt")} width={70} height={117} className="h-[4.25rem] w-auto" />
      <span className="max-w-[13rem] text-start text-[0.97rem] leading-snug font-bold">{t("faculty.for")}</span>
    </span>
  );
}

export async function Shell({ exp, l, children }: { exp: Exp; l: Locale; children: React.ReactNode }) {
  const t = getT(l), student = exp === "student", p = (x: string) => `/${l}${x}`;
  const [settings, user, banner] = await Promise.all([getSettings(), getUser(), getBanner(exp)]);
  const staff = user ? await getStaff() : null;
  const { business, languages } = settings;
  const main = student
    ? [[p("/student"), t("nav.studentHome")], [p("/student/years"), t("nav.years")], [p("/student/subjects"), t("nav.subjects")], [p("/student/materials"), t("nav.materials")], [p("/student/exams"), t("nav.exams")], [p("/student/exam-prep"), t("nav.examPrep")], [p("/student/packages"), t("nav.packages")], [p("/account/orders"), t("nav.reservations")], [p("/account"), t("nav.account")]]
    : [[p("/home"), t("nav.home")], [p("/shop"), t("nav.shop")], [p("/printing"), t("nav.printing")], [p("/upload"), t("nav.upload")], [p("/locations"), t("nav.locations")], [p("/track"), t("nav.track")], [p("/contact"), t("nav.contact")]];
  const info = [[p("/about"), t("nav.about")], [p("/locations"), t("nav.locations")], [p("/contact"), t("nav.contact")], [p("/faq"), t("nav.faq")], [p("/track"), t("nav.track")], [p("/terms"), t("nav.terms")], [p("/privacy"), t("nav.privacy")], [p("/cookies"), t("nav.cookies")]];
  const nav = main.map(([href, label]) => ({ href, label })), more = info.map(([href, label]) => ({ href, label }));
  const swap = { href: student ? p("/home") : p("/student"), label: t(student ? "nav.toCustomer" : "nav.toStudent") };
  const account = { href: p("/account"), label: t("nav.account") }, dash = staff ? [{ href: p("/admin"), label: t("announce.staff") }] : [];
  const name = business.name, logo = mediaUrl(business.logo), home = student ? p("/student") : p("/home");
  const tools = (
    <div className="flex items-center gap-1">
      <LangSwitch langs={languages} className="max-sm:hidden" />
      <Link href={account.href} aria-label={account.label} className="grid size-11 place-items-center rounded-full hover:bg-tint"><CircleUserRound aria-hidden size={24} /></Link>
      <CartLink />
      <MobileMenu items={nav} extra={[...(student ? [] : [account]), ...dash, swap, ...more.filter((m) => !nav.some((n) => n.href === m.href))]} langs={languages} className={student ? "lg:hidden" : "xl:hidden"} />
    </div>
  );
  return (
    <div data-exp={exp} className="flex min-h-dvh flex-col bg-bg font-body text-ink">
      <RememberExp exp={exp} />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:bg-white focus:p-3">{t("nav.skip")}</a>
      {banner && <p className={cx("no-print px-4 py-2.5 text-center font-semibold", student ? "bg-mint text-plum" : "bg-teal text-white")}>{banner.link ? <Link href={p(banner.link)} className="underline underline-offset-4">{pick(banner, "text", l)}</Link> : pick(banner, "text", l)}</p>}
      {student ? (
        <header className="no-print bg-lavender">
          <div className="wrap flex items-center justify-between gap-3 pt-4">
            <Link href={home} aria-label={name}><Logo student name={name} src={logo} /></Link>
            <div className="flex items-center gap-2">
              {dash.length > 0 && <Link href={dash[0].href} className="hidden min-h-11 items-center px-3 font-bold underline underline-offset-4 lg:inline-flex">{dash[0].label}</Link>}
              <Link href={swap.href} className="hidden min-h-11 items-center rounded-full bg-white px-5 text-base font-bold lg:inline-flex">{swap.label}</Link>{tools}
            </div>
          </div>
          <nav aria-label={t("nav.menu")} className="wrap hidden pt-4 pb-2 lg:block"><div className="flex flex-wrap justify-between rounded-[1.75rem] bg-white px-2.5 py-1.5"><NavLinks items={nav} pill /></div></nav>
        </header>
      ) : (
        <>
          <Link href={swap.href} className="no-print flex min-h-11 items-center justify-center bg-lavender px-4 py-2 text-center text-[0.97rem] font-semibold text-plum underline-offset-4 hover:underline">{swap.label}</Link>
          <header className="no-print border-b border-line">
            <div className="wrap flex items-center justify-between gap-6 py-3">
              <Link href={home} aria-label={name}><Logo name={name} src={logo} /></Link>
              <nav aria-label={t("nav.menu")} className="hidden gap-x-5 xl:flex"><NavLinks items={nav} /></nav>
              <div className="flex items-center gap-2">{dash.length > 0 && <Link href={dash[0].href} className="hidden min-h-11 items-center font-semibold underline underline-offset-4 2xl:inline-flex">{dash[0].label}</Link>}{tools}</div>
            </div>
          </header>
        </>
      )}
      <main id="main" className="flex-1">{children}</main>
      <footer className={cx("no-print", student ? "bg-plum text-white" : "bg-night text-[#d5ddea]")}>
        <div className="wrap flex flex-wrap items-start justify-between gap-x-16 gap-y-8 py-12">
          <div className="flex max-w-sm flex-col items-start gap-4">
            <Logo light student={student} name={name} src={logo} />
            <p>{pick(business, "tagline", l)}</p>
            {student && settings.faculty_logo.show && <><FacultyLogo settings={settings} l={l} /><p className="text-[0.95rem] opacity-85">{t("faculty.note")}</p></>}
          </div>
          <nav aria-label={t("nav.explore")} className="grid grid-cols-1 gap-x-10 min-[420px]:grid-cols-2">{nav.map((i) => <Link key={i.href} href={i.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{i.label}</Link>)}</nav>
          <nav aria-label={t("nav.more")} className="grid grid-cols-1 gap-x-10 min-[420px]:grid-cols-2">{more.map((i) => <Link key={i.href} href={i.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{i.label}</Link>)}</nav>
        </div>
        <div className={cx("wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t py-4 text-[0.95rem]", student ? "border-white/20" : "border-white/15")}>
          <span>© {new Date().getFullYear()} {name}</span>
          <span className="flex flex-wrap gap-x-6">
            {(["facebook", "instagram"] as const).map((k) => business[k] && <a key={k} href={business[k]} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center capitalize underline-offset-4 hover:underline">{k}</a>)}
            <Link href={`/${l}?choose=1`} className="inline-flex min-h-11 items-center underline underline-offset-4">{t("nav.change")}</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
