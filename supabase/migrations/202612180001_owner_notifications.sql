-- Persistent owner-only Notification Center history.
create table if not exists public.owner_notifications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source_key text not null,
  category text not null default 'operations' check (category in ('reservation','fleet','maintenance','security','astro','system','operations')),
  severity text not null default 'info' check (severity in ('info','warning','critical','success')),
  title text not null check (char_length(trim(title)) between 1 and 160),
  body text not null default '' check (char_length(body) <= 1000),
  target_page text not null default 'overview',
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique(owner_id, source_key)
);
alter table public.owner_notifications enable row level security;
drop policy if exists "Owner manages own notifications" on public.owner_notifications;
create policy "Owner manages own notifications"
on public.owner_notifications for all to authenticated
using (owner_id = (select auth.uid()) and (select auth.uid()) = '6b051f9b-48cd-43e8-a948-2bd0c477a274'::uuid)
with check (owner_id = (select auth.uid()) and (select auth.uid()) = '6b051f9b-48cd-43e8-a948-2bd0c477a274'::uuid);
create index if not exists owner_notifications_owner_created_idx on public.owner_notifications(owner_id, created_at desc);
create index if not exists owner_notifications_owner_unread_idx on public.owner_notifications(owner_id, read_at) where read_at is null;
