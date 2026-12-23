-- Business rules. Every price, stock level, role and payment state is decided here, never by the browser.
create schema if not exists app;
grant usage on schema app to anon, authenticated, service_role;

-- ───────── who is asking ─────────
create function app.is_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()) and active and role = 'owner') $$;
create function app.is_staff() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()) and active) $$;
create function app.staff_can(p_perm text, p_shop uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and (
    s.role = 'owner'
    or (s.shop_id = p_shop and (
      (s.role = 'manager' and p_perm in ('orders','payments','pos','inventory','discounts','reports','expenses'))
      or p_perm = any (s.permissions))))) $$;
create function app.is_manager(p_shop uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active
    and (s.role = 'owner' or (s.role = 'manager' and s.shop_id = p_shop))) $$;
create function app.can_catalog() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active
    and (s.role = 'owner' or 'catalog' = any (s.permissions))) $$;
create function app.staff_name() returns text language sql stable security definer set search_path = '' as $$
  select full_name from public.staff where user_id = (select auth.uid()) $$;
create function app.staff_id() returns uuid language sql stable security definer set search_path = '' as $$
  select user_id from public.staff where user_id = (select auth.uid()) $$;
create function app.fail(p_code text, p_detail text default '') returns void language plpgsql set search_path = '' as $$
begin raise exception using errcode = 'P0001', message = p_code, detail = coalesce(p_detail, ''); end $$;
create function app.setting_int(p_key text, p_default int) returns int language sql stable security definer set search_path = '' as $$
  select coalesce((select (value #>> '{}')::int from public.settings where key = p_key), p_default) $$;
create function app.norm_phone(p text) returns text language sql immutable set search_path = '' as $$
  select case when d ~ '^00216\d{8}$' then right(d, 8) when d ~ '^216\d{8}$' then right(d, 8)
              when d ~ '^00' then substr(d, 3) else nullif(d, '') end
  from (select regexp_replace(translate(coalesce(p, ''), '٠١٢٣٤٥٦٧٨٩', '0123456789'), '\D', '', 'g') d) x $$;
create function app.audit(p_action text, p_entity text, p_id text, p_shop uuid, p_data jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_logs (staff_id, staff_name, action, entity, entity_id, shop_id, data)
  values (app.staff_id(), coalesce(app.staff_name(), 'system'), p_action, p_entity, p_id, p_shop, p_data) $$;

create function app.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create function app.audit_row() returns trigger language plpgsql security definer set search_path = '' as $$
declare n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end; o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  r jsonb := coalesce(n, o); d jsonb;
begin
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(k, jsonb_build_object('from', o -> k, 'to', n -> k)) into d
    from jsonb_object_keys(n) k where n -> k is distinct from o -> k and k not in ('updated_at','sold_count','search');
    if d is null then return null; end if;
  else d := r - 'search'; end if;
  perform app.audit(lower(tg_op), tg_table_name, coalesce(r ->> 'id', r ->> 'user_id', r ->> 'product_id', r ->> 'key', r ->> 'slug', r ->> 'event'),
    nullif(r ->> 'shop_id', '')::uuid, d);
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['settings','shops','staff','products','product_costs','categories','universities','academic_years','subjects','promotions',
    'print_services','print_options','print_rates','notification_templates','content_pages','banners','announcements','testimonials','package_items','expenses'] loop
    execute format('create trigger audit_%1$s after insert or update or delete on public.%1$I for each row execute function app.audit_row()', t);
  end loop;
  foreach t in array array['settings','shops','staff','students','products','product_costs','inventory','orders','notification_templates','content_pages'] loop
    execute format('create trigger touch_%1$s before update on public.%1$I for each row execute function app.touch()', t);
  end loop;
end $$;

-- A year must belong to the university, a subject to the year.
create function app.product_guard() returns trigger language plpgsql set search_path = '' as $$
declare y public.academic_years; s public.subjects;
begin
  if new.department = 'general' then new.university_id := null; new.year_id := null; new.subject_id := null; new.is_package := false; new.package_tier := null; end if;
  if new.subject_id is not null then select * into s from public.subjects where id = new.subject_id; new.year_id := s.year_id; end if;
  if new.year_id is not null then select * into y from public.academic_years where id = new.year_id; new.university_id := y.university_id; end if;
  if new.category_id is not null and not exists (select 1 from public.categories c where c.id = new.category_id and c.department = new.department) then
    perform app.fail('BAD_CATEGORY'); end if;
  return new;
end $$;
create trigger product_guard before insert or update on public.products for each row execute function app.product_guard();
create function app.package_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.products where id = new.product_id and is_package) or not exists (select 1 from public.products where id = new.package_id and is_package)
  then perform app.fail('BAD_PACKAGE'); end if;
  return new;
end $$;
create trigger package_guard before insert or update on public.package_items for each row execute function app.package_guard();

create function app.on_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare m jsonb := new.raw_user_meta_data; y public.academic_years;
begin
  if m ->> 'kind' = 'student' then
    select * into y from public.academic_years where id::text = m ->> 'year_id' and active;
    insert into public.students (user_id, full_name, phone, university_id, year_id, locale)
    values (new.id, case when length(trim(m ->> 'full_name')) >= 2 then left(trim(m ->> 'full_name'), 120) else 'Student' end , left(coalesce(m ->> 'phone', ''), 30), y.university_id, y.id,
      case when m ->> 'locale' in ('fr','ar','en') then m ->> 'locale' else 'fr' end);
  end if;
  return new;
end $$;
create trigger papyrus_new_user after insert on auth.users for each row execute function app.on_new_user();
create function app.student_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.year_id is not null then select university_id into new.university_id from public.academic_years where id = new.year_id; end if;
  return new;
end $$;
create trigger student_guard before insert or update on public.students for each row execute function app.student_guard();

-- ───────── prices ─────────
create function app.unit_discount(p public.products, p_qty int, p_student boolean) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(max(least(p.price_m, case x.kind when 'percent' then round(p.price_m * x.value / 100.0)::int else x.value end)), 0)
  from public.promotions x
  where x.active and now() >= x.starts_at and (x.ends_at is null or now() < x.ends_at)
    and p_qty >= x.min_qty and (x.audience = 'all' or p_student)
    and case x.scope when 'all' then true when 'academic' then p.department = 'academic' when 'general' then p.department = 'general'
      when 'packages' then p.is_package when 'product' then x.product_id = p.id
      when 'category' then x.category_id = p.category_id or x.category_id = (select c.parent_id from public.categories c where c.id = p.category_id) end $$;

create function app.available(p_product uuid, p_shop uuid) returns int language sql stable security definer set search_path = '' as $$
  select case when p.is_package then coalesce((
      select min(coalesce(i.on_hand - i.reserved, 0) / k.qty) from public.package_items k
      left join public.inventory i on i.product_id = k.product_id and i.shop_id = p_shop where k.package_id = p.id), 0)::int
    else coalesce((select i.on_hand - i.reserved from public.inventory i where i.product_id = p.id and i.shop_id = p_shop), 0) end
  from public.products p where p.id = p_product $$;

-- config: {format,paper,quality,color,sides,binding,finishing:[codes],copies}; pages: one entry per document.
create function app.calc_print(p_service uuid, c jsonb, p_pages int[]) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s public.print_services; copies int := (c ->> 'copies')::int; pages int; sheets int; docs int := cardinality(p_pages);
  rate int; per_copy numeric := 0; g text; o public.print_options; missing boolean := false; f text; total numeric;
begin
  select * into s from public.print_services where id = p_service and active;
  if s.id is null then perform app.fail('SERVICE_UNAVAILABLE'); end if;
  if copies is null or copies not between 1 and 5000 or docs is null or docs = 0 then perform app.fail('BAD_PRINT_OPTIONS'); end if;
  if exists (select 1 from unnest(p_pages) x where x is null or x not between 1 and 5000) then perform app.fail('BAD_PRINT_OPTIONS'); end if;
  select sum(x), sum(case when c ->> 'sides' = 'double' then ceil(x / 2.0) else x end) into pages, sheets from unnest(p_pages) x;
  foreach g in array array['format','paper','quality','color','sides','binding'] loop
    if c ->> g is null then continue; end if;
    select * into o from public.print_options where grp = g and code = c ->> g and active;
    if o.id is null then perform app.fail('BAD_PRINT_OPTIONS', g); end if;
    if g in ('paper','quality','binding') and (o.per_sheet_m is null or o.per_copy_m is null) then missing := true;
    else per_copy := per_copy + coalesce(o.per_sheet_m, 0)::numeric * sheets + coalesce(o.per_copy_m, 0) * docs; end if;
  end loop;
  for f in select distinct jsonb_array_elements_text(coalesce(c -> 'finishing', '[]'::jsonb)) loop
    select * into o from public.print_options where grp = 'finishing' and code = f and active;
    if o.id is null then perform app.fail('BAD_PRINT_OPTIONS', 'finishing'); end if;
    if o.per_sheet_m is null or o.per_copy_m is null then missing := true;
    else per_copy := per_copy + o.per_sheet_m::numeric * sheets + o.per_copy_m * docs; end if;
  end loop;
  select r.per_page_m into rate from public.print_rates r
    where r.format = c ->> 'format' and r.color = c ->> 'color' and r.min_pages <= pages::bigint * copies order by r.min_pages desc limit 1;
  -- By default the shop looks at every file and sets its price. The owner can switch the online calculator back on.
  if s.mode = 'quote' or missing or rate is null or coalesce((select value from public.settings where key = 'manual_print_price'), 'true'::jsonb) <> 'false'::jsonb then
    return jsonb_build_object('quote', true, 'total_m', null, 'pages', pages, 'sheets', sheets, 'copies', copies);
  end if;
  total := s.base_m + copies * (per_copy + rate::numeric * pages);
  if total > 2000000000 then perform app.fail('BAD_PRINT_OPTIONS'); end if;
  return jsonb_build_object('quote', false, 'total_m', total::int, 'pages', pages, 'sheets', sheets, 'copies', copies);
end $$;
create function public.print_estimate(p_service uuid, p_config jsonb, p_pages int[]) returns jsonb
language sql stable security definer set search_path = '' as $$ select app.calc_print(p_service, p_config, p_pages) $$;

-- ───────── notifications queue ─────────
create function app.enqueue(o public.orders, p_event text, p_suffix text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare ch text; rcpt text; st public.notif_status; why text; nid uuid; loc text := o.locale;
begin
  if o.channel = 'pos' then return; end if;
  foreach ch in array array['email','whatsapp'] loop
    if not exists (select 1 from public.notification_templates where event = p_event and channel = ch and locale = loc and enabled) then continue; end if;
    rcpt := case ch when 'email' then o.email else o.phone_norm end; st := 'queued'; why := null;
    if rcpt is null then st := 'skipped'; why := 'no_recipient';
    elsif ch = 'whatsapp' and not o.whatsapp_consent then st := 'skipped'; why := 'no_consent'; end if;
    insert into public.notifications (order_id, event, channel, dedupe_key, recipient, locale, status, last_error)
    values (o.id, p_event, ch, o.id || ':' || p_event || ':' || ch || p_suffix, rcpt, loc, st, why)
    on conflict (dedupe_key) do nothing returning id into nid;
    if nid is not null then insert into public.notification_logs (notification_id, status, detail) values (nid, st, why); end if;
  end loop;
end $$;
create function public.claim_notifications(p_limit int default 20) returns setof public.notifications
language sql security definer set search_path = '' as $$
  update public.notifications n set status = 'sending', locked_at = now(), attempts = attempts + 1
  where n.id in (select id from public.notifications
    where (status in ('queued','failed') and next_attempt_at <= now() and attempts < 5) or (status = 'sending' and locked_at < now() - interval '10 minutes' and attempts < 5)
    order by created_at limit p_limit for update skip locked)
  returning n.* $$;
create function public.finish_notification(p_id uuid, p_status public.notif_status, p_detail text, p_provider_id text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.notifications set status = p_status, last_error = case when p_status = 'sent' then null else left(p_detail, 500) end,
    provider_id = coalesce(p_provider_id, provider_id), sent_at = case when p_status = 'sent' then now() end, locked_at = null,
    attempts = case when p_status = 'awaiting_config' then 0 else attempts end,
    next_attempt_at = now() + (interval '1 minute' * power(4, least(attempts, 5)))
  where id = p_id;
  insert into public.notification_logs (notification_id, status, detail) values (p_id, p_status, left(p_detail, 500));
end $$;
create function public.resend_notification(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare n public.notifications; o public.orders;
begin
  select * into n from public.notifications where id = p_id for update;
  select * into o from public.orders where id = n.order_id;
  if o.id is null or not app.staff_can('orders', o.shop_id) then perform app.fail('FORBIDDEN'); end if;
  if n.status = 'sending' then perform app.fail('ALREADY_SENDING'); end if;
  if n.recipient is null then perform app.fail('NO_RECIPIENT'); end if;
  if n.channel = 'whatsapp' and not o.whatsapp_consent then perform app.fail('NO_CONSENT'); end if;
  update public.notifications set status = 'queued', attempts = 0, next_attempt_at = now(), last_error = null where id = p_id;
  insert into public.notification_logs (notification_id, status, detail) values (p_id, 'queued', 'manual resend by ' || app.staff_name());
end $$;

-- ───────── stock primitives (callers hold the order lock) ─────────
create function app.reserve(p_order uuid, p_shop uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r record; nm text;
begin
  -- Locking in product order prevents deadlocks; the lock plus the no_oversell constraint stops overselling.
  for r in select c.product_id, sum(c.qty)::int need from public.order_item_components c join public.order_items i on i.id = c.order_item_id
           where i.order_id = p_order group by 1 order by 1 loop
    update public.inventory set reserved = reserved + r.need where product_id = r.product_id and shop_id = p_shop and on_hand - reserved >= r.need;
    if not found then select name_fr into nm from public.products where id = r.product_id; perform app.fail('OUT_OF_STOCK', nm); end if;
  end loop;
end $$;
create function app.release(p_order uuid, p_shop uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select c.product_id, sum(c.qty)::int need from public.order_item_components c join public.order_items i on i.id = c.order_item_id
           where i.order_id = p_order group by 1 order by 1 loop
    update public.inventory set reserved = reserved - r.need where product_id = r.product_id and shop_id = p_shop;
  end loop;
end $$;
create function app.consume(p_order uuid, p_shop uuid, p_was_reserved boolean) returns void language plpgsql security definer set search_path = '' as $$
declare r record; bal int; nm text;
begin
  for r in select c.product_id, sum(c.qty)::int need from public.order_item_components c join public.order_items i on i.id = c.order_item_id
           where i.order_id = p_order group by 1 order by 1 loop
    if p_was_reserved then
      update public.inventory set on_hand = on_hand - r.need, reserved = reserved - r.need where product_id = r.product_id and shop_id = p_shop returning on_hand into bal;
    else
      update public.inventory set on_hand = on_hand - r.need where product_id = r.product_id and shop_id = p_shop and on_hand - reserved >= r.need returning on_hand into bal;
    end if;
    if not found then select name_fr into nm from public.products where id = r.product_id; perform app.fail('OUT_OF_STOCK', nm); end if;
    insert into public.inventory_movements (product_id, shop_id, kind, qty, balance, unit_cost_m, order_id, staff_id)
    values (r.product_id, p_shop, 'sale', -r.need, bal, (select cost_m from public.product_costs where product_id = r.product_id), p_order, app.staff_id());
  end loop;
  update public.products p set sold_count = sold_count + i.q from (select product_id, sum(qty)::int q from public.order_items where order_id = p_order and product_id is not null group by 1) i where p.id = i.product_id;
end $$;

create function app.new_ref() returns text language plpgsql set search_path = '' as $$
declare b bytea; r text; a constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
begin
  loop
    b := extensions.gen_random_bytes(8); r := 'PAP-';
    for i in 0..7 loop r := r || substr(a, (get_byte(b, i) & 31) + 1, 1); if i = 3 then r := r || '-'; end if; end loop;
    if not exists (select 1 from public.orders where ref = r) then return r; end if;
  end loop;
end $$;

-- Adds product lines to an order at today's server-side prices.
create function app.add_products(p_order uuid, p_items jsonb, p_student boolean, p_online boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r record; p public.products; d int; item uuid; cost int;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 60 then perform app.fail('EMPTY_CART'); end if;
  for r in select (x ->> 'product_id')::uuid pid, sum((x ->> 'qty')::int)::int qty from jsonb_array_elements(p_items) x group by 1 order by 1 loop
    select * into p from public.products where id = r.pid and not archived;
    if p.id is null or not p.available or (p_online and not p.reservable) then perform app.fail('PRODUCT_UNAVAILABLE', p.name_fr); end if;
    if r.qty is null or r.qty not between 1 and 1000 then perform app.fail('BAD_QUANTITY', p.name_fr); end if;
    if p_online and p.department = 'academic' and not p_student then perform app.fail('STUDENT_REQUIRED'); end if;
    d := app.unit_discount(p, r.qty, p_student);
    insert into public.order_items (order_id, kind, product_id, category_id, name_fr, name_ar, name_en, qty, unit_m, discount_m, total_m)
    values (p_order, case when p.is_package then 'package' else 'product' end, p.id, p.category_id, p.name_fr, p.name_ar, p.name_en, r.qty, p.price_m, d * r.qty, (p.price_m - d) * r.qty)
    returning id into item;
    if p.is_package then
      insert into public.order_item_components select item, k.product_id, k.qty * r.qty from public.package_items k where k.package_id = p.id;
      if not found then perform app.fail('OUT_OF_STOCK', p.name_fr); end if;
    else insert into public.order_item_components values (item, p.id, r.qty); end if;
    -- Only stored when every component's cost is known, so profit is never silently overstated.
    select case when count(*) = count(pc.cost_m) then sum(pc.cost_m * c.qty) end into cost
      from public.order_item_components c left join public.product_costs pc on pc.product_id = c.product_id where c.order_item_id = item;
    if cost is not null then insert into public.order_item_costs values (item, cost); end if;
  end loop;
end $$;
create function app.order_department(p_order uuid) returns public.department language sql stable security definer set search_path = '' as $$
  select case when bool_and(p.department = 'academic') then 'academic' when bool_and(p.department = 'general') then 'general' else 'mixed' end::public.department
  from public.order_items i join public.products p on p.id = i.product_id where i.order_id = p_order $$;

-- ───────── customer: place an order (server only) ─────────
create function public.place_order(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders; k text := p ->> 'idempotency_key'; uid uuid := (p ->> 'user_id')::uuid; stu boolean; sh public.shops; pr jsonb := p -> 'print';
  s public.print_services; pages int[]; calc jsonb; cust uuid; nphone text := app.norm_phone(p ->> 'phone'); mail text := nullif(lower(trim(p ->> 'email')), '');
  nm text := trim(p ->> 'full_name'); n int; docs uuid[]; copies int;
begin
  if k is null or length(k) < 16 then perform app.fail('BAD_REQUEST'); end if;
  select * into o from public.orders where idempotency_key = k;
  if o.id is not null then return jsonb_build_object('id', o.id, 'ref', o.ref, 'duplicate', true); end if;
  select * into sh from public.shops where id = (p ->> 'shop_id')::uuid and active;
  if sh.id is null then perform app.fail('SHOP_REQUIRED'); end if;
  if nm is null or length(nm) not between 2 and 120 then perform app.fail('NAME_REQUIRED'); end if;
  if nphone is null or length(nphone) not between 8 and 15 then perform app.fail('PHONE_REQUIRED'); end if;
  if pr is not null and mail is null then perform app.fail('EMAIL_REQUIRED'); end if;
  stu := uid is not null and exists (select 1 from public.students where user_id = uid);

  if uid is not null then
    insert into public.customers (user_id, kind, full_name, phone, phone_norm, email) values (uid, 'student', nm, p ->> 'phone', nphone, mail)
    on conflict (user_id) do update set full_name = excluded.full_name, phone = excluded.phone, phone_norm = excluded.phone_norm, email = excluded.email returning id into cust;
  else
    -- Guests are matched only when phone AND email are both identical, never on the phone alone.
    select id into cust from public.customers where user_id is null and kind = 'guest' and mail is not null and phone_norm = nphone and lower(email) = mail limit 1;
    if cust is null then insert into public.customers (kind, full_name, phone, phone_norm, email) values ('guest', nm, p ->> 'phone', nphone, mail) returning id into cust; end if;
  end if;

  insert into public.orders (ref, shop_id, department, channel, customer_id, user_id, customer_type, full_name, phone, phone_norm, email, locale, whatsapp_consent, customer_note, idempotency_key)
  values (app.new_ref(), sh.id, case when pr is null then 'general' else 'printing' end::public.department, 'online', cust, uid, case when stu then 'student' else 'guest' end,
    nm, p ->> 'phone', nphone, mail, coalesce(p ->> 'locale', 'fr'), coalesce((p ->> 'whatsapp_consent')::boolean, false), nullif(left(trim(p ->> 'note'), 2000), ''), k)
  returning * into o;
  insert into public.order_status_history (order_id, to_status) values (o.id, 'submitted');

  if pr is null then
    perform app.add_products(o.id, p -> 'items', stu, true);
    perform app.reserve(o.id, sh.id);
    update public.orders set department = app.order_department(o.id), stock_state = 'reserved',
      subtotal_m = t.s, discount_m = t.d, total_m = t.t
      from (select sum(unit_m * qty)::int s, sum(discount_m)::int d, sum(total_m)::int t from public.order_items where order_id = o.id) t
      where id = o.id returning * into o;
  else
    select * into s from public.print_services where id = (pr ->> 'service_id')::uuid and active;
    if s.id is null or not exists (select 1 from public.shop_services where shop_id = sh.id and service_id = s.id) then perform app.fail('SERVICE_UNAVAILABLE'); end if;
    if jsonb_array_length(coalesce(pr -> 'document_ids', '[]')) > 0 then
      select array_agg(x::uuid) into docs from jsonb_array_elements_text(pr -> 'document_ids') x;
      if cardinality(docs) > app.setting_int('upload_max_files', 5) then perform app.fail('TOO_MANY_FILES'); end if;
      -- Page counts come from the files the server inspected, not from the form.
      update public.uploaded_documents set order_id = o.id, user_id = uid
        where id = any (docs) and session_hash = pr ->> 'session_hash' and status = 'valid' and order_id is null;
      get diagnostics n = row_count;
      if n <> cardinality(docs) then perform app.fail('DOCUMENT_MISSING'); end if;
      select array_agg(d.pages) into pages from public.uploaded_documents d where d.order_id = o.id;
    else pages := array[(pr -> 'config' ->> 'pages')::int]; end if;
    calc := app.calc_print(s.id, pr -> 'config', pages);
    if coalesce((pr ->> 'want_quote')::boolean, false) then calc := calc || '{"quote":true,"total_m":null}'; end if;
    copies := (calc ->> 'copies')::int;
    insert into public.order_items (order_id, kind, service_id, name_fr, name_ar, name_en, qty, unit_m, total_m, config)
    values (o.id, 'print', s.id, s.name_fr, s.name_ar, s.name_en, copies, null, (calc ->> 'total_m')::int,
      (pr -> 'config') || jsonb_build_object('pages', (calc ->> 'pages')::int, 'sheets', (calc ->> 'sheets')::int, 'files', cardinality(docs)));
    update public.orders set subtotal_m = (calc ->> 'total_m')::int, total_m = (calc ->> 'total_m')::int, price_is_estimate = true, status = 'awaiting_confirmation' where id = o.id returning * into o;
    insert into public.order_status_history (order_id, from_status, to_status) values (o.id, 'submitted', 'awaiting_confirmation');
  end if;
  perform app.enqueue(o, 'order_submitted');
  return jsonb_build_object('id', o.id, 'ref', o.ref, 'duplicate', false);
exception when unique_violation then
  select * into o from public.orders where idempotency_key = k;
  if o.id is null then raise; end if;
  return jsonb_build_object('id', o.id, 'ref', o.ref, 'duplicate', true);
end $$;

-- ───────── order lifecycle ─────────
create function app.move(p_order uuid, p_to public.order_status, p_note text) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare o public.orders; f public.order_status; days int; ev text;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null then perform app.fail('NOT_FOUND'); end if;
  f := o.status;
  if f = p_to then return o; end if;
  if not (case f
    when 'submitted' then p_to in ('awaiting_confirmation','confirmed','rejected','cancelled')
    when 'awaiting_confirmation' then p_to in ('confirmed','rejected','cancelled')
    when 'confirmed' then p_to in ('awaiting_payment','in_production','ready','cancelled')
    when 'awaiting_payment' then p_to in ('in_production','ready','cancelled')
    when 'in_production' then p_to in ('ready','cancelled')
    when 'ready' then p_to in ('in_production','collected','cancelled')
    else false end) then perform app.fail('BAD_TRANSITION', f || ' → ' || p_to); end if;
  if p_to in ('confirmed','awaiting_payment','in_production','ready','collected') and o.total_m is null then perform app.fail('PRICE_REQUIRED'); end if;
  if p_to = 'collected' and o.paid_m < o.total_m then perform app.fail('NOT_PAID'); end if;
  if p_to in ('cancelled','rejected') and o.paid_m > 0 then perform app.fail('REFUND_FIRST'); end if;
  if p_to in ('cancelled','rejected') and o.stock_state = 'reserved' then perform app.release(o.id, o.shop_id); o.stock_state := 'released'; end if;
  if p_to = 'collected' and o.stock_state = 'reserved' then perform app.consume(o.id, o.shop_id, true); o.stock_state := 'consumed'; end if;
  update public.orders set status = p_to, stock_state = o.stock_state, handled_by = coalesce(app.staff_id(), handled_by),
    price_is_estimate = case when p_to = 'confirmed' then false else price_is_estimate end,
    payment_status = case when p_to = 'collected' then 'paid' else payment_status end,
    collected_at = case when p_to = 'collected' then now() else collected_at end where id = o.id returning * into o;
  if p_to in ('collected','cancelled','rejected') then
    days := app.setting_int('document_retention_days', 30);
    update public.uploaded_documents set delete_after = now() + make_interval(days => days) where order_id = o.id and status = 'valid';
  end if;
  insert into public.order_status_history (order_id, from_status, to_status, staff_id, staff_name, note) values (o.id, f, p_to, app.staff_id(), app.staff_name(), nullif(trim(p_note), ''));
  perform app.audit('status', 'orders', o.ref, o.shop_id, jsonb_build_object('from', f, 'to', p_to, 'note', p_note));
  ev := case p_to when 'confirmed' then 'order_confirmed' when 'in_production' then 'production_started' when 'ready' then 'ready_for_pickup' when 'cancelled' then 'order_cancelled' when 'rejected' then 'order_rejected' end;
  if ev is not null then perform app.enqueue(o, ev); end if;
  return o;
end $$;
create function app.staff_order(p_order uuid, p_perm text) returns public.orders language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null or not app.staff_can(p_perm, o.shop_id) then perform app.fail('FORBIDDEN'); end if;
  return o;
end $$;
create function public.set_order_status(p_order uuid, p_status public.order_status, p_note text default null, p_eta timestamptz default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.staff_order(p_order, 'orders');
  if p_eta is not null then update public.orders set eta = p_eta where id = p_order; end if;
  perform app.move(p_order, p_status, p_note);
end $$;
create function public.set_order_eta(p_order uuid, p_eta timestamptz) returns void language plpgsql security definer set search_path = '' as $$
begin perform app.staff_order(p_order, 'orders'); update public.orders set eta = p_eta where id = p_order; end $$;
create function public.add_order_note(p_order uuid, p_body text) returns void language plpgsql security definer set search_path = '' as $$
begin perform app.staff_order(p_order, 'orders');
  insert into public.order_notes (order_id, staff_id, staff_name, body) values (p_order, app.staff_id(), app.staff_name(), trim(p_body)); end $$;

create function public.set_quote(p_order uuid, p_amount int, p_note text default null, p_eta timestamptz default null) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.orders := app.staff_order(p_order, 'orders'); q uuid;
begin
  if o.department <> 'printing' or o.status not in ('submitted','awaiting_confirmation','confirmed') then perform app.fail('BAD_TRANSITION'); end if;
  if p_amount is null or p_amount < o.paid_m then perform app.fail('BAD_AMOUNT'); end if;
  update public.quotations set status = 'superseded' where order_id = o.id and status = 'sent';
  insert into public.quotations (order_id, amount_m, note, eta, staff_id) values (o.id, p_amount, nullif(trim(p_note), ''), p_eta, app.staff_id()) returning id into q;
  update public.orders set total_m = p_amount, subtotal_m = p_amount, price_is_estimate = false, eta = coalesce(p_eta, eta), status = 'awaiting_confirmation', handled_by = app.staff_id() where id = o.id;
  if o.status <> 'awaiting_confirmation' then
    insert into public.order_status_history (order_id, from_status, to_status, staff_id, staff_name) values (o.id, o.status, 'awaiting_confirmation', app.staff_id(), app.staff_name()); end if;
  update public.order_items set total_m = p_amount where order_id = o.id;
  perform app.audit('quote', 'orders', o.ref, o.shop_id, jsonb_build_object('amount_m', p_amount));
  select * into o from public.orders where id = o.id;
  perform app.enqueue(o, 'quotation_ready', ':' || q);
end $$;
-- Server only: the web server has already proven who the customer is.
create function public.respond_quote(p_order uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare q uuid;
begin
  perform 1 from public.orders where id = p_order for update;
  update public.quotations set status = case when p_accept then 'accepted' else 'declined' end, responded_at = now() where order_id = p_order and status = 'sent' returning id into q;
  if q is null then perform app.fail('NO_QUOTE'); end if;
  perform app.move(p_order, case when p_accept then 'confirmed' else 'cancelled' end::public.order_status, case when p_accept then 'Customer accepted the quotation' else 'Customer declined the quotation' end);
end $$;
create function public.customer_cancel(p_order uuid) returns void language plpgsql security definer set search_path = '' as $$
declare s public.order_status;
begin
  select status into s from public.orders where id = p_order for update;
  if s is null or s not in ('submitted','awaiting_confirmation','confirmed','awaiting_payment') then perform app.fail('TOO_LATE_TO_CANCEL'); end if;
  perform app.move(p_order, 'cancelled', 'Cancelled by the customer');
end $$;

create function app.pay(o public.orders, p_kind text, p_amount int, p_key text, p_note text) returns uuid language plpgsql security definer set search_path = '' as $$
declare pid uuid; np int;
begin
  insert into public.payments (order_id, shop_id, kind, amount_m, note, session_id, staff_id, staff_name, idempotency_key)
  values (o.id, o.shop_id, p_kind, p_amount, nullif(trim(p_note), ''), (select id from public.cash_sessions where shop_id = o.shop_id and closed_at is null), app.staff_id(), app.staff_name(), p_key)
  returning id into pid;
  np := o.paid_m + case p_kind when 'payment' then p_amount else -p_amount end;
  update public.orders set paid_m = np, payment_status = case when np = 0 then case p_kind when 'refund' then 'refunded' else 'unpaid' end when np >= total_m then 'paid' else 'partial' end::public.payment_status where id = o.id;
  perform app.audit(p_kind, 'payments', o.ref, o.shop_id, jsonb_build_object('amount_m', p_amount, 'payment_id', pid));
  return pid;
end $$;
create function public.record_payment(p_order uuid, p_kind text, p_amount int, p_key text, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare o public.orders := app.staff_order(p_order, 'payments'); pid uuid;
begin
  if p_key is null then perform app.fail('BAD_REQUEST'); end if;
  select id into pid from public.payments where idempotency_key = p_key; if pid is not null then return pid; end if;
  if p_amount is null or p_amount <= 0 then perform app.fail('BAD_AMOUNT'); end if;
  if p_kind = 'payment' then
    if o.total_m is null or o.status in ('submitted','awaiting_confirmation') then perform app.fail('CONFIRM_FIRST'); end if;
    if o.status in ('cancelled','rejected') then perform app.fail('BAD_TRANSITION'); end if;
    if p_amount > o.total_m - o.paid_m then perform app.fail('BAD_AMOUNT'); end if;
  elsif p_kind = 'refund' then
    if not app.is_manager(o.shop_id) then perform app.fail('FORBIDDEN'); end if;
    if p_amount > o.paid_m then perform app.fail('BAD_AMOUNT'); end if;
  else perform app.fail('BAD_REQUEST'); end if;
  return app.pay(o, p_kind, p_amount, p_key, p_note);
end $$;
-- One tap at the counter: take the balance in cash and hand the order over.
create function public.collect_order(p_order uuid, p_key text) returns uuid language plpgsql security definer set search_path = '' as $$
declare o public.orders := app.staff_order(p_order, 'orders'); pid uuid;
begin
  if o.status = 'collected' then select id into pid from public.payments where order_id = o.id order by created_at desc limit 1; return pid; end if;
  if o.status <> 'ready' then perform app.fail('NOT_READY'); end if;
  if o.total_m > o.paid_m then pid := public.record_payment(o.id, 'payment', o.total_m - o.paid_m, p_key, null); end if;
  perform app.move(o.id, 'collected', null);
  return pid;
end $$;
create function public.change_pickup(p_order uuid, p_shop uuid) returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders := app.staff_order(p_order, 'orders');
begin
  if not app.is_manager(o.shop_id) then perform app.fail('FORBIDDEN'); end if;
  if o.status in ('collected','cancelled','rejected') then perform app.fail('BAD_TRANSITION'); end if;
  if o.shop_id = p_shop then return; end if;
  if not exists (select 1 from public.shops where id = p_shop and active) then perform app.fail('SHOP_REQUIRED'); end if;
  if exists (select 1 from public.order_items i where i.order_id = o.id and i.service_id is not null and not exists (select 1 from public.shop_services ss where ss.shop_id = p_shop and ss.service_id = i.service_id))
    then perform app.fail('SERVICE_UNAVAILABLE'); end if;
  if o.stock_state = 'reserved' then perform app.reserve(o.id, p_shop); perform app.release(o.id, o.shop_id); end if;
  update public.orders set shop_id = p_shop where id = o.id;
  perform app.audit('change_pickup', 'orders', o.ref, p_shop, jsonb_build_object('from', o.shop_id, 'to', p_shop));
end $$;

-- ───────── inventory operations ─────────
create function public.adjust_stock(p_product uuid, p_shop uuid, p_kind public.movement_kind, p_qty int, p_reason text default null, p_cost int default null) returns int
language plpgsql security definer set search_path = '' as $$
declare i public.inventory; d int; total int; oc int;
begin
  if not app.staff_can('inventory', p_shop) then perform app.fail('FORBIDDEN'); end if;
  if p_kind not in ('add','remove','damaged','lost','correction','return') then perform app.fail('BAD_REQUEST'); end if;
  if p_qty is null or p_qty < 0 or p_qty > 1000000 or (p_qty = 0 and p_kind <> 'correction') then perform app.fail('BAD_QUANTITY'); end if;
  if p_kind <> 'add' and coalesce(trim(p_reason), '') = '' then perform app.fail('REASON_REQUIRED'); end if;
  if not exists (select 1 from public.products where id = p_product and not is_package) then perform app.fail('PRODUCT_UNAVAILABLE'); end if;
  insert into public.inventory (product_id, shop_id) values (p_product, p_shop) on conflict do nothing;
  select * into i from public.inventory where product_id = p_product and shop_id = p_shop for update;
  d := case when p_kind in ('add','return') then p_qty when p_kind = 'correction' then p_qty - i.on_hand else -p_qty end;
  if d = 0 then return i.on_hand; end if;
  if i.on_hand + d < i.reserved then perform app.fail('STOCK_TOO_LOW', i.reserved::text); end if;
  if p_kind = 'add' and p_cost is not null then
    if p_cost < 0 then perform app.fail('BAD_AMOUNT'); end if;
    select coalesce(sum(on_hand), 0) into total from public.inventory where product_id = p_product;
    select cost_m into oc from public.product_costs where product_id = p_product;
    insert into public.product_costs (product_id, cost_m) values (p_product, p_cost)
    on conflict (product_id) do update set cost_m = round((oc::numeric * total + p_cost::numeric * p_qty) / (total + p_qty))::int;
  end if;
  update public.inventory set on_hand = on_hand + d where product_id = p_product and shop_id = p_shop;
  insert into public.inventory_movements (product_id, shop_id, kind, qty, balance, unit_cost_m, reason, staff_id)
  values (p_product, p_shop, p_kind, d, i.on_hand + d, coalesce(p_cost, (select cost_m from public.product_costs where product_id = p_product)), nullif(trim(p_reason), ''), app.staff_id());
  perform app.audit('stock_' || p_kind, 'inventory', p_product::text, p_shop, jsonb_build_object('qty', d, 'balance', i.on_hand + d, 'reason', p_reason));
  return i.on_hand + d;
end $$;
create function public.transfer_stock(p_from uuid, p_to uuid, p_items jsonb, p_note text default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare t uuid; r record; bal int; nm text; c int;
begin
  if not app.staff_can('inventory', p_from) then perform app.fail('FORBIDDEN'); end if;
  if p_from = p_to or not exists (select 1 from public.shops where id = p_to) then perform app.fail('SHOP_REQUIRED'); end if;
  if coalesce(jsonb_array_length(p_items), 0) = 0 then perform app.fail('EMPTY_CART'); end if;
  insert into public.stock_transfers (from_shop, to_shop, note, staff_id) values (p_from, p_to, nullif(trim(p_note), ''), app.staff_id()) returning id into t;
  for r in select (x ->> 'product_id')::uuid pid, sum((x ->> 'qty')::int)::int qty from jsonb_array_elements(p_items) x group by 1 order by 1 loop
    select name_fr into nm from public.products where id = r.pid and not is_package;
    if nm is null or r.qty is null or r.qty <= 0 then perform app.fail('BAD_QUANTITY', nm); end if;
    insert into public.inventory (product_id, shop_id) values (r.pid, p_to) on conflict do nothing;
    perform 1 from public.inventory where product_id = r.pid and shop_id in (p_from, p_to) order by shop_id for update;
    select cost_m into c from public.product_costs where product_id = r.pid;
    update public.inventory set on_hand = on_hand - r.qty where product_id = r.pid and shop_id = p_from and on_hand - reserved >= r.qty returning on_hand into bal;
    if not found then perform app.fail('OUT_OF_STOCK', nm); end if;
    insert into public.inventory_movements (product_id, shop_id, kind, qty, balance, unit_cost_m, reason, transfer_id, staff_id) values (r.pid, p_from, 'transfer_out', -r.qty, bal, c, p_note, t, app.staff_id());
    update public.inventory set on_hand = on_hand + r.qty where product_id = r.pid and shop_id = p_to returning on_hand into bal;
    insert into public.inventory_movements (product_id, shop_id, kind, qty, balance, unit_cost_m, reason, transfer_id, staff_id) values (r.pid, p_to, 'transfer_in', r.qty, bal, c, p_note, t, app.staff_id());
  end loop;
  perform app.audit('transfer', 'stock_transfers', t::text, p_from, jsonb_build_object('to', p_to, 'items', p_items));
  return t;
end $$;

-- ───────── counter sales and register ─────────
create function public.pos_sale(p_shop uuid, p_items jsonb, p_discount int, p_key text, p_note text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders; pid uuid; s int; d int; t int;
begin
  if not app.staff_can('pos', p_shop) then perform app.fail('FORBIDDEN'); end if;
  if p_key is null or length(p_key) < 16 then perform app.fail('BAD_REQUEST'); end if;
  select * into o from public.orders where idempotency_key = p_key;
  if o.id is not null then return jsonb_build_object('id', o.id, 'ref', o.ref); end if;
  if coalesce(p_discount, 0) < 0 then perform app.fail('BAD_AMOUNT'); end if;
  if coalesce(p_discount, 0) > 0 and not app.staff_can('discounts', p_shop) then perform app.fail('DISCOUNT_FORBIDDEN'); end if;
  insert into public.orders (ref, shop_id, department, channel, customer_type, full_name, status, created_by, handled_by, idempotency_key, customer_note)
  values (app.new_ref(), p_shop, 'general', 'pos', 'walkin', 'Client comptoir', 'submitted', app.staff_id(), app.staff_id(), p_key, nullif(trim(p_note), '')) returning * into o;
  perform app.add_products(o.id, p_items, false, false);
  select sum(unit_m * qty)::int, sum(discount_m)::int, sum(total_m)::int into s, d, t from public.order_items where order_id = o.id;
  if coalesce(p_discount, 0) > t then perform app.fail('BAD_AMOUNT'); end if;
  t := t - coalesce(p_discount, 0); d := d + coalesce(p_discount, 0);
  perform app.consume(o.id, p_shop, false);
  update public.orders set department = app.order_department(o.id), subtotal_m = s, discount_m = d, total_m = t, stock_state = 'consumed', status = 'collected', collected_at = now() where id = o.id returning * into o;
  insert into public.order_status_history (order_id, to_status, staff_id, staff_name) values (o.id, 'collected', app.staff_id(), app.staff_name());
  if t > 0 then pid := app.pay(o, 'payment', t, null, null); else update public.orders set payment_status = 'paid' where id = o.id; end if;
  return jsonb_build_object('id', o.id, 'ref', o.ref, 'payment_id', pid);
end $$;
create function app.register_expected(p_session uuid) returns int language sql stable security definer set search_path = '' as $$
  select (s.opening_m + coalesce((select sum(case kind when 'payment' then amount_m else -amount_m end) from public.payments where session_id = s.id), 0)
    - coalesce((select sum(amount_m) from public.expenses where session_id = s.id), 0))::int from public.cash_sessions s where s.id = p_session $$;
create function public.open_register(p_shop uuid, p_opening int) returns uuid language plpgsql security definer set search_path = '' as $$
declare i uuid;
begin
  if not app.staff_can('payments', p_shop) then perform app.fail('FORBIDDEN'); end if;
  insert into public.cash_sessions (shop_id, opened_by, opening_m) values (p_shop, app.staff_id(), p_opening) returning id into i;
  perform app.audit('open', 'cash_sessions', i::text, p_shop, jsonb_build_object('opening_m', p_opening));
  return i;
exception when unique_violation then perform app.fail('REGISTER_OPEN'); return null;
end $$;
create function public.close_register(p_session uuid, p_counted int, p_note text default null) returns int language plpgsql security definer set search_path = '' as $$
declare s public.cash_sessions; e int;
begin
  select * into s from public.cash_sessions where id = p_session and closed_at is null for update;
  if s.id is null or not app.staff_can('payments', s.shop_id) then perform app.fail('FORBIDDEN'); end if;
  if p_counted is null or p_counted < 0 then perform app.fail('BAD_AMOUNT'); end if;
  e := app.register_expected(s.id);
  update public.cash_sessions set closed_at = now(), closed_by = app.staff_id(), counted_m = p_counted, expected_m = e, note = nullif(trim(p_note), '') where id = s.id;
  perform app.audit('close', 'cash_sessions', s.id::text, s.shop_id, jsonb_build_object('expected_m', e, 'counted_m', p_counted));
  return p_counted - e;
end $$;
create function public.register_balance(p_session uuid) returns int language plpgsql stable security definer set search_path = '' as $$
declare s uuid;
begin
  select shop_id into s from public.cash_sessions where id = p_session;
  if s is null or not app.staff_can('payments', s) then perform app.fail('FORBIDDEN'); end if;
  return app.register_expected(p_session);
end $$;
create function public.add_expense(p_shop uuid, p_category text, p_amount int, p_note text, p_date date, p_from_register boolean) returns uuid language plpgsql security definer set search_path = '' as $$
declare i uuid; s uuid;
begin
  if (p_shop is null and not app.is_owner()) or (p_shop is not null and not app.staff_can('expenses', p_shop)) then perform app.fail('FORBIDDEN'); end if;
  if p_amount is null or p_amount <= 0 or coalesce(trim(p_category), '') = '' then perform app.fail('BAD_AMOUNT'); end if;
  if p_from_register then
    select id into s from public.cash_sessions where shop_id = p_shop and closed_at is null;
    if s is null then perform app.fail('REGISTER_CLOSED'); end if;
  end if;
  insert into public.expenses (shop_id, category, amount_m, note, spent_on, from_register, session_id, staff_id)
  values (p_shop, trim(p_category), p_amount, nullif(trim(p_note), ''), coalesce(p_date, (now() at time zone 'Africa/Tunis')::date), coalesce(p_from_register, false), s, app.staff_id()) returning id into i;
  return i;
end $$;

-- ───────── reports ─────────
create function public.report(p_from date, p_to date, p_shop uuid default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a timestamptz := p_from::timestamp at time zone 'Africa/Tunis'; b timestamptz := (p_to + 1)::timestamp at time zone 'Africa/Tunis'; r jsonb; owner boolean := app.is_owner();
begin
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 1100 then perform app.fail('BAD_REQUEST'); end if;
  if not owner and (p_shop is null or not app.staff_can('reports', p_shop)) then perform app.fail('FORBIDDEN'); end if;
  with done as (select * from public.orders where status = 'collected' and collected_at >= a and collected_at < b and (p_shop is null or shop_id = p_shop)),
  pay as (select p.*, o.status ostatus from public.payments p join public.orders o on o.id = p.order_id where p.created_at >= a and p.created_at < b and (p_shop is null or p.shop_id = p_shop)),
  exp as (select * from public.expenses where spent_on between p_from and p_to and (p_shop is null or shop_id = p_shop)),
  -- An order-level counter discount is spread over its lines so every breakdown adds up to revenue.
  it as (select i.*, d.shop_id, c.cost_m, case when sum(i.total_m) over (partition by i.order_id) > 0 then i.total_m::numeric * d.total_m / sum(i.total_m) over (partition by i.order_id) else 0 end net
         from public.order_items i join done d on d.id = i.order_id left join public.order_item_costs c on c.order_item_id = i.id),
  live as (select * from public.orders where p_shop is null or shop_id = p_shop),
  refunds as (select coalesce(sum(amount_m), 0) v from pay where kind = 'refund' and ostatus = 'collected')
  select jsonb_build_object(
    'revenue_m', coalesce((select sum(total_m) from done), 0) - (select v from refunds),
    'refunds_m', (select v from refunds),
    'sales', (select count(*) from done),
    'cash_in_m', coalesce((select sum(amount_m) from pay where kind = 'payment'), 0),
    'cash_out_m', coalesce((select sum(amount_m) from pay where kind = 'refund'), 0),
    'expenses_m', coalesce((select sum(amount_m) from exp), 0),
    'cost_m', coalesce((select sum(cost_m) from it), 0),
    'lines_without_cost', (select count(*) from it where cost_m is null),
    'outstanding_m', coalesce((select sum(total_m - paid_m) from live where status in ('confirmed','awaiting_payment','in_production','ready')), 0),
    'orders_created', (select count(*) from live where created_at >= a and created_at < b and channel = 'online'),
    'pending', (select count(*) from live where status = 'submitted'),
    'awaiting_confirmation', (select count(*) from live where status = 'awaiting_confirmation'),
    'in_production', (select count(*) from live where status = 'in_production'),
    'ready', (select count(*) from live where status = 'ready'),
    'low_stock', (select count(*) from public.inventory i join public.products p on p.id = i.product_id where not p.archived and (p_shop is null or i.shop_id = p_shop) and i.on_hand - i.reserved <= coalesce(p.low_stock, app.setting_int('low_stock_default', 5))),
    'inventory_value_m', coalesce((select sum(i.on_hand::bigint * c.cost_m) from public.inventory i join public.product_costs c on c.product_id = i.product_id where p_shop is null or i.shop_id = p_shop), 0),
    'by_day', coalesce((select jsonb_agg(jsonb_build_object('day', d::date, 'v', coalesce((select sum(total_m) from done where (collected_at at time zone 'Africa/Tunis')::date = d::date), 0)) order by d) from generate_series(p_from::timestamp, p_to::timestamp, '1 day') d where p_to - p_from <= 370), '[]'),
    'by_shop', coalesce((select jsonb_agg(x) from (select s.name_fr, s.name_ar, s.name_en, coalesce(sum(d.total_m), 0) v, count(d.id) n from public.shops s left join done d on d.shop_id = s.id where p_shop is null or s.id = p_shop group by s.id order by s.sort) x), '[]'),
    'by_department', coalesce((select jsonb_agg(x) from (select case when i.kind = 'print' then 'printing' else p.department::text end k, round(sum(i.net)) v, sum(i.qty) n from it i left join public.products p on p.id = i.product_id group by 1 order by 2 desc) x), '[]'),
    'by_category', coalesce((select jsonb_agg(x) from (select c.name_fr, c.name_ar, c.name_en, round(sum(i.net)) v, sum(i.qty) n from it i left join public.categories c on c.id = i.category_id where i.kind <> 'print' group by c.id, c.name_fr, c.name_ar, c.name_en order by 4 desc limit 30) x), '[]'),
    'by_product', coalesce((select jsonb_agg(x) from (select max(i.name_fr) name_fr, max(i.name_ar) name_ar, max(i.name_en) name_en, round(sum(i.net)) v, sum(i.qty) n, sum(i.cost_m) cost from it i where i.kind <> 'print' group by i.product_id order by 4 desc limit 50) x), '[]'),
    'by_service', coalesce((select jsonb_agg(x) from (select max(i.name_fr) name_fr, max(i.name_ar) name_ar, max(i.name_en) name_en, round(sum(i.net)) v, count(*) n from it i where i.kind = 'print' group by i.service_id order by 4 desc) x), '[]'),
    'expenses_by_category', coalesce((select jsonb_agg(x) from (select category k, sum(amount_m) v from exp group by 1 order by 2 desc) x), '[]')
  ) into r;
  return r;
end $$;

-- Prices exactly as an order would, so the basket never shows a different total from the reservation.
create function public.price_cart(p_items jsonb, p_student boolean) returns table (id uuid, qty int, unit_m int, discount_m int)
language sql stable security definer set search_path = '' as $$
  select p.id, r.qty, p.price_m, app.unit_discount(p, r.qty, p_student)
  from jsonb_to_recordset(p_items) r(product_id uuid, qty int) join public.products p on p.id = r.product_id
  where p.available and not p.archived and r.qty between 1 and 1000 $$;

-- ───────── accounts and housekeeping ─────────
create function public.claim_guest_orders() returns int language plpgsql security definer set search_path = '' as $$
declare u auth.users; n int;
begin
  select * into u from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if u.id is null then perform app.fail('EMAIL_NOT_VERIFIED'); end if;
  -- Ownership is proven by the verified email address; a matching phone number is never enough.
  update public.orders set user_id = u.id where user_id is null and channel = 'online' and lower(email) = lower(u.email);
  get diagnostics n = row_count; return n;
end $$;
create function public.hit_rate_limit(p_key text, p_max int, p_seconds int) returns boolean language sql security definer set search_path = '' as $$
  insert into public.rate_limits as r (key) values (p_key)
  on conflict (key) do update set hits = case when r.window_start < now() - make_interval(secs => p_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_seconds) then now() else r.window_start end
  returning hits <= p_max $$;
create function public.documents_due() returns table (id uuid, path text) language sql stable security definer set search_path = '' as $$
  select d.id, d.path from public.uploaded_documents d left join public.orders o on o.id = d.order_id
  where d.status <> 'deleted' and ((o.id is not null and o.status in ('collected','cancelled','rejected') and d.delete_after < now())
    or (d.order_id is null and d.created_at < now() - interval '24 hours')) limit 200 $$;
create function public.purge_rate_limits() returns void language sql security definer set search_path = '' as $$ delete from public.rate_limits where window_start < now() - interval '2 days' $$;

-- ───────── public catalogue (runs with owner rights on purpose: it exposes only safe columns) ─────────
create view public.catalog with (security_barrier = true) as
select p.id, p.department, p.slug, p.sku, p.name_fr, p.name_ar, p.name_en, p.desc_fr, p.desc_ar, p.desc_en, p.category_id, c.slug category_slug, c.parent_id category_parent,
  p.university_id, p.year_id, p.subject_id, p.price_m, app.unit_discount(p, 1, false) discount_m, app.unit_discount(p, 1, true) student_discount_m,
  p.is_package, p.package_tier, p.available, p.reservable, p.featured, p.sold_count, p.created_at, p.search,
  (select i.path from public.product_images i where i.product_id = p.id order by i.sort limit 1) image,
  coalesce((select jsonb_object_agg(s.id, greatest(app.available(p.id, s.id), 0)) from public.shops s where s.active), '{}') stock
from public.products p left join public.categories c on c.id = p.category_id
where not p.archived and p.available;
