-- A file that arrived without its order can be kept for the order it probably belongs to.
-- It stays unattached, so neither the customer nor shop staff see it, until the owner says yes.
-- No foreign key on purpose: a second one to orders would make the API's "files of an order" joins ambiguous.
alter table public.uploaded_documents add column suggested_order uuid;
create index on public.uploaded_documents(suggested_order) where suggested_order is not null;

create or replace function public.documents_due() returns table (id uuid, path text) language sql stable security definer set search_path = '' as $$
  select d.id, d.path from public.uploaded_documents d left join public.orders o on o.id = d.order_id left join public.orders g on g.id = d.suggested_order
  where d.status <> 'deleted' and ((o.id is not null and o.status in ('collected','cancelled','rejected') and d.delete_after < now())
    or (d.order_id is null and d.created_at < now() - interval '24 hours' and (g.id is null or g.status in ('collected','cancelled','rejected')))) limit 200 $$;
