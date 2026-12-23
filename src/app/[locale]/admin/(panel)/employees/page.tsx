import { StaffForm } from "@/components/admin/client";
import { Head, Panel } from "@/components/admin/parts";
import { panel } from "@/lib/admin/panel";
import { PERMS } from "@/lib/auth";
import type { Params } from "@/lib/page";

export default async function Employees(props: Params) {
  const c = await panel(props, "employees"), { a } = c, { data } = await c.sb.from("staff").select("*").order("created_at");
  return (
    <>
      <Head title={a("m.employees")} />
      <Panel title={a("e.new")} className="mb-6"><StaffForm shops={c.opts} perms={PERMS} /></Panel>
      <div className="flex flex-col gap-3">{(data ?? []).map((m) => <details key={m.user_id} className="rounded-card border border-line bg-surface p-5"><summary className="min-h-8"><strong className="text-strong">{m.full_name}</strong><span className="text-muted"> · {a(`role.${m.role}`)}{m.shop_id && ` · ${c.shopName(m.shop_id)}`}{!m.active && ` · ${a("f.active")}: ${a("no")}`}</span></summary>
        <div className="mt-5"><StaffForm key={m.updated_at} shops={c.opts} perms={PERMS} m={{ id: m.user_id, name: m.full_name, email: m.email, role: m.role, shop: m.shop_id ?? "", permissions: m.permissions, active: m.active }} /></div></details>)}</div>
    </>
  );
}
