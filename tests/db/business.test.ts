import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, key, order, P, place, pool, product, root, shops, staff, stock, user } from "./helpers";

let A = "", B = "", owner = "", mgrA = "", empA = "", empB = "";
beforeAll(async () => {
  [A, B] = await shops();
  owner = await staff("owner", null);
  mgrA = await staff("manager", A);
  empA = await staff("employee", A, ["orders", "payments", "pos"]);
  empB = await staff("employee", B, ["orders", "payments", "pos", "inventory"]);
});
afterAll(() => pool.end());
const status = (who: string, id: string, s: string) => as(who, "select set_order_status($1,$2)", [id, s]);

describe("reservations and stock", () => {
  it("reserves stock at the chosen shop only", async () => {
    const p = await product(5000, { [A]: 3, [B]: 3 });
    const o = await place(A, [{ product_id: p, qty: 2 }]);
    expect(o.ref).toMatch(/^PAP-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
    expect(await stock(p, A)).toEqual({ on_hand: 3, reserved: 2 });
    expect(await stock(p, B)).toEqual({ on_hand: 3, reserved: 0 });
    expect((await order(o.id)).total_m).toBe(10000);
  });
  it("refuses a product that is unavailable at the chosen shop", async () => {
    const p = await product(5000, { [A]: 3 });
    await expect(place(B, [{ product_id: p, qty: 1 }])).rejects.toThrow("OUT_OF_STOCK");
    await expect(place(A, [{ product_id: p, qty: 4 }])).rejects.toThrow("OUT_OF_STOCK");
    expect(await stock(p, A)).toEqual({ on_hand: 3, reserved: 0 });
  });
  it("sells the last item once when 25 customers reserve at the same moment", async () => {
    const p = await product(5000, { [A]: 1 });
    const r = await Promise.allSettled(Array.from({ length: 25 }, () => place(A, [{ product_id: p, qty: 1 }])));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(await stock(p, A)).toEqual({ on_hand: 1, reserved: 1 });
  });
  it("does not deadlock when baskets list the same products in opposite order", async () => {
    const p = await product(1000, { [A]: 40 }), q = await product(1000, { [A]: 40 });
    const r = await Promise.allSettled(Array.from({ length: 20 }, (_, i) => place(A, (i % 2 ? [p, q] : [q, p]).map((x) => ({ product_id: x, qty: 1 })))));
    expect(r.every((x) => x.status === "fulfilled")).toBe(true);
    expect((await stock(p, A)).reserved).toBe(20);
  });
  it("creates one order when the same request is sent several times", async () => {
    const p = await product(5000, { [A]: 9 }), k = key();
    const r = await Promise.all(Array.from({ length: 5 }, () => place(A, [{ product_id: p, qty: 1 }], { idempotency_key: k })));
    expect(new Set(r.map((x) => x.id)).size).toBe(1);
    expect((await stock(p, A)).reserved).toBe(1);
  });
  it("ignores prices sent by the browser", async () => {
    const p = await product(5000, { [A]: 3 });
    const o = await place(A, [{ product_id: p, qty: 1, price_m: 1, unit_m: 1 } as never], { total_m: 1 });
    expect((await order(o.id)).total_m).toBe(5000);
  });
  it("gives stock back on cancellation", async () => {
    const p = await product(5000, { [A]: 3 });
    const o = await place(A, [{ product_id: p, qty: 2 }]);
    await as("service", "select customer_cancel($1)", [o.id]);
    expect(await stock(p, A)).toEqual({ on_hand: 3, reserved: 0 });
    await expect(as("service", "select customer_cancel($1)", [o.id])).rejects.toThrow("TOO_LATE_TO_CANCEL");
  });
  it("a package uses the stock of its contents", async () => {
    const stu = await user({ kind: "student", full_name: "Étudiant", phone: "20111222" });
    const before = await stock(P.notes, A);
    await place(A, [{ product_id: P.pack, qty: 2 }], { user_id: stu });
    expect((await stock(P.notes, A)).reserved).toBe(before.reserved + 2);
  });
  it("academic products need a student account", async () => {
    await expect(place(A, [{ product_id: P.notes, qty: 1 }])).rejects.toThrow("STUDENT_REQUIRED");
    const plain = await user();
    await expect(place(A, [{ product_id: P.notes, qty: 1 }], { user_id: plain })).rejects.toThrow("STUDENT_REQUIRED");
  });
  it("applies the best running promotion, and student offers only to students", async () => {
    const p = await product(10000, { [A]: 9 });
    await root("insert into promotions (name_fr,name_ar,kind,value,scope,product_id) values ('t','t','percent',10,'product',$1)", [p]);
    await root("insert into promotions (name_fr,name_ar,kind,value,scope,product_id,audience) values ('t','t','percent',30,'product',$1,'students')", [p]);
    await root("insert into promotions (name_fr,name_ar,kind,value,scope,product_id,starts_at) values ('t','t','percent',90,'product',$1,now()+interval '1 day')", [p]);
    expect((await order((await place(A, [{ product_id: p, qty: 1 }])).id)).total_m).toBe(9000);
    const stu = await user({ kind: "student", full_name: "Étudiant", phone: "20111222" });
    expect((await order((await place(A, [{ product_id: p, qty: 1 }], { user_id: stu })).id)).total_m).toBe(7000);
  });
});

describe("order lifecycle and cash", () => {
  const ready = async (who = "") => {
    const p = await product(5000, { [A]: 5 });
    const o = await place(A, [{ product_id: p, qty: 1 }]);
    for (const s of ["confirmed", "in_production", "ready"]) await status(who || empA, o.id, s);
    return { p, o };
  };
  it("a ready order is not paid, and cannot be collected unpaid", async () => {
    const { o } = await ready();
    expect(await order(o.id)).toMatchObject({ status: "ready", payment_status: "unpaid", paid_m: 0 });
    await expect(status(empA, o.id, "collected")).rejects.toThrow("NOT_PAID");
  });
  it("collecting takes the balance once and moves the stock out", async () => {
    const { p, o } = await ready(), k = key();
    await as(empA, "select record_payment($1,'payment',2000,$2)", [o.id, key()]);
    expect((await order(o.id)).payment_status).toBe("partial");
    await Promise.all([as(empA, "select collect_order($1,$2)", [o.id, k]), as(empA, "select collect_order($1,$2)", [o.id, k])]);
    expect(await order(o.id)).toMatchObject({ status: "collected", payment_status: "paid", paid_m: 5000 });
    expect(await stock(p, A)).toEqual({ on_hand: 4, reserved: 0 });
    expect((await root("select 1 from payments where order_id=$1", [o.id])).length).toBe(2);
    expect((await root("select 1 from inventory_movements where order_id=$1 and kind='sale'", [o.id])).length).toBe(1);
  });
  it("records every status change with the employee", async () => {
    const { o } = await ready();
    const h = await root("select to_status, staff_name from order_status_history where order_id=$1 order by id", [o.id]);
    expect(h.map((x) => x.to_status)).toEqual(["submitted", "confirmed", "in_production", "ready"]);
    expect(h[3].staff_name).toBe("Test employee");
  });
  it("refuses skipped steps, overpayment and cancelling before a refund", async () => {
    const p = await product(5000, { [A]: 5 });
    const o = await place(A, [{ product_id: p, qty: 1 }]);
    await expect(status(empA, o.id, "ready")).rejects.toThrow("BAD_TRANSITION");
    await expect(as(empA, "select record_payment($1,'payment',100,$2)", [o.id, key()])).rejects.toThrow("CONFIRM_FIRST");
    await status(empA, o.id, "confirmed");
    await expect(as(empA, "select record_payment($1,'payment',5001,$2)", [o.id, key()])).rejects.toThrow("BAD_AMOUNT");
    await as(empA, "select record_payment($1,'payment',5000,$2)", [o.id, key()]);
    await expect(status(empA, o.id, "cancelled")).rejects.toThrow("REFUND_FIRST");
    await expect(as(empA, "select record_payment($1,'refund',5000,$2)", [o.id, key()])).rejects.toThrow("FORBIDDEN");
    await as(mgrA, "select record_payment($1,'refund',5000,$2)", [o.id, key()]);
    await status(empA, o.id, "cancelled");
    expect(await order(o.id)).toMatchObject({ status: "cancelled", payment_status: "refunded" });
  });
  it("moves a reservation to the other shop only when it has the stock", async () => {
    const p = await product(5000, { [A]: 5, [B]: 1 });
    const o1 = await place(A, [{ product_id: p, qty: 2 }]), o2 = await place(A, [{ product_id: p, qty: 1 }]);
    await expect(as(mgrA, "select change_pickup($1,$2)", [o1.id, B])).rejects.toThrow("OUT_OF_STOCK");
    await as(mgrA, "select change_pickup($1,$2)", [o2.id, B]);
    expect(await stock(p, A)).toEqual({ on_hand: 5, reserved: 2 });
    expect(await stock(p, B)).toEqual({ on_hand: 1, reserved: 1 });
  });
  it("register: opening + cash - refunds - expenses, one open per shop", async () => {
    await root("update cash_sessions set closed_at=now(), counted_m=0, expected_m=0 where closed_at is null");
    const [{ open_register: s }] = await as(empA, "select open_register($1,10000)", [A]);
    await expect(as(empA, "select open_register($1,0)", [A])).rejects.toThrow("REGISTER_OPEN");
    const { o } = await ready();
    await as(empA, "select collect_order($1,$2)", [o.id, key()]);
    await as(mgrA, "select add_expense($1,'Papier',1500,null,null,true)", [A]);
    const [{ close_register: diff }] = await as(empA, "select close_register($1,13000)", [s]);
    expect(diff).toBe(-500);
  });
});

describe("printing", () => {
  const manual = (on: boolean) => root("update settings set value=$1 where key='manual_print_price'", [JSON.stringify(on)]);
  beforeAll(() => manual(false)); afterAll(() => manual(true));
  const cfg = { format: "a4", paper: "standard", quality: "80g", color: "bw", sides: "double", binding: "none", copies: 2 };
  const svc = async (slug: string) => (await root<{ id: string }>("select id from print_services where slug=$1", [slug]))[0].id;
  const est = async (slug: string, c: object, pages: number[]) => (await as<{ r: { quote: boolean; total_m: number | null } }>("anon", "select print_estimate($1,$2,$3) r", [await svc(slug), JSON.stringify(c), pages]))[0].r;
  it("calculates predictable work, with volume rates", async () => {
    expect(await est("document", cfg, [10])).toMatchObject({ quote: false, total_m: 2000 });
    expect(await est("document", { ...cfg, binding: "spiral" }, [10])).toMatchObject({ total_m: 8000 });
    expect(await est("document", { ...cfg, copies: 50 }, [10])).toMatchObject({ total_m: 35000 });
  });
  it("asks for a quotation when a price is not set, or for complex work", async () => {
    expect(await est("document", { ...cfg, binding: "hardcover" }, [10])).toMatchObject({ quote: true, total_m: null });
    expect(await est("document", { ...cfg, format: "a3", color: "color" }, [10])).toMatchObject({ quote: true });
    expect(await est("poster-scientifique", cfg, [1])).toMatchObject({ quote: true });
  });
  it("rejects made-up options and absurd quantities", async () => {
    await expect(est("document", { ...cfg, paper: "gold" }, [10])).rejects.toThrow("BAD_PRINT_OPTIONS");
    await expect(est("document", { ...cfg, copies: -5 }, [10])).rejects.toThrow("BAD_PRINT_OPTIONS");
    await expect(est("document", cfg, [-10])).rejects.toThrow("BAD_PRINT_OPTIONS");
  });
  it("requires an email, and takes page counts from the stored file", async () => {
    const service_id = await svc("document"), session_hash = key();
    const [d] = await root<{ id: string }>("insert into uploaded_documents (session_hash,path,filename,pages,size_bytes,status) values ($1,$1,'a.pdf',20,1000,'valid') returning id", [session_hash]);
    const print = { service_id, config: { ...cfg, pages: 1 }, document_ids: [d.id], session_hash };
    await expect(place(A, [], { print, email: "" })).rejects.toThrow("EMAIL_REQUIRED");
    await expect(place(A, [], { print: { ...print, session_hash: "someone-else" } })).rejects.toThrow("DOCUMENT_MISSING");
    const o = await place(A, [], { print });
    expect(await order(o.id)).toMatchObject({ total_m: 4000, status: "awaiting_confirmation", department: "printing" });
  });
  it("by default a file has no price until the shop sets it, even with rates in place", async () => {
    await manual(true);
    try {
      expect(await est("document", cfg, [10])).toMatchObject({ quote: true, total_m: null, pages: 10 });
      const session_hash = key(), [d] = await root<{ id: string }>("insert into uploaded_documents (session_hash,path,filename,pages,size_bytes,status) values ($1,$1,'a.pdf',20,1000,'valid') returning id", [session_hash]);
      const o = await place(A, [], { print: { service_id: await svc("document"), config: cfg, document_ids: [d.id], session_hash } });
      expect(await order(o.id)).toMatchObject({ total_m: null, status: "awaiting_confirmation" });
      await expect(status(empA, o.id, "confirmed")).rejects.toThrow("PRICE_REQUIRED");
      await as(empA, "select set_quote($1,6500)", [o.id]);
      await as("service", "select respond_quote($1,true)", [o.id]);
      expect(await order(o.id)).toMatchObject({ total_m: 6500, status: "confirmed" });
    } finally { await manual(false); }
  });
  it("quotation: customer accepts, and only staff of the shop can price it", async () => {
    const print = { service_id: await svc("flyers"), config: { ...cfg, pages: 1 } };
    const o = await place(A, [], { print });
    expect((await order(o.id)).total_m).toBeNull();
    await expect(status(empA, o.id, "confirmed")).rejects.toThrow("PRICE_REQUIRED");
    await expect(as(empB, "select set_quote($1,9000)", [o.id])).rejects.toThrow("FORBIDDEN");
    await as(empA, "select set_quote($1,9000)", [o.id]);
    await as(empA, "select set_quote($1,8000)", [o.id]);
    await as("service", "select respond_quote($1,true)", [o.id]);
    expect(await order(o.id)).toMatchObject({ total_m: 8000, status: "confirmed" });
    await expect(as("service", "select respond_quote($1,true)", [o.id])).rejects.toThrow("NO_QUOTE");
  });
  it("keeps a file for the order it probably belongs to while that order is open", async () => {
    const o = await place(A, [], { print: { service_id: await svc("document"), config: { ...cfg, pages: 1 } } }), h = key();
    const [d] = await root<{ id: string }>("insert into uploaded_documents (session_hash,path,filename,pages,status,created_at) values ($1,$1,'seul.pdf',2,'valid', now() - interval '2 days') returning id", [h]);
    const due = async () => (await as<{ id: string }>("service", "select id from documents_due()")).some((x) => x.id === d.id);
    expect(await due()).toBe(true);
    await root("update uploaded_documents set suggested_order = $2 where id = $1", [d.id, o.id]);
    expect(await due()).toBe(false);
    expect(await as(empA, "select id from uploaded_documents where id = $1", [d.id])).toEqual([]); // not theirs to see yet
    await status(empA, o.id, "cancelled");
    expect(await due()).toBe(true);
  });
  it("schedules file deletion after collection, never for active orders", async () => {
    const session_hash = key();
    const [d] = await root<{ id: string }>("insert into uploaded_documents (session_hash,path,filename,pages,status) values ($1,$1,'a.pdf',2,'valid') returning id", [session_hash]);
    const o = await place(A, [], { print: { service_id: await svc("document"), config: cfg, document_ids: [d.id], session_hash } });
    for (const s of ["confirmed", "in_production", "ready"]) await status(empA, o.id, s);
    await root("update uploaded_documents set delete_after = now() - interval '1 day' where id=$1", [d.id]);
    const due = async () => (await as<{ id: string }>("service", "select id from documents_due()")).some((x) => x.id === d.id);
    expect(await due()).toBe(false);
    await as(empA, "select collect_order($1,$2)", [o.id, key()]);
    const [{ days }] = await root<{ days: number }>("select round(extract(epoch from delete_after-now())/86400)::int days from uploaded_documents where id=$1", [d.id]);
    expect(days).toBe(30);
    await root("update uploaded_documents set delete_after = now() - interval '1 day' where id=$1", [d.id]);
    expect(await due()).toBe(true);
  });
});

describe("inventory", () => {
  it("adjusts, logs, and never goes negative or below what is reserved", async () => {
    const p = await product(5000, { [B]: 5 });
    await as(empB, "select adjust_stock($1,$2,'add',5,null,4000)", [p, B]);
    expect((await root("select cost_m from product_costs where product_id=$1", [p]))[0].cost_m).toBe(3000);
    await place(B, [{ product_id: p, qty: 4 }]);
    await expect(as(empB, "select adjust_stock($1,$2,'lost',7,'x')", [p, B])).rejects.toThrow("STOCK_TOO_LOW");
    await expect(as(empB, "select adjust_stock($1,$2,'lost',1,'')", [p, B])).rejects.toThrow("REASON_REQUIRED");
    await as(empB, "select adjust_stock($1,$2,'damaged',2,'Mouillé')", [p, B]);
    await as(empB, "select adjust_stock($1,$2,'correction',6,'Comptage')", [p, B]);
    expect(await stock(p, B)).toEqual({ on_hand: 6, reserved: 4 });
    expect((await root("select kind, qty, balance from inventory_movements where product_id=$1 order by id", [p])).map((m) => [m.kind, m.qty, m.balance])).toEqual([["add", 5, 10], ["damaged", -2, 8], ["correction", -2, 6]]);
  });
  it("transfers between shops atomically", async () => {
    const p = await product(5000, { [B]: 5 }), q = await product(5000, { [B]: 0 });
    await expect(as(empB, "select transfer_stock($1,$2,$3)", [B, A, JSON.stringify([{ product_id: p, qty: 2 }, { product_id: q, qty: 1 }])])).rejects.toThrow("OUT_OF_STOCK");
    expect((await stock(p, B)).on_hand).toBe(5);
    await as(empB, "select transfer_stock($1,$2,$3)", [B, A, JSON.stringify([{ product_id: p, qty: 2 }])]);
    expect([(await stock(p, A)).on_hand, (await stock(p, B)).on_hand]).toEqual([2, 3]);
  });
});

describe("counter sales and reports", () => {
  it("sells at the counter, controls discounts, and reports revenue apart from profit", async () => {
    const today = (await root<{ d: string }>("select to_char(now() at time zone 'Africa/Tunis','YYYY-MM-DD') d"))[0].d;
    const rep = async () => (await as<{ r: Record<string, number> }>(owner, "select report($1,$1,$2) r", [today, A]))[0].r;
    const p = await product(5000, { [A]: 5 }), before = await rep(), items = JSON.stringify([{ product_id: p, qty: 2 }]), k = key();
    await expect(as(empA, "select pos_sale($1,$2,1000,$3)", [A, items, key()])).rejects.toThrow("DISCOUNT_FORBIDDEN");
    await as(mgrA, "select pos_sale($1,$2,1000,$3)", [A, items, k]);
    await as(mgrA, "select pos_sale($1,$2,1000,$3)", [A, items, k]);
    expect(await stock(p, A)).toEqual({ on_hand: 3, reserved: 0 });
    const after = await rep();
    expect(after.revenue_m - before.revenue_m).toBe(9000);
    expect(after.cash_in_m - before.cash_in_m).toBe(9000);
    expect(after.cost_m - before.cost_m).toBe(4000);
    await expect(as(empA, "select pos_sale($1,$2,0,$3)", [A, JSON.stringify([{ product_id: p, qty: 4 }]), key()])).rejects.toThrow("OUT_OF_STOCK");
  });
});

describe("access control", () => {
  it("visitors cannot read private tables or purchase costs", async () => {
    for (const t of ["orders", "customers", "product_costs", "inventory", "uploaded_documents", "staff", "payments", "audit_logs", "students", "products", "notifications", "rate_limits"])
      await expect(as("anon", `select * from ${t}`), t).rejects.toThrow("permission denied");
    expect(Object.keys((await as("anon", "select * from catalog limit 1"))[0])).not.toContain("cost_m");
    expect(await as("anon", "select * from settings where not is_public")).toHaveLength(0);
  });
  it("visitors and students cannot call server or staff functions", async () => {
    const s = await user({ kind: "student", full_name: "E", phone: "20111222" });
    for (const who of ["anon", s]) {
      await expect(as(who, "select place_order('{}')")).rejects.toThrow("permission denied");
      await expect(as(who, "select claim_notifications(1)")).rejects.toThrow("permission denied");
      await expect(as(who, "select respond_quote(gen_random_uuid(),true)")).rejects.toThrow("permission denied");
    }
    await expect(as(s, "select adjust_stock($1,$2,'add',5)", [P.cahier, A])).rejects.toThrow("FORBIDDEN");
    await expect(as(s, "select report('2026-01-01','2026-01-02')")).rejects.toThrow("FORBIDDEN");
    await expect(as(s, "insert into staff (user_id,full_name,email,role) values ($1,'x','x','owner')", [s])).rejects.toThrow("permission denied");
    await expect(as(s, "update orders set total_m=0")).rejects.toThrow("permission denied");
    await expect(as(s, "insert into products (department,slug,sku,name_fr,price_m) values ('general','hack','hack','x',1)")).rejects.toThrow("row-level security");
  });
  it("a student sees only their own orders", async () => {
    const s1 = await user({ kind: "student", full_name: "E1", phone: "20111222" }), s2 = await user({ kind: "student", full_name: "E2", phone: "20111222" });
    const p = await product(5000, { [A]: 5 });
    const o = await place(A, [{ product_id: p, qty: 1 }], { user_id: s1 });
    expect(await as(s1, "select id from orders")).toEqual([{ id: o.id }]);
    expect(await as(s2, "select id from orders")).toEqual([]);
    expect(await as(s2, "select id from order_items where order_id=$1", [o.id])).toEqual([]);
    expect(await as(s1, "select * from order_item_costs")).toEqual([]);
  });
  it("staff cannot see or touch the other shop", async () => {
    const p = await product(5000, { [A]: 5 });
    const o = await place(A, [{ product_id: p, qty: 1 }]);
    expect(await as(empB, "select id from orders where shop_id=$1", [A])).toEqual([]);
    expect(await as(empB, "select * from inventory where shop_id=$1", [A])).toEqual([]);
    await expect(status(empB, o.id, "confirmed")).rejects.toThrow("FORBIDDEN");
    await expect(as(empB, "select adjust_stock($1,$2,'add',5)", [p, A])).rejects.toThrow("FORBIDDEN");
    await expect(as(empA, "select adjust_stock($1,$2,'add',5)", [p, A])).rejects.toThrow("FORBIDDEN");
    await expect(as(mgrA, "select report('2026-01-01','2026-01-02',$1)", [B])).rejects.toThrow("FORBIDDEN");
    await expect(as(mgrA, "select report('2026-01-01','2026-01-02')")).rejects.toThrow("FORBIDDEN");
    await as(mgrA, "update settings set value='1'");
    expect((await root("select value from settings where key='upload_max_mb'"))[0].value).toBe(30);
  });
  it("a deactivated employee loses access at once", async () => {
    const e = await staff("employee", A, ["orders"]);
    expect((await as(e, "select id from orders")).length).toBeGreaterThan(0);
    await root("update staff set active=false where user_id=$1", [e]);
    expect(await as(e, "select id from orders")).toEqual([]);
  });
  it("guest history is linked by verified email only, never by phone", async () => {
    const mail = `${key()}@test.local`, p = await product(5000, { [A]: 5 });
    const o = await place(A, [{ product_id: p, qty: 1 }], { email: mail });
    const samePhone = await user({ kind: "student", full_name: "X", phone: "20123456" });
    expect((await as(samePhone, "select claim_guest_orders() n"))[0].n).toBe(0);
    const unverified = await user({ kind: "student", full_name: "X", phone: "20123456" }, mail, false);
    await expect(as(unverified, "select claim_guest_orders()")).rejects.toThrow("EMAIL_NOT_VERIFIED");
    await root("update auth.users set email_confirmed_at=now() where id=$1", [unverified]);
    expect((await as(unverified, "select claim_guest_orders() n"))[0].n).toBe(1);
    expect((await as(unverified, "select id from orders"))[0].id).toBe(o.id);
  });
});

describe("notification queue", () => {
  it("queues once per event, respects consent, and never sends twice in parallel", async () => {
    const p = await product(5000, { [A]: 5 });
    const no = await place(A, [{ product_id: p, qty: 1 }]), yes = await place(A, [{ product_id: p, qty: 1 }], { whatsapp_consent: true });
    const list = (id: string) => root("select channel, status, last_error from notifications where order_id=$1 order by channel", [id]);
    expect(await list(no.id)).toEqual([{ channel: "email", status: "queued", last_error: null }, { channel: "whatsapp", status: "skipped", last_error: "no_consent" }]);
    expect((await list(yes.id)).every((n) => n.status === "queued")).toBe(true);
    for (const s of ["confirmed", "ready", "in_production", "ready"]) await status(empA, no.id, s);
    expect((await root("select 1 from notifications where order_id=$1 and event='ready_for_pickup' and channel='email'", [no.id])).length).toBe(1);
    const claimed = (await Promise.all(Array.from({ length: 8 }, () => as<{ id: string }>("service", "select id from claim_notifications(50)")))).flat().map((x) => x.id);
    expect(new Set(claimed).size).toBe(claimed.length);
    await root("delete from notifications");
  });
  it("limits repeated attempts", async () => {
    const k = key();
    const r = [];
    for (let i = 0; i < 4; i++) r.push((await as("service", "select hit_rate_limit($1,3,60) ok", [k]))[0].ok);
    expect(r).toEqual([true, true, true, false]);
  });
});
