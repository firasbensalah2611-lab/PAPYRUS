"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const r = require("../rules"), B = "https://papyrus-sfax.vercel.app";

test("the dashboard and its files stay in the app", () => {
  for (const p of ["/fr/admin", "/ar/admin/orders/1", "/en/admin/login", "/fr/forgot", "/fr/reset", "/api/export/orders"]) assert.equal(r.follow(B + p, B), "stay", p);
  assert.equal(r.open(`${B}/api/document/1`, B), "window");
  assert.equal(r.open(`${B}/fr/admin/receipt/1`, B), "window");
});
test("customer pages never replace the dashboard", () => {
  for (const p of ["/", "/fr/login", "/fr/home", "/fr/administrator"]) assert.equal(r.follow(B + p, B), "home", p);
  assert.equal(r.open(`${B}/fr/terms`, B), "outside");
  assert.deepEqual(["/fr/home", "/fr/login", "/", "/fr/admin"].map(r.shop), [true, false, false, false]);
  assert.equal(r.home("/ar/login"), "/ar/admin");
  assert.equal(r.home("/"), "/fr/admin");
});
test("customer files download, other sites open outside, odd addresses are blocked", () => {
  assert.equal(r.follow("https://abc.supabase.co/storage/v1/object/sign/documents/x.pdf?token=1&download=x.pdf", B), "download");
  assert.equal(r.follow("https://abc.supabase.co.evil.com/storage/v1/object/sign/x", B), "outside");
  for (const u of ["https://wa.me/21620000000", "mailto:a@b.tn", "tel:+21620000000"]) { assert.equal(r.follow(u, B), "outside"); assert.equal(r.open(u, B), "outside"); }
  for (const u of ["file:///C:/Windows/system32/cmd.exe", "javascript:alert(1)", "ms-settings:", "http://example.com", "nonsense"]) { assert.equal(r.follow(u, B), "block", u); assert.equal(r.open(u, B), "block", u); }
});
test("only orders that arrive after the first look are announced", () => {
  assert.deepEqual(r.arrivals(null, [{ id: "a" }]), []);
  assert.deepEqual(r.arrivals(new Set(["a"]), [{ id: "b" }, { id: "a" }]), [{ id: "b" }]);
});
