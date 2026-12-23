import { Shell } from "@/components/shell";
import { lang } from "@/lib/page";
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  return <Shell exp="customer" l={(await lang(params)).l}>{children}</Shell>;
}
