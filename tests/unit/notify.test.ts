import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ notes: [] as Record<string, unknown>[], finished: [] as Record<string, unknown>[], email: null as null | ((o: unknown, k: unknown) => unknown), template: "papyrus_ready" as string | null }));
const order = { id: "o1", ref: "PAP-TEST", full_name: "Amel", total_m: 5000, eta: null, shops: { name_fr: "Boutique" } };
vi.mock("@/lib/supabase/server", () => {
  const rows: Record<string, unknown> = { orders: order, order_items: [], quotations: null, notification_templates: { get subject() { return "{{ref}}"; }, body: "{{name}} {{total}} {{missing}}", get provider_template() { return state.template; } } };
  const chain = (data: unknown) => { const q: Record<string, unknown> = { then: (f: (x: unknown) => unknown) => Promise.resolve({ data, error: null }).then(f) }; for (const k of ["select", "eq", "order", "limit", "single", "maybeSingle"]) q[k] = () => q; return q; };
  return { serviceClient: () => ({ from: (t: string) => chain(rows[t]), rpc: async (n: string, a: Record<string, unknown>) => { if (n === "claim_notifications") return { data: state.notes, error: null }; state.finished.push(a); return { error: null }; } }) };
});
vi.mock("resend", () => ({ Resend: class { emails = { send: (o: unknown, k: unknown) => state.email!(o, k) }; } }));
const { dispatch } = await import("@/lib/notify");
const note = (channel: string, id = channel) => ({ id, channel, event: "ready_for_pickup", locale: "fr", order_id: "o1", recipient: channel === "email" ? "a@b.tn" : "20123456" });

beforeEach(() => { state.finished = []; state.template = "papyrus_ready"; for (const k of ["RESEND_API_KEY", "EMAIL_FROM", "WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID"]) vi.stubEnv(k, ""); vi.unstubAllGlobals(); });
const on = () => { for (const k of ["RESEND_API_KEY", "EMAIL_FROM", "WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID"]) vi.stubEnv(k, "x"); };

it("without keys, nothing is sent and nothing is called sent", async () => {
  state.notes = [note("email"), note("whatsapp")];
  expect(await dispatch()).toEqual({ sent: 0, failed: 0, awaiting_config: 2 });
  expect(state.finished.map((x) => x.p_status)).toEqual(["awaiting_config", "awaiting_config"]);
});
it("one channel failing never stops the other", async () => {
  on(); state.notes = [note("email"), note("whatsapp")];
  state.email = () => { throw new Error("network down"); };
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ messages: [{ id: "wamid.1" }] })));
  expect(await dispatch()).toEqual({ sent: 1, failed: 1, awaiting_config: 0 });
  expect(state.finished).toEqual(expect.arrayContaining([expect.objectContaining({ p_id: "email", p_status: "failed", p_detail: "network down" }), expect.objectContaining({ p_id: "whatsapp", p_status: "sent", p_provider_id: "wamid.1" })]));
});
it("a retry carries the same key, so the provider can drop the repeat", async () => {
  on(); state.notes = [note("email", "n-7")]; const keys: unknown[] = [];
  state.email = (o, k) => { keys.push(k); return { data: { id: "e1" }, error: null }; };
  await dispatch(); await dispatch();
  expect(keys).toEqual([{ idempotencyKey: "papyrus-n-7" }, { idempotencyKey: "papyrus-n-7" }]);
});
it("WhatsApp sends the approved template to the international number, and reports a refusal", async () => {
  on(); state.notes = [note("whatsapp")]; let body: { to: string; template: { name: string; components: { parameters: unknown[] }[] } } | undefined;
  vi.stubGlobal("fetch", async (_: string, i: RequestInit) => { body = JSON.parse(String(i.body)); return new Response(JSON.stringify({ error: { message: "Template paused" } }), { status: 400 }); });
  expect((await dispatch()).failed).toBe(1);
  expect(body).toMatchObject({ to: "21620123456", template: { name: "papyrus_ready" } });
  expect(body!.template.components[0].parameters).toHaveLength(6);
  expect(state.finished[0].p_detail).toBe("Template paused");
  state.template = null;
  expect((await dispatch()).awaiting_config).toBe(1);
});
