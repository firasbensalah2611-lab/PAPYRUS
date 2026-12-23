import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Script from "next/script";
import { Amiri, Baloo_Bhaijaan_2, Bodoni_Moda, Figtree, IBM_Plex_Sans_Arabic, Nunito } from "next/font/google";
import { dir, getT, isLocale } from "@/i18n";
import { LocaleProvider } from "@/i18n/client";
import { getSettings } from "@/lib/data";
import { env } from "@/lib/env";
import "../globals.css";

const bodoni = Bodoni_Moda({ subsets: ["latin"], variable: "--font-bodoni", weight: ["500", "600"], display: "swap" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap", preload: false });
const baloo = Baloo_Bhaijaan_2({ subsets: ["latin", "arabic"], variable: "--font-baloo", display: "swap", preload: false });
const amiri = Amiri({ subsets: ["arabic"], variable: "--font-amiri", weight: ["400", "700"], display: "swap", preload: false });
const plexAr = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], variable: "--font-plex-ar", weight: ["400", "600", "700"], display: "swap", preload: false });

export const viewport: Viewport = { themeColor: "#14284b", width: "device-width", initialScale: 1 };
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getT(locale), { business } = await getSettings();
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: `${business.name} | ${business[`tagline_${locale}`] || "Study. Print. Collect."}`, template: `%s | ${business.name}` },
    description: t("home.sub"),
    openGraph: { siteName: business.name, type: "website", locale: { fr: "fr_TN", ar: "ar_TN", en: "en_GB" }[locale], images: ["/og.png"] },
    twitter: { card: "summary_large_image" },
  };
}
export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const { analytics } = await getSettings();
  return (
    <html lang={locale} dir={dir(locale)} className={[bodoni, figtree, nunito, baloo, amiri, plexAr].map((f) => f.variable).join(" ")}>
      <body>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
        {analytics.plausible_domain && <Script nonce={nonce} strategy="afterInteractive" data-domain={analytics.plausible_domain} src="https://plausible.io/js/script.js" />}
      </body>
    </html>
  );
}
