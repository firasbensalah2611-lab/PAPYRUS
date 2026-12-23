import type { Locale } from "@/i18n";
import { getSettings } from "@/lib/data";
import { getExp } from "@/lib/page";
import { FacultyLogo } from "./shell";
import { Art, Card } from "./ui";
export async function AuthFrame({ l, title, sub, children }: { l: Locale; title: string; sub?: string; children: React.ReactNode }) {
  const [exp, settings] = await Promise.all([getExp(), getSettings()]), student = exp === "student";
  return (
    <div className="wrap grid items-center gap-10 py-10 md:grid-cols-2 md:py-16">
      <div className="flex flex-col items-start gap-5"><h1 className="text-[clamp(2.2rem,4.6vw,3.6rem)]">{title}</h1>{sub && <p className="max-w-md text-lg text-muted">{sub}</p>}{student && <><FacultyLogo settings={settings} l={l} className="border border-line" /><Art name="warqa-wave" className="w-60 max-md:hidden" /></>}</div>
      <Card className="max-w-lg md:w-full md:justify-self-end">{children}</Card>
    </div>
  );
}
