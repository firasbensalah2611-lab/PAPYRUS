import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

/** Private pages also carry a noindex tag; this only saves crawlers the trip. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", ...["admin", "account", "cart", "checkout", "order", "auth"].map((p) => `/*/${p}`)] }, sitemap: `${env.siteUrl}/sitemap.xml` };
}
