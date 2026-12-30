import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
type Tone = "solid" | "outline" | "soft" | "danger" | "ghost";
const tones: Record<Tone, string> = {
  solid: "bg-accent text-on-accent hover:brightness-115",
  outline: "border-[1.5px] border-strong text-strong hover:bg-tint",
  soft: "bg-tint text-strong hover:brightness-97",
  danger: "bg-danger text-white hover:brightness-110",
  ghost: "text-strong hover:bg-tint",
};
export const btn = (tone: Tone = "solid", small = false) =>
  cx("inline-flex items-center justify-center gap-2 rounded-btn text-center font-bold transition disabled:opacity-50", small ? "min-h-11 px-4 text-[0.95rem]" : "min-h-12 px-6 text-base sm:min-h-13 sm:px-7", tones[tone]);

export const Button = ({ tone, small, className, ...p }: ComponentProps<"button"> & { tone?: Tone; small?: boolean }) => <button type="button" {...p} className={cx(btn(tone, small), className)} />;
export const ButtonLink = ({ tone, small, className, ...p }: ComponentProps<typeof Link> & { tone?: Tone; small?: boolean }) => <Link {...p} className={cx(btn(tone, small), className as string)} />;
export const Card = ({ className, ...p }: ComponentProps<"div">) => <div {...p} className={cx("rounded-card border border-line bg-surface p-5 sm:p-7", className)} style={{ boxShadow: "var(--shadow)", ...p.style }} />;

/** Drawn artwork from /public/art. Decorative unless `alt` is given. */
export function Art({ name, alt = "", className, eager }: { name: string; alt?: string; className?: string; eager?: boolean }) {
  // Static vector files: the image optimiser has nothing to add.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/art/${name}.svg`} alt={alt} className={className} loading={eager ? "eager" : "lazy"} decoding="async" />;
}
export function Logo({ name = "PAPYRUS", light, src, student }: { name?: string; light?: boolean; src?: string | null; student?: boolean }) {
  const ink = light ? "#ffffff" : student ? "#2f2756" : "#14284b";
  const fold = student ? "#f5a98c" : "#5ba8a0", leg = light ? fold : student ? "#c4573a" : "#0f766e";
  return (
    <span className="inline-flex items-center gap-3" dir="ltr">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-9 w-auto" />
      ) : (
        // The A and H mark. scripts/make-logo.mjs draws the same shapes for the icons.
        <svg width="37" height="32" viewBox="0 0 30 26" aria-hidden="true"><path d="M11.6 0H16.4L5.2 26H0Z" fill={leg} /><path d="M11.6 0H16.4V15.6H25.2V0L30 4.8V26H25.2V20H16.4V26H11.6V20H7.78L9.68 15.6H11.6Z" fill={ink} /><path d="M25.2 0V4.8H30Z" fill={fold} /></svg>
      )}
      <span style={{ fontFamily: "var(--font-bodoni), serif", color: ink }} className="text-2xl font-semibold tracking-[0.06em]">{name}</span>
    </span>
  );
}
export function Field({ label, hint, error, children, optional }: { label: string; hint?: string; error?: string; optional?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 font-semibold text-strong">
      <span>{label}{optional && <span className="font-normal text-muted"> ({optional})</span>}</span>
      {children}
      {hint && <span className="text-[0.95rem] font-normal text-muted">{hint}</span>}
      {error && <span role="alert" className="text-[0.95rem] text-danger">{error}</span>}
    </label>
  );
}
export const Alert = ({ children, tone = "bad" }: { children?: ReactNode; tone?: "bad" | "good" }) =>
  children ? <p role={tone === "bad" ? "alert" : "status"} className={cx("rounded-field px-4 py-3 font-semibold", tone === "bad" ? "bg-[#fdecea] text-[#8c1d18]" : "bg-[#e0f2ea] text-[#0b5a3c]")}>{children}</p> : null;
export function Empty({ title, sub, art = "warqa-find", student, children }: { title: string; sub?: string; art?: string; student?: boolean; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-14 text-center">
      {student && <Art name={art} className="mb-2 w-44" />}
      <h2 className="text-2xl sm:text-3xl">{title}</h2>
      {sub && <p className="max-w-md text-muted">{sub}</p>}
      {children && <div className="mt-3 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
const statusTone: Record<string, string> = {
  submitted: "bg-[#e3e9f5] text-[#1d3a6e]", awaiting_confirmation: "bg-[#fff0d6] text-[#7a4a00]", confirmed: "bg-[#dcebfb] text-[#114a80]", awaiting_payment: "bg-[#fff0d6] text-[#7a4a00]", in_production: "bg-[#e9e1fb] text-[#4b2f91]", ready: "bg-[#d8f1e4] text-[#0b5a3c]", collected: "bg-[#e5e8ee] text-[#3a4356]", cancelled: "bg-[#fbe3e1] text-[#8c1d18]", rejected: "bg-[#fbe3e1] text-[#8c1d18]",
  unpaid: "bg-[#fff0d6] text-[#7a4a00]", partial: "bg-[#fff0d6] text-[#7a4a00]", paid: "bg-[#d8f1e4] text-[#0b5a3c]", refunded: "bg-[#e5e8ee] text-[#3a4356]",
  sent: "bg-[#d8f1e4] text-[#0b5a3c]", queued: "bg-[#e3e9f5] text-[#1d3a6e]", sending: "bg-[#e3e9f5] text-[#1d3a6e]", failed: "bg-[#fbe3e1] text-[#8c1d18]", skipped: "bg-[#e5e8ee] text-[#3a4356]", awaiting_config: "bg-[#fff0d6] text-[#7a4a00]",
};
export const Pill = ({ s, children }: { s: string; children: ReactNode }) => <span className={cx("inline-flex items-center rounded-full px-3 py-1 text-[0.9rem] font-bold whitespace-nowrap", statusTone[s] ?? "bg-tint text-strong")}>{children}</span>;
/** The small amount of formatting the owner can use in editable pages: "## heading", "- list". */
export function Prose({ text }: { text: string }) {
  return (
    <div className="flex max-w-[68ch] flex-col gap-4">
      {text.split(/\n{2,}/).map((block, i) => {
        const lines = block.split("\n");
        const out: ReactNode[] = [];
        if (lines[0]?.startsWith("## ")) out.push(<h2 key="h" className="mt-4 text-2xl">{lines.shift()!.slice(3)}</h2>);
        if (lines.length && lines.every((l) => l.startsWith("- "))) out.push(<ul key="u" className="list-disc ps-6">{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>);
        else if (lines.length) out.push(<p key="p" className="whitespace-pre-line">{lines.join("\n")}</p>);
        return <div key={i} className="flex flex-col gap-2">{out}</div>;
      })}
    </div>
  );
}
