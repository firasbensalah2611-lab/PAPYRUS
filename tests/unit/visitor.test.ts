import { expect, it, vi } from "vitest";

const sent = vi.hoisted(() => ({ headers: {} as Record<string, string> }));
vi.mock("next/headers", () => ({ headers: async () => new Headers(sent.headers), cookies: async () => ({}) }));
vi.mock("@/lib/supabase/server", () => ({ serviceClient: () => ({}) }));
const { clientIp } = await import("@/lib/access");
const secret = "s".repeat(32), ip = (h: Record<string, string>) => { sent.headers = { "x-real-ip": "9.9.9.9", ...h }; return clientIp(); };

it("the second address may name its visitor only with the shared secret", async () => {
  vi.stubEnv("PROXY_SECRET", secret);
  expect(await ip({ "x-papyrus-proxy": secret, "x-papyrus-visitor": "1.2.3.4" })).toBe("1.2.3.4");
  expect(await ip({ "x-papyrus-proxy": "wrong", "x-papyrus-visitor": "1.2.3.4" })).toBe("9.9.9.9");
  expect(await ip({ "x-papyrus-visitor": "1.2.3.4" })).toBe("9.9.9.9");
});
it("without a long enough secret, nobody can name a visitor", async () => {
  for (const s of ["", "short"]) { vi.stubEnv("PROXY_SECRET", s); expect(await ip({ "x-papyrus-proxy": s, "x-papyrus-visitor": "1.2.3.4" })).toBe("9.9.9.9"); }
});
