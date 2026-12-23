/** Same rule as app.norm_phone in the database: Tunisian numbers are kept as their 8 digits. */
export function normPhone(p: unknown): string {
  const d = String(p ?? "").replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/\D/g, "");
  if (/^(00)?216\d{8}$/.test(d)) return d.slice(-8);
  return d.startsWith("00") ? d.slice(2) : d;
}
/** International form without "+", as WhatsApp expects it. */
export const waNumber = (p: unknown) => { const n = normPhone(p); return n.length === 8 ? `216${n}` : n; };
