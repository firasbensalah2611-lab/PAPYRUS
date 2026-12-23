import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { errorText, getT, locales } from "@/i18n";
import { admin } from "@/i18n/messages/admin";
import { site } from "@/i18n/messages/site";
import { addDays, money, parseMoney, slugify } from "@/lib/format";
import { checkPdf } from "@/lib/pdf";
import { normPhone, waNumber } from "@/lib/phone";

const MB = 1048576, bytes = (s: string) => new TextEncoder().encode(s);
describe("PDF checks", () => {
  it("accepts a real file and counts its pages", async () => { const d = await PDFDocument.create(); d.addPage(); d.addPage(); expect(await checkPdf(await d.save(), MB)).toEqual({ ok: true, pages: 2 }); });
  it("refuses other content whatever its name", async () => { expect(await checkPdf(bytes("MZ program"), MB)).toEqual({ ok: false, code: "NOT_PDF" }); });
  it("refuses a damaged or empty file", async () => { expect(await checkPdf(bytes("%PDF-1.7 nothing"), MB)).toMatchObject({ ok: false, code: "PDF_CORRUPT" }); expect(await checkPdf(new Uint8Array(), MB)).toMatchObject({ ok: false }); });
  it("refuses a file over the limit", async () => { expect(await checkPdf(new Uint8Array(MB + 1), MB)).toEqual({ ok: false, code: "TOO_BIG" }); });
});
describe("money and phone numbers", () => {
  it("reads what people type", () => { expect(["4,5", "4.500", " 12 ", "0"].map(parseMoney)).toEqual([4500, 4500, 12000, 0]); expect(["", "-1", "1,2345", "abc", "1e9"].map(parseMoney)).toEqual([null, null, null, null, null]); });
  it("shows three decimals in every language", () => { for (const l of locales) expect(money(1234500, l).replace(/[^\d]/g, "")).toBe("1234500"); });
  it("treats every way of writing a Tunisian number as the same", () => { expect(["20 123 456", "+216 20123456", "0021620123456", "٢٠١٢٣٤٥٦"].map(normPhone)).toEqual(Array(4).fill("20123456")); expect(waNumber("20123456")).toBe("21620123456"); });
  it("makes safe page addresses and dates", () => { expect(slugify("Clé USB, 32 Go !")).toBe("cle-usb-32-go"); expect(addDays("2026-12-31", 1)).toBe("2027-01-01"); });
});
describe("translations", () => {
  it("every text exists in French, Arabic and English with the same variables", () => {
    for (const [k, v] of Object.entries({ ...site, ...admin })) { expect(v.every((x) => x.trim().length > 0), k).toBe(true); const vars = v.map((x) => [...new Set(x.match(/\{\w+\}/g) ?? [])].sort().join()); expect(new Set(vars).size, k).toBe(1); }
  });
  it("unknown errors never leak details", () => { expect(errorText(getT("fr"), { code: "SELECT * FROM", detail: "secret" })).toBe(getT("fr")("err.GENERIC")); });
});
it("every setting the code reads is documented", () => { const doc = readFileSync(".env.example", "utf8"), code = readFileSync("src/lib/env.ts", "utf8"); for (const k of new Set([...code.matchAll(/(?:process\.env\.|need\(")([A-Z_]+)/g)].map((m) => m[1]).filter((k) => !k.startsWith("VERCEL")))) expect(doc, k).toContain(`${k}=`); });
