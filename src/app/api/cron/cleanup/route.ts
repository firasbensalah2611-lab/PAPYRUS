import { isCron } from "@/lib/cron";
import { dispatch } from "@/lib/notify";
import { serviceClient } from "@/lib/supabase/server";

export const maxDuration = 60;
/** Deletes customer PDFs whose retention has ended and uploads that never became an order. Each one is recorded. */
export async function GET(req: Request) {
  if (!isCron(req)) return new Response("Unauthorized", { status: 401 });
  const sb = serviceClient(), { data: due, error } = await sb.rpc("documents_due");
  if (error) { console.error("documents due", error.message); return Response.json({ error: "query failed" }, { status: 500 }); }
  let deleted = 0, failed = 0;
  for (const d of due ?? []) {
    const { error: e } = await sb.storage.from("documents").remove([d.path]);
    // The record is only marked deleted once storage has confirmed it.
    const { error: e2 } = await sb.from("uploaded_documents").update(e ? { delete_error: e.message.slice(0, 300) } : { status: "deleted", deleted_at: new Date().toISOString(), delete_error: null }).eq("id", d.id);
    if (e || e2) { failed++; console.error("document cleanup", (e ?? e2)?.message); } else deleted++;
  }
  if (deleted || failed) await sb.from("audit_logs").insert({ action: "retention_cleanup", entity: "uploaded_documents", staff_name: "system", data: { deleted, failed } });
  await sb.rpc("purge_rate_limits");
  return Response.json({ deleted, failed, messages: await dispatch(50) });
}
