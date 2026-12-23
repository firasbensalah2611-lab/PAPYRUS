/**
 * Creates the first owner of PAPYRUS. Run it once, from a trusted computer:
 *   npm run create-owner -- owner@example.com "Full Name"
 * It never sets or prints a password: it prints a one-time link where the owner chooses one.
 * It refuses to run when an active owner already exists.
 */
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/database.types";

const [email, name, lang = "fr"] = process.argv.slice(2).map((x) => x.trim());
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key, NEXT_PUBLIC_SITE_URL: site = "http://localhost:3000" } = process.env;
const stop = (m: string): never => { console.error(m); process.exit(1); };

async function main() {
  if (!url || !key) return stop("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set (see .env.example).");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email ?? "") || !name || !["fr", "ar", "en"].includes(lang)) return stop('Usage: npm run create-owner -- owner@example.com "Full Name" [fr|ar|en]');
  const sb = createClient<Database>(url, key, { auth: { persistSession: false } });
  const { count, error } = await sb.from("staff").select("user_id", { count: "exact", head: true }).eq("role", "owner").eq("active", true);
  if (error) return stop(`Could not read the team list: ${error.message}`);
  if (count) return stop("An owner already exists. Add other people from the dashboard, in Employees.");
  const { data, error: e } = await sb.auth.admin.generateLink({ type: "invite", email: email.toLowerCase() });
  if (e) return stop(e.code === "email_exists" ? "This address already has an account. Use an address kept for work." : `Could not create the account: ${e.message}`);
  const { error: e2 } = await sb.from("staff").insert({ user_id: data.user.id, full_name: name, email: email.toLowerCase(), role: "owner" });
  if (e2) { await sb.auth.admin.deleteUser(data.user.id); return stop(`Could not save the owner: ${e2.message}`); }
  await sb.from("audit_logs").insert({ action: "create_owner", entity: "staff", entity_id: data.user.id, staff_name: "create-owner script" });
  console.log(`\nOwner created. Open this link once to choose a password (it expires in one hour):\n\n${site.replace(/\/$/, "")}/${lang}/auth/confirm?token_hash=${data.properties.hashed_token}&type=invite\n`);
}
void main();
