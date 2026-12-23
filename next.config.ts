import type { NextConfig } from "next";

const supa = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "6mb" } }, // product photos; PDFs go straight to storage
  images: {
    remotePatterns: supa ? [{ protocol: supa.protocol.replace(":", "") as "http" | "https", hostname: supa.hostname, port: supa.port, pathname: "/storage/v1/object/public/media/**" }] : [],
    // Local Supabase runs on 127.0.0.1; the live site never needs this.
    dangerouslyAllowLocalIP: supa?.hostname === "127.0.0.1",
  },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      ],
    }];
  },
};
export default nextConfig;
