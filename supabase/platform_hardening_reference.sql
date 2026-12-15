-- MANUEL RENTALS — platform hardening reference
-- Applied to the production Supabase project on 2026-12-15.
-- Safe to re-run: policy is recreated and indexes use IF NOT EXISTS.
--
-- Public customer RPCs remain available to the anon role because the public
-- customer website uses them for reservation requests, inquiry submissions,
-- and request lookups. They are no longer executable by authenticated users
-- or inherited through PUBLIC.

revoke execute on function public.lookup_customer_request(uuid, text) from public, authenticated;
revoke execute on function public.submit_customer_booking(uuid, text, text, text, date, date) from public, authenticated;
revoke execute on function public.submit_customer_inquiry(text, text, text, text, text) from public, authenticated;

grant execute on function public.lookup_customer_request(uuid, text) to anon;
grant execute on function public.submit_customer_booking(uuid, text, text, text, date, date) to anon;
grant execute on function public.submit_customer_inquiry(text, text, text, text, text) to anon;

-- Evaluate auth.uid() once per statement rather than once per row.
drop policy if exists "Owner manages own expenses" on public.expenses;
create policy "Owner manages own expenses"
on public.expenses
for all
to authenticated
using (
  (select auth.uid()) = '6b051f9b-48cd-43e8-a948-2bd0c477a274'::uuid
  and owner_id = (select auth.uid())
)
with check (
  (select auth.uid()) = '6b051f9b-48cd-43e8-a948-2bd0c477a274'::uuid
  and owner_id = (select auth.uid())
);

-- Cover foreign keys used for joins and parent-row maintenance.
create index if not exists client_communication_logs_reservation_id_idx
  on public.client_communication_logs (reservation_id);
create index if not exists expenses_vehicle_id_idx
  on public.expenses (vehicle_id);
create index if not exists maintenance_records_owner_id_idx
  on public.maintenance_records (owner_id);
create index if not exists owner_tasks_reservation_id_idx
  on public.owner_tasks (reservation_id);
create index if not exists owner_tasks_vehicle_id_idx
  on public.owner_tasks (vehicle_id);
create index if not exists rental_handoffs_owner_id_idx
  on public.rental_handoffs (owner_id);
create index if not exists rental_handoffs_vehicle_id_idx
  on public.rental_handoffs (vehicle_id);
create index if not exists security_admin_events_owner_id_idx
  on public.security_admin_events (owner_id);
create index if not exists vehicle_documents_owner_id_idx
  on public.vehicle_documents (owner_id);
create index if not exists vehicle_inspections_owner_id_idx
  on public.vehicle_inspections (owner_id);


-- Public vehicle listing hardening (2026-12-15).
-- The view returns only safe listing fields and is evaluated as the caller.
-- Grant the anon role only the underlying columns required by the view.
alter view public.customer_vehicle_listings set (security_invoker = true);
grant select (id, make, model, year, color, daily_rate, photo_path, status, created_at)
  on public.vehicles to anon;

-- Owner-only tables are accessed by the authenticated owner portal and
-- SECURITY DEFINER customer RPCs, not directly by anonymous API clients.
revoke all privileges on table
  public.expenses,
  public.maintenance_records,
  public.reservations,
  public.vehicle_documents,
  public.vehicle_inspections
from anon;
