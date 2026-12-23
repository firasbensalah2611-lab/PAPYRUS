import type { NextRequest } from "next/server";
import { documentLink } from "@/app/actions/admin";
import { isId } from "@/lib/admin/panel";

/** Shows a customer's file in the browser. `documentLink` checks who is asking and records the visit. */
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, r = isId(id) ? await documentLink(id, true) : null;
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  return r?.ok ? new Response(null, { status: 307, headers: { ...headers, Location: r.data } }) : new Response("Not found", { status: 404, headers });
}
