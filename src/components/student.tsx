import Link from "next/link";
import { getT, pick, type Locale } from "@/i18n";
import type { getSubjects, getYears } from "@/lib/data";
import { SubjectIcon } from "./icons";
import { tint } from "./product";
import { cx } from "./ui";
type Year = Awaited<ReturnType<typeof getYears>>[number];
type Subject = Awaited<ReturnType<typeof getSubjects>>[number];
const spine = ["#f7b8c7", "#cdbef3", "#8fd3c1", "#a9cff0", "#f9c3ac"], tall = [228, 262, 240, 274, 234, 252, 236];

/** Academic years as book spines standing on a shelf, one shelf per university. */
export function Shelf({ years, l }: { years: Year[]; l: Locale }) {
  const t = getT(l), unis = [...new Set(years.map((y) => y.university_id))];
  return (
    <div className="flex w-full flex-col gap-10">{unis.map((u) => { const ys = years.filter((y) => y.university_id === u); return (
      <div key={u}>{unis.length > 1 && <h3 className="mb-3 text-xl">{pick(ys[0].universities, "name", l)}</h3>}
        <ul className="flex items-end gap-1.5 overflow-x-auto rounded-b-lg border-b-[14px] border-[#f3c9b4] pt-3 sm:gap-2">{ys.map((y, i) => (
          <li key={y.id} className="min-w-15 flex-1"><Link href={`/${l}/student/years/${y.id}`} aria-label={pick(y, "name", l)} style={{ background: spine[i % 5], height: `clamp(9rem, ${tall[i % 7] / 10}vw + 4rem, ${tall[i % 7] / 16}rem)` }} className="flex flex-col items-center justify-between rounded-t-2xl rounded-b px-1 py-4 font-display text-plum transition duration-200 hover:-translate-y-3">
            <span aria-hidden className="h-1.5 w-[70%] rounded bg-white" /><span className="text-center leading-none"><span className="block text-[0.98rem] font-semibold">{t("shop.year")}</span><span className="text-[clamp(2.2rem,4vw,3rem)] font-extrabold">{y.number}</span></span><span aria-hidden className="h-1.5 w-[70%] rounded bg-white" /></Link></li>))}</ul></div>); })}</div>
  );
}
export const SubjectGrid = ({ subjects, l, showYear }: { subjects: Subject[]; l: Locale; showYear?: boolean }) => (
  <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{subjects.map((s, i) => (
    <Link key={s.id} href={`/${l}/student/subjects/${s.id}`} className={cx("flex flex-col gap-5 rounded-[1.75rem] p-5 text-plum transition hover:-translate-y-1 sm:p-6", tint(i))}><SubjectIcon name={s.icon} size={48} /><span className="font-display text-[1.35rem] leading-tight font-bold">{pick(s, "name", l)}{showYear && <span className="mt-1 block font-body text-base font-semibold">{pick(s.academic_years, "name", l)}</span>}</span></Link>))}</div>
);
