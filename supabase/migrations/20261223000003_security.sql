-- Row Level Security: deny by default, then open exactly what each person needs.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema app from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
grant execute on all functions in schema app to service_role;
grant execute on function app.is_owner(), app.is_staff(), app.staff_can(text, uuid), app.is_manager(uuid), app.can_catalog(),
  app.available(uuid, uuid), app.unit_discount(public.products, int, boolean) to anon, authenticated;  -- used by the public catalogue view
grant execute on function app.fail(text, text) to authenticated;
grant execute on function public.print_estimate(uuid, jsonb, int[]) to anon, authenticated;
grant execute on function public.resend_notification(uuid), public.set_order_status(uuid, public.order_status, text, timestamptz), public.set_order_eta(uuid, timestamptz),
  public.add_order_note(uuid, text), public.set_quote(uuid, int, text, timestamptz), public.record_payment(uuid, text, int, text, text), public.collect_order(uuid, text), public.change_pickup(uuid, uuid),
  public.adjust_stock(uuid, uuid, public.movement_kind, int, text, int), public.transfer_stock(uuid, uuid, jsonb, text), public.pos_sale(uuid, jsonb, int, text, text), public.open_register(uuid, int),
  public.close_register(uuid, int, text), public.register_balance(uuid), public.add_expense(uuid, text, int, text, date, boolean), public.report(date, date, uuid), public.claim_guest_orders() to authenticated;

-- Public reference data: visitors see active rows, staff see everything.
do $$ declare t text; begin
  foreach t in array array['shops','universities','academic_years','subjects','categories','print_services','print_options','testimonials'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy "read active" on public.%I for select using (active or (select app.is_staff()))', t);
  end loop;
  foreach t in array array['promotions','banners','announcements'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
  end loop;
  foreach t in array array['content_pages','shop_services','product_images','package_items'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy "read" on public.%I for select using (true)', t);
  end loop;
end $$;
create policy "read current" on public.promotions for select using ((active and now() >= starts_at and (ends_at is null or now() < ends_at)) or (select app.is_staff()));
create policy "read current" on public.banners for select using ((active and now() >= starts_at and (ends_at is null or now() < ends_at)) or (select app.is_staff()));
create policy "read active" on public.announcements for select using (active or (select app.is_staff()));
grant select on public.catalog to anon, authenticated;
grant select on public.settings to anon, authenticated;
create policy "public settings" on public.settings for select using (is_public or (select app.is_owner()));

-- Owner-only administration.
do $$ declare t text; begin
  foreach t in array array['settings','shops','shop_services','print_services','print_options','print_rates','notification_templates','content_pages','banners','announcements','testimonials'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "owner writes" on public.%I for all to authenticated using ((select app.is_owner())) with check ((select app.is_owner()))', t);
  end loop;
  -- Catalogue: the owner, and staff the owner trusts with it.
  foreach t in array array['universities','academic_years','subjects','categories','products','product_costs','product_images','package_items','promotions'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "catalogue writes" on public.%I for all to authenticated using ((select app.can_catalog())) with check ((select app.can_catalog()))', t);
  end loop;
end $$;
grant select on public.print_rates to anon;
create policy "read rates" on public.print_rates for select using (true);
create policy "staff read templates" on public.notification_templates for select to authenticated using ((select app.is_staff()));
create policy "staff read products" on public.products for select to authenticated using ((select app.is_staff()));

-- Staff list: the owner sees all, everyone sees their own row. Changes go through the server.
grant select on public.staff to authenticated;
create policy "own row or owner" on public.staff for select to authenticated using (user_id = (select auth.uid()) or (select app.is_owner()) or app.is_manager(shop_id));

-- Students: their own data only.
grant select, update (full_name, phone, university_id, year_id, locale, whatsapp_consent) on public.students to authenticated;
create policy "own profile" on public.students for select to authenticated using (user_id = (select auth.uid()) or (select app.is_owner()) or exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'manager'));
create policy "edit own profile" on public.students for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, delete on public.favorites to authenticated;
create policy "own favorites" on public.favorites for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Orders: the customer who owns it, or staff of that shop.
grant select on public.orders, public.order_items, public.order_status_history, public.quotations, public.payments to authenticated;
create policy "own or shop" on public.orders for select to authenticated using (user_id = (select auth.uid()) or app.staff_can('orders', shop_id) or app.staff_can('payments', shop_id) or app.staff_can('reports', shop_id) or app.staff_can('pos', shop_id));
create policy "via order" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "via order" on public.order_status_history for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "via order" on public.quotations for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "via order" on public.payments for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));

-- Staff-only, limited to their shop.
grant select on public.order_notes, public.order_item_costs, public.order_item_components, public.uploaded_documents, public.notifications, public.notification_logs, public.customers,
  public.inventory, public.inventory_movements, public.stock_transfers, public.cash_sessions, public.expenses, public.audit_logs, public.contact_messages to authenticated;
create policy "shop staff" on public.order_notes for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and app.staff_can('orders', o.shop_id)));
create policy "shop staff" on public.order_item_components for select to authenticated using (exists (select 1 from public.order_items i join public.orders o on o.id = i.order_id where i.id = order_item_id and app.staff_can('orders', o.shop_id)));
create policy "reports" on public.order_item_costs for select to authenticated using (exists (select 1 from public.order_items i join public.orders o on o.id = i.order_id where i.id = order_item_id and app.staff_can('reports', o.shop_id)));
create policy "shop staff" on public.uploaded_documents for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and app.staff_can('orders', o.shop_id)));
create policy "shop staff" on public.notifications for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and app.staff_can('orders', o.shop_id)));
create policy "via notification" on public.notification_logs for select to authenticated using (exists (select 1 from public.notifications n where n.id = notification_id));
create policy "shop customers" on public.customers for select to authenticated using ((select app.is_owner()) or exists (select 1 from public.orders o where o.customer_id = customers.id and app.staff_can('orders', o.shop_id)));
create policy "shop staff" on public.inventory for select to authenticated using (app.staff_can('inventory', shop_id) or app.staff_can('pos', shop_id) or app.staff_can('orders', shop_id));
create policy "shop staff" on public.inventory_movements for select to authenticated using (app.staff_can('inventory', shop_id));
create policy "shop staff" on public.stock_transfers for select to authenticated using (app.staff_can('inventory', from_shop) or app.staff_can('inventory', to_shop));
create policy "shop staff" on public.cash_sessions for select to authenticated using (app.staff_can('payments', shop_id));
create policy "shop staff" on public.expenses for select to authenticated using ((select app.is_owner()) or (shop_id is not null and app.staff_can('expenses', shop_id)));
create policy "owner or manager" on public.audit_logs for select to authenticated using ((select app.is_owner()) or (shop_id is not null and app.is_manager(shop_id)));
create policy "owner reads" on public.contact_messages for select to authenticated using ((select app.is_owner()));
grant update (handled) on public.contact_messages to authenticated;
create policy "owner updates" on public.contact_messages for update to authenticated using ((select app.is_owner())) with check ((select app.is_owner()));
grant delete on public.expenses to authenticated;
create policy "owner deletes" on public.expenses for delete to authenticated using ((select app.is_owner()) and session_id is null);

-- Storage. "documents" has no policies: only the server can touch it, and customers get short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('documents', 'documents', false, 52428800, array['application/pdf']),
  ('media', 'media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
