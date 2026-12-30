import { pick } from "@/i18n";
import { PageHead, phoneList, ShopCard } from "@/components/bits";
import { getServices, getSettings, getShops } from "@/lib/data";
import { env } from "@/lib/env";
import { lang, meta, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/locations", t("nav.locations"), t("locations.sub")); }
export default async function Locations({ params }: Params) {
  const { l, t } = await lang(params), [shops, services, { business }] = await Promise.all([getShops(), getServices(), getSettings()]);
  // Search engines get an address only once the owner has entered a real one.
  const ld = shops.filter((s) => s.address_fr).map((s) => ({ "@context": "https://schema.org", "@type": "OfficeEquipmentStore", name: `${business.name}, ${pick(s, "name", l)}`, url: `${env.siteUrl}/${l}/locations`, address: { "@type": "PostalAddress", streetAddress: pick(s, "address", l), addressLocality: "Sfax", addressCountry: "TN" }, ...(s.phone ? { telephone: phoneList(s.phone) } : {}), ...(s.lat !== null && s.lng !== null ? { geo: { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng } } : {}) }));
  return (
    <>{ld.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      <PageHead title={t("nav.locations")} sub={t("locations.sub")} />
      <div className="wrap grid gap-6 pb-16 lg:grid-cols-2">{shops.map((s) => <ShopCard key={s.id} s={s} l={l} services={services.filter((x) => x.shop_services.some((y) => y.shop_id === s.id)).map((x) => pick(x, "name", l))} />)}</div></>
  );
}
