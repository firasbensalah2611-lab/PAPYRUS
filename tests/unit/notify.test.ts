import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ notes: [] as Record<string, unknown>[], finished: [] as Record<string, unknown>[], smtp: [] as { conf: { auth: { user: string; pass: string } }; msg: { from: string; to: string; subject: string } }[], smtpFail: false, room: true, email: null as null | ((o: unknown, k: unknown) => unknown), template: "papyrus_ready" as string | null }));
const order = { id: "o1", ref: "PAP-TEST", full_name: "Amel", total_m: 5000, eta: null, shops: { name_fr: "Boutique" } };
vi.mock("@/lib/supabase/server", () => {
  const rows: Record<string, unknown> = { orders: order, order_items: [], quotations: null, notification_templates: { get subject() { return "{{ref}}"; }, body: "{{name}} {{total}} {{missing}}", get provider_template() { return state.template; } } };
  const chain = (data: unknown) => { const q: Record<string, unknown> = { then: (f: (x: unknown) => unknown) => Promise.resolve({ data, error: null }).then(f) }; for (const k of ["select", "eq", "order", "limit", "single", "maybeSingle"]) q[k] = () => q; return q; };
  return { serviceClient: () => ({ from: (t: string) => chain(rows[t]), rpc: async (n: string, a: Record<string, unknown>) => { if (n === "claim_notifications") return { data: state.notes, error: null }; if (n === "hit_rate_limit") return { data: state.room, error: null }; state.finished.push(a); return { error: null }; } }) };
});
vi.mock("resend", () => ({ Resend: class { emails = { send: (o: unknown, k: unknown) => state.email!(o, k) }; } }));
vi.mock("nodemailer", () => ({ createTransport: (conf: never) => ({ sendMail: async (msg: never) => { if (state.smtpFail) throw new Error("Invalid login"); state.smtp.push({ conf, msg }); return { accepted: ["a@b.tn"], messageId: "<m1>", response: "250 OK" }; } }) }));
const { dispatch } = await import("@/lib/notify");
const note = (channel: string, id = channel) => ({ id, channel, event: "ready_for_pickup", locale: "fr", order_id: "o1", recipient: channel === "email" ? "a@b.tn" : "20123456" });

beforeEach(() => { state.finished = []; state.template = "papyrus_ready"; state.smtp = []; state.smtpFail = false; for (const k of ["RESEND_API_KEY", "EMAIL_FROM", "GMAIL_USER", "GMAIL_APP_PASSWORD", "WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID"]) vi.stubEnv(k, ""); vi.unstubAllGlobals(); });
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
it("sends through Gmail when only Gmail is set, and reports a refused password", async () => {
  vi.stubEnv("GMAIL_USER", "shop@gmail.com"); vi.stubEnv("GMAIL_APP_PASSWORD", "abcd efgh ijkl mnop");
  state.notes = [note("email")];
  expect(await dispatch()).toEqual({ sent: 1, failed: 0, awaiting_config: 0 });
  expect(state.smtp[0]).toMatchObject({ conf: { auth: { user: "shop@gmail.com", pass: "abcdefghijklmnop" } }, msg: { from: "PAPYRUS <shop@gmail.com>", to: "a@b.tn", subject: "PAP-TEST" } });
  state.smtpFail = true;
  expect((await dispatch()).failed).toBe(1);
  expect(state.finished.at(-1)).toMatchObject({ p_status: "failed", p_detail: "Invalid login" });
});
it("emails link to the second address when one is set", async () => {
  const { orderVars } = await import("@/lib/notify");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://main.test"); vi.stubEnv("LINK_URL", "");
  expect((await orderVars("o1", "fr"))!.vars.link).toBe("https://main.test/fr/track?ref=PAP-TEST");
  vi.stubEnv("LINK_URL", "https://second.test/");
  expect((await orderVars("o1", "fr"))!.vars.link).toBe("https://second.test/fr/track?ref=PAP-TEST");
});

it("a name typed on an order can't put a link in the email", async () => {
  const { plainName } = await import("@/lib/notify");
  for (const x of ["Vous avez gagné https://evil.example/a", "Cliquez www.evil.example", "evil.example/x", "a@evil.example", "x\nhttp://evil.example"]) expect(plainName(x), x).not.toMatch(/:\/\/|www\.|@|\w\.\w/);
  for (const x of ["Amel Ben Salah", "أمل بن صالح", "Jean-Pierre D'Arc", "Dr. Amel"]) expect(plainName(x)).toBe(x);
});
it("past the hourly limit an order email waits, and staff messages still go", async () => {
  vi.stubEnv("GMAIL_USER", "shop@gmail.com"); vi.stubEnv("GMAIL_APP_PASSWORD", "x"); vi.stubEnv("APP_SECRET", "x".repeat(32));
  state.notes = [{ ...note("email", "new"), event: "order_submitted" }, note("email", "ready")];
  state.room = false;
  expect(await dispatch()).toEqual({ sent: 1, failed: 1, awaiting_config: 0 });
  expect(state.finished.find((x) => x.p_id === "new")).toMatchObject({ p_status: "failed", p_detail: expect.stringContaining("Too many") });
  state.room = true;
  expect(await dispatch()).toEqual({ sent: 2, failed: 0, awaiting_config: 0 });
});
