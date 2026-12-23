/** What every server action returns: plain data, or a code the page translates. */
export type AppError = { code: string; detail?: string };
export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: AppError };
export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = (code: string, detail?: string): { ok: false; error: AppError } => ({ ok: false, error: { code, detail } });

/** Turns a database error into a safe code. Unknown errors are logged on the server and never shown. */
export function dbError(e: { code?: string; message?: string; details?: string | null }): { ok: false; error: AppError } {
  if (e.code === "P0001" && /^[A-Z_]+$/.test(e.message ?? "")) return fail(e.message!, e.details ?? undefined);
  if (e.code === "23505") return fail("DUPLICATE");
  if (e.code === "23503") return fail("IN_USE");
  if (e.code === "42501") return fail("FORBIDDEN");
  if (e.code === "23514" || e.code === "22P02" || e.code === "23502") return fail("INVALID", "");
  console.error("Database error", e.code, e.message);
  return fail("GENERIC");
}
