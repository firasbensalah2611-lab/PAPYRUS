import { PageHead } from "@/components/bits";
import { ContactForm } from "@/components/forms";
import { pick } from "@/i18n";
import { getSettings, getShops } from "@/lib/data";
import { waNumber } from "@/lib/phone";
import { lang, meta, type Params } from "@/lib/page";
export async function generateMetadata({ params }: Params) { const { l, t } = await lang(params); return meta(l, "/contact", t("nav.contact"), t("contact.sub")); }
export default async function Contact({ params }: Params) {
  const { l, t } = await lang(params), [{ business: b }, shops] = await Promise.all([getSettings(), getShops()]);
  const a = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4", withPhone = shops.filter((s) => s.phone);
  return (
    <><PageHead title={t("contact.title")} sub={t("contact.sub")} />
      <div className="wrap grid gap-12 pb-16 md:grid-cols-[1.2fr_1fr]"><ContactForm />
        <aside className="h-fit rounded-card bg-soft p-7"><h2 className="mb-4 text-2xl">{t("contact.direct")}</h2>
          <ul>{b.email && <li><a href={`mailto:${b.email}`} className={a} dir="ltr">{b.email}</a></li>}{b.phone && <li><a href={`tel:${b.phone.replace(/[^+\d]/g, "")}`} className={a} dir="ltr">{b.phone}</a></li>}{b.whatsapp && <li><a href={`https://wa.me/${waNumber(b.whatsapp)}`} target="_blank" rel="noreferrer" className={a}>WhatsApp</a></li>}
            {withPhone.map((s) => <li key={s.id}>{pick(s, "name", l)}: <a href={`tel:${s.phone!.replace(/[^+\d]/g, "")}`} className={a} dir="ltr">{s.phone}</a></li>)}
            {!b.email && !b.phone && !b.whatsapp && !withPhone.length && <li>{t("shopinfo.soon")}</li>}</ul>
        </aside>
      </div></>
  );
}
