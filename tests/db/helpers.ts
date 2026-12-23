import { Pool, type PoolClient } from "pg";
import { randomUUID } from "node:crypto";

const url = process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("Database tests only run against a local database");
export const pool = new Pool({ connectionString: url, max: 30 });

export const P = {
  cahier: "40000000-0000-4000-8000-000000000001",
  stylo: "40000000-0000-4000-8000-000000000002",
  calc: "40000000-0000-4000-8000-000000000003",
  notes: "40000000-0000-4000-8000-000000000011",
  pack: "40000000-0000-4000-8000-000000000020",
};

/** Runs a query as a given person, exactly as the Supabase API would (role + JWT claims). */
export async function as<T = Record<string, unknown>>(who: string | "anon" | "service", sql: string, params: unknown[] = []): Promise<T[]> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    const role = who === "anon" ? "anon" : who === "service" ? "service_role" : "authenticated";
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(role === "authenticated" ? { sub: who, role } : { role })]);
    await c.query(`set local role ${role}`);
    const r = await c.query(sql, params);
    await c.query("commit");
    return r.rows as T[];
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    (c as PoolClient).release();
  }
}
export const root = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await pool.query(sql, p)).rows as T[];

export async function user(meta: object = {}, email = `${randomUUID()}@test.local`, confirmed = true) {
  const id = randomUUID();
  await root(
    `insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
     values ($1,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',$2,$3,case when $4 then now() end,now(),now())`,
    [id, email, JSON.stringify(meta), confirmed]);
  return id;
}
export async function staff(role: "owner" | "manager" | "employee", shop: string | null, permissions: string[] = []) {
  const id = await user();
  await root("insert into staff (user_id, full_name, email, role, shop_id, permissions) values ($1,$2,$3,$4,$5,$6)", [id, `Test ${role}`, `${id}@test.local`, role, shop, permissions]);
  return id;
}
export const shops = async () => (await root<{ id: string }>("select id from shops order by sort")).map((s) => s.id);
export async function product(price = 5000, stock: Record<string, number> = {}, department = "general", cost: number | null = 2000) {
  const id = randomUUID();
  await root("insert into products (id, department, slug, sku, name_fr, price_m) values ($1,$2,$3,$3,'Produit test',$4)", [id, department, `t-${id}`, price]);
  if (cost !== null) await root("insert into product_costs values ($1,$2)", [id, cost]);
  for (const [s, q] of Object.entries(stock)) await root("insert into inventory (product_id, shop_id, on_hand) values ($1,$2,$3)", [id, s, q]);
  return id;
}
export async function place(shop: string, items: { product_id: string; qty: number }[], extra: object = {}) {
  const payload = { shop_id: shop, full_name: "Client Test", phone: "+216 20 123 456", email: "client@test.local", locale: "fr", idempotency_key: randomUUID(), items, ...extra };
  const [r] = await as<{ r: { id: string; ref: string; duplicate: boolean } }>("service", "select place_order($1) r", [JSON.stringify(payload)]);
  return r.r;
}
export const stock = async (p: string, s: string) => (await root<{ on_hand: number; reserved: number }>("select on_hand, reserved from inventory where product_id=$1 and shop_id=$2", [p, s]))[0];
export const order = async (id: string) => (await root<Record<string, never> & { status: string; payment_status: string; total_m: number; paid_m: number; shop_id: string }>("select * from orders where id=$1", [id]))[0];
export const key = () => randomUUID();
