import { Shell } from "@/components/shell";
import { getExp, lang } from "@/lib/page";
/** Pages both audiences use keep the look of the experience the visitor chose. */
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  return <Shell exp={(await getExp()) ?? "customer"} l={(await lang(params)).l}>{children}</Shell>;
}
