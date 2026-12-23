"use client";
import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { errorText, localeNames, locales, pick, type Locale } from "@/i18n";
import { useLocale, useT } from "@/i18n/client";
import { claimOrders, confirmLink, forgot, login, register, saveProfile, setPassword } from "@/app/actions/auth";
import { answerQuote, cancelOrder, sendContact, track } from "@/app/actions/store";
import type { AppError, Result } from "@/lib/result";
import { Alert, btn, Button, cx, Field } from "./ui";

/** Runs a server action, keeps its error, and tells the button it is busy. */
export function useAction() {
  const t = useT(), [err, setErr] = useState<AppError | null>(null), [busy, go] = useTransition();
  const run = <R,>(call: () => Promise<Result<R>>, done?: (r: R) => void) => {
    setErr(null);
    go(async () => {
      try { const r = await call(); if (r.ok) done?.(r.data); else setErr(r.error); }
      catch { setErr({ code: "GENERIC" }); }
    });
  };
  return { busy, run, error: errorText(t, err), code: err?.code, setErr };
}
const val = (f: FormData, k: string) => String(f.get(k) ?? "");
function Form({ onData, busy, error, label, children, tone }: { onData: (f: FormData) => void; busy: boolean; error: string; label: string; children: ReactNode; tone?: "solid" | "outline" }) {
  const t = useT();
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); onData(new FormData(e.currentTarget)); }} className="flex flex-col gap-5">
      {children}<Alert>{error}</Alert>
      <button disabled={busy} className={btn(tone ?? "solid")}>{busy ? t("checkout.sending") : label}</button>
    </form>
  );
}
export type YearOpt = { id: string; university_id: string; name_fr: string; name_ar: string; name_en: string | null; universities: { name_fr: string; name_ar: string; name_en: string | null } };
function YearSelect({ years, value }: { years: YearOpt[]; value?: string | null }) {
  const t = useT(), l = useLocale(), groups = [...new Set(years.map((y) => y.university_id))];
  return (
    <Field label={`${t("shop.university")} / ${t("shop.year")}`}>
      <select name="year" defaultValue={value ?? ""} required className="field"><option value="" disabled>{t("field.choose")}</option>
        {groups.map((g) => { const ys = years.filter((y) => y.university_id === g); return <optgroup key={g} label={pick(ys[0].universities, "name", l)}>{ys.map((y) => <option key={y.id} value={y.id}>{pick(y, "name", l)}</option>)}</optgroup>; })}
      </select>
    </Field>
  );
}
export function Agree() {
  const t = useT(), l = useLocale();
  return (
    <span className="flex flex-col gap-1">
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="agree" required className="size-5 shrink-0 accent-accent" /><span>{t("checkout.agree")}</span></label>
      <span className="flex gap-5 ps-8 text-[0.95rem]"><Link href={`/${l}/terms`} target="_blank" className="underline underline-offset-4">{t("nav.terms")}</Link><Link href={`/${l}/privacy`} target="_blank" className="underline underline-offset-4">{t("nav.privacy")}</Link></span>
    </span>
  );
}
export function LoginForm({ next, staff }: { next?: string; staff?: boolean }) {
  const t = useT(), l = useLocale(), a = useAction();
  return (
    <div className="flex flex-col gap-5">
      <Form busy={a.busy} error={a.error} label={t("auth.login")} onData={(f) => a.run(() => login({ email: val(f, "email"), password: val(f, "password"), next, locale: l }), (to) => location.assign(to))}>
        <Field label={t("field.email")}><input name="email" type="email" autoComplete="email" dir="ltr" required className="field" /></Field>
        <Field label={t("field.password")}><input name="password" type="password" autoComplete="current-password" dir="ltr" required className="field" /></Field>
      </Form>
      <div className="flex flex-wrap justify-between gap-x-6">
        <Link href={`/${l}/forgot`} className="inline-flex min-h-11 items-center underline underline-offset-4">{t("auth.forgot")}</Link>
        {!staff && <span className="inline-flex min-h-11 flex-wrap items-center gap-x-2">{t("auth.noAccount")} <Link href={`/${l}/register`} className="font-bold underline underline-offset-4">{t("auth.register")}</Link></span>}
      </div>
    </div>
  );
}
export function RegisterForm({ years }: { years: YearOpt[] }) {
  const t = useT(), l = useLocale(), a = useAction(), [mail, setMail] = useState("");
  if (mail) return <div role="status" className="flex flex-col gap-2"><h2 className="text-2xl">{t("auth.checkMail")}</h2><p>{t("auth.checkMailSub", { email: mail })}</p></div>;
  return (
    <div className="flex flex-col gap-5">
      <Form busy={a.busy} error={a.error} label={t("auth.register")} onData={(f) => {
        if (val(f, "password") !== val(f, "password2")) return a.setErr({ code: "PASSWORD_MISMATCH" });
        a.run(() => register({ name: val(f, "name"), phone: val(f, "phone"), email: val(f, "email"), year: val(f, "year"), password: val(f, "password"), agree: f.get("agree") === "on", locale: l }), () => setMail(val(f, "email")));
      }}>
        <Field label={t("field.name")}><input name="name" autoComplete="name" required className="field" /></Field>
        <Field label={t("field.phone")}><input name="phone" type="tel" autoComplete="tel" dir="ltr" required className="field rtl:text-right" /></Field>
        <Field label={t("field.email")}><input name="email" type="email" autoComplete="email" dir="ltr" required className="field" /></Field>
        <YearSelect years={years} />
        <Field label={t("field.password")} hint={t("field.passwordHint")}><input name="password" type="password" autoComplete="new-password" dir="ltr" minLength={8} required className="field" /></Field>
        <Field label={t("field.password2")}><input name="password2" type="password" autoComplete="new-password" dir="ltr" required className="field" /></Field>
        <Agree />
      </Form>
      <p>{t("auth.haveAccount")} <Link href={`/${l}/login`} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">{t("auth.login")}</Link></p>
    </div>
  );
}
export function ForgotForm() {
  const t = useT(), l = useLocale(), a = useAction(), [mail, setMail] = useState("");
  if (mail) return <Alert tone="good">{t("auth.linkSent", { email: mail })}</Alert>;
  return (
    <Form busy={a.busy} error={a.error} label={t("auth.sendLink")} onData={(f) => a.run(() => forgot({ email: val(f, "email"), locale: l }), () => setMail(val(f, "email")))}>
      <Field label={t("field.email")}><input name="email" type="email" autoComplete="email" dir="ltr" required className="field" /></Field>
    </Form>
  );
}
export function PasswordForm() {
  const t = useT(), l = useLocale(), a = useAction();
  return (
    <Form busy={a.busy} error={a.error} label={t("auth.save")} onData={(f) => a.run(() => setPassword({ password: val(f, "password"), password2: val(f, "password2"), locale: l }), (to) => location.assign(to))}>
      <Field label={t("auth.newPassword")} hint={t("field.passwordHint")}><input name="password" type="password" autoComplete="new-password" dir="ltr" minLength={8} required className="field" /></Field>
      <Field label={t("field.password2")}><input name="password2" type="password" autoComplete="new-password" dir="ltr" required className="field" /></Field>
    </Form>
  );
}
export function ConfirmForm({ token, type, next }: { token: string; type: string; next?: string }) {
  const t = useT(), l = useLocale(), a = useAction();
  return <Form busy={a.busy} error={a.error} label={t("auth.confirmBtn")} onData={() => a.run(() => confirmLink({ token, type, next, locale: l }), (to) => location.assign(to))}><p>{t("auth.confirmSub")}</p></Form>;
}
export function ProfileForm({ years, student }: { years: YearOpt[]; student: { full_name: string; phone: string; year_id: string | null; locale: string; whatsapp_consent: boolean } }) {
  const t = useT(), a = useAction(), [saved, setSaved] = useState(false);
  return (
    <Form busy={a.busy} error={a.error} label={t("auth.save")} onData={(f) => { setSaved(false); a.run(() => saveProfile({ name: val(f, "name"), phone: val(f, "phone"), year: val(f, "year"), locale: val(f, "locale"), whatsapp: f.get("whatsapp") === "on" }), () => setSaved(true)); }}>
      <Field label={t("field.name")}><input name="name" autoComplete="name" defaultValue={student.full_name} required className="field" /></Field>
      <Field label={t("field.phone")}><input name="phone" type="tel" autoComplete="tel" dir="ltr" defaultValue={student.phone} required className="field rtl:text-right" /></Field>
      <YearSelect years={years} value={student.year_id} />
      <Field label={t("account.locale")}><select name="locale" defaultValue={student.locale} className="field">{locales.map((x: Locale) => <option key={x} value={x}>{localeNames[x]}</option>)}</select></Field>
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="whatsapp" defaultChecked={student.whatsapp_consent} className="size-5 shrink-0 accent-accent" />{t("checkout.whatsapp")}</label>
      {saved && <Alert tone="good">{t("account.saved")}</Alert>}
    </Form>
  );
}
export function ClaimButton() {
  const t = useT(), a = useAction(), [n, setN] = useState<number | null>(null);
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted">{t("account.claimSub")}</p>
      <Button tone="outline" small disabled={a.busy} onClick={() => a.run(() => claimOrders(), setN)}>{t("account.claim")}</Button>
      <Alert>{a.error}</Alert>{n !== null && <Alert tone="good">{t("account.claimed", { n })}</Alert>}
    </div>
  );
}
export function TrackForm({ initialRef }: { initialRef?: string }) {
  const t = useT(), l = useLocale(), a = useAction(), router = useRouter();
  return (
    <Form busy={a.busy} error={a.error} label={t("track.go")} onData={(f) => a.run(() => track({ ref: val(f, "ref"), phone: val(f, "phone") }), (r) => router.push(`/${l}/order/${r}`))}>
      <Field label={t("track.ref")}><input name="ref" defaultValue={initialRef} dir="ltr" autoCapitalize="characters" autoComplete="off" placeholder="PAP-XXXX-XXXX" required className="field uppercase rtl:text-right" /></Field>
      <Field label={t("field.phone")}><input name="phone" type="tel" autoComplete="tel" dir="ltr" required className="field rtl:text-right" /></Field>
    </Form>
  );
}
export function QuoteAnswer({ orderRef }: { orderRef: string }) {
  const t = useT(), a = useAction();
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <Button disabled={a.busy} onClick={() => a.run(() => answerQuote(orderRef, true))}>{t("order.accept")}</Button>
        <Button tone="outline" disabled={a.busy} onClick={() => a.run(() => answerQuote(orderRef, false))}>{t("order.decline")}</Button>
      </div><Alert>{a.error}</Alert>
    </div>
  );
}
export function CancelOrder({ orderRef }: { orderRef: string }) {
  const t = useT(), a = useAction(), [ask, setAsk] = useState(false);
  if (!ask) return <Button tone="ghost" small className="underline underline-offset-4" onClick={() => setAsk(true)}>{t("order.cancel")}</Button>;
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t("order.cancel")}>
      <p className="font-semibold">{t("order.cancelSure")}</p>
      <div className="flex flex-wrap gap-3"><Button tone="danger" small disabled={a.busy} onClick={() => a.run(() => cancelOrder(orderRef))}>{t("order.cancel")}</Button><Button tone="soft" small onClick={() => setAsk(false)}>{t("order.keepIt")}</Button></div>
      <Alert>{a.error}</Alert>
    </div>
  );
}
export function ContactForm() {
  const t = useT(), a = useAction(), [sent, setSent] = useState(false);
  if (sent) return <Alert tone="good">{t("contact.sent")}</Alert>;
  return (
    <Form busy={a.busy} error={a.error} label={t("contact.send")} onData={(f) => a.run(() => sendContact({ name: val(f, "name"), contact: val(f, "contact"), message: val(f, "message"), website: val(f, "website") }), () => setSent(true))}>
      <Field label={t("field.name")}><input name="name" autoComplete="name" required className="field" /></Field>
      <Field label={t("field.contact")}><input name="contact" required className="field" /></Field>
      <Field label={t("field.message")}><textarea name="message" rows={5} maxLength={4000} required className="field" /></Field>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className={cx("absolute -start-[200vw] size-px opacity-0")} />
    </Form>
  );
}
