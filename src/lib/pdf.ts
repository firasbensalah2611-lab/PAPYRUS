import { EncryptedPDFError, PDFDocument } from "pdf-lib";

export type PdfCheck = { ok: true; pages: number } | { ok: false; code: "NOT_PDF" | "PDF_LOCKED" | "PDF_CORRUPT" | "TOO_BIG" };
/** Decides from the bytes themselves. The file name and the type announced by the browser prove nothing. */
export async function checkPdf(bytes: Uint8Array, maxBytes: number): Promise<PdfCheck> {
  if (bytes.length > maxBytes) return { ok: false, code: "TOO_BIG" };
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  if (!head.includes("%PDF-")) return { ok: false, code: "NOT_PDF" };
  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
    const pages = doc.getPageCount();
    if (pages < 1) return { ok: false, code: "PDF_CORRUPT" };
    doc.getPages().forEach((p) => p.getSize()); // walks the page tree, which a truncated file fails
    return { ok: true, pages };
  } catch (e) {
    return { ok: false, code: e instanceof EncryptedPDFError || /encrypt/i.test(String(e)) ? "PDF_LOCKED" : "PDF_CORRUPT" };
  }
}
