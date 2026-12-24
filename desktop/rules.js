"use strict";
/** Decides what each address may do in the app. No Electron here, so it can be tested alone. */
const parse = (u) => { try { return new URL(u); } catch { return null; } };
const locale = (path) => /^\/(fr|ar|en)(\/|$)/.exec(path)?.[1];

/** Pages that belong inside the app: the dashboard, and choosing a new password. */
const inside = (path) => /^\/(fr|ar|en)\/(admin|forgot|reset|auth)(\/|$)/.test(path);
/** The site sends people here after signing out, or when a link leaves the dashboard. */
const home = (path) => `/${locale(path) ?? "fr"}/admin`;
/** A page of the customers' site, which belongs in the normal browser. The sign-in page after leaving doesn't count. */
const shop = (path) => /^\/(fr|ar|en)\/(?!login(\/|$))./.test(path) && !inside(path);

/** A customer's file, served by the site's storage with a short-lived link. */
const isFile = (u) => u.pathname.startsWith("/storage/v1/object/") && ((u.protocol === "https:" && u.hostname.endsWith(".supabase.co")) || u.hostname === "127.0.0.1");

/** A link that replaces the page: "stay", "home", "download", "outside" (normal browser, mail, phone) or "block". */
function follow(url, base) {
  const u = parse(url);
  if (!u) return "block";
  if (u.origin === base) return inside(u.pathname) || u.pathname.startsWith("/api/") ? "stay" : "home";
  if (isFile(u)) return "download";
  return ["https:", "mailto:", "tel:"].includes(u.protocol) ? "outside" : "block";
}
/** A link that asks for a new window: "window" keeps receipts and PDFs in the app. */
function open(url, base) {
  const u = parse(url);
  if (u && u.origin === base) return inside(u.pathname) || u.pathname.startsWith("/api/document/") ? "window" : "outside";
  const r = follow(url, base);
  return r === "download" ? "window" : r;
}
/** Orders that were not there at the last look. The first look only sets the starting point. */
const arrivals = (seen, now) => (seen ? now.filter((o) => !seen.has(o.id)) : []);

const words = {
  fr: { one: "Nouvelle commande", many: (n) => `${n} nouvelles commandes`, waiting: "Des commandes attendent" },
  ar: { one: "طلب جديد", many: (n) => `طلبات جديدة: ${n}`, waiting: "هناك طلبات في الانتظار" },
  en: { one: "New order", many: (n) => `${n} new orders`, waiting: "Orders are waiting" },
};
module.exports = { inside, home, shop, follow, open, arrivals, locale, words };
