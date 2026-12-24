/**
 * A second address for the same live site, for connections where *.vercel.app doesn't open.
 * It stores nothing: each request goes to the live site and the answer comes back.
 */
export default {
  async fetch(req, env) {
    const here = new URL(req.url), site = new URL(env.SITE), to = new URL(here.pathname + here.search, site);
    if (here.pathname.startsWith("/api/cron")) return new Response("Not found", { status: 404 });
    if (here.protocol === "http:" && !env.LOCAL) return Response.redirect(`https://${here.host}${here.pathname}${here.search}`, 308);
    const headers = new Headers(req.headers);
    for (const h of [...headers.keys()]) if (h === "host" || h.startsWith("cf-") || h.startsWith("x-forwarded-") || h === "x-real-ip") headers.delete(h);
    // The site only accepts forms sent from its own pages. Only this address counts as its own: any other origin is passed on as it is, and refused.
    if (headers.get("origin") === here.origin) headers.set("origin", site.origin);
    if (headers.get("referer")?.startsWith(`${here.origin}/`)) headers.set("referer", site.origin + headers.get("referer").slice(here.origin.length));
    const body = ["GET", "HEAD"].includes(req.method) ? undefined : req.body;
    const res = await fetch(to, { method: req.method, headers, body, redirect: "manual", ...(body && env.LOCAL ? { duplex: "half" } : {}) });
    const out = new Response(res.body, res), next = out.headers.get("location");
    if (next) { const u = new URL(next, to); if (u.origin === site.origin) out.headers.set("location", here.origin + u.pathname + u.search + u.hash); }
    out.headers.set("x-robots-tag", "noindex"); // search engines should know one address only
    return out;
  },
};
