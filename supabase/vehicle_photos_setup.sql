-- MANUEL RENTALS — vehicle photo storage setup
-- Run this once in Supabase Dashboard > SQL Editor.
-- Vehicle images are public to view on the customer website.
-- Only the authenticated owner account may upload, replace, or remove images.

alter table public.vehicles
  add column if not exists photo_path text;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'vehicle-photos',
  'vehicle-photos',
  true,
  10485760,
  array['image/jpeg','image/png','image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Vehicle photos are publicly viewable" on storage.objects;
create policy "Vehicle photos are publicly viewable"
on storage.objects
for select
to public
using (bucket_id = 'vehicle-photos');

drop policy if exists "Owner can upload vehicle photos" on storage.objects;
create policy "Owner can upload vehicle photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'vehicle-photos'
  and lower(coalesce(auth.jwt() ->> 'email', '')) = 'v.manuel512@yahoo.com'
);

drop policy if exists "Owner can update vehicle photos" on storage.objects;
create policy "Owner can update vehicle photos"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'vehicle-photos'
  and lower(coalesce(auth.jwt() ->> 'email', '')) = 'v.manuel512@yahoo.com'
)
with check (
  bucket_id = 'vehicle-photos'
  and lower(coalesce(auth.jwt() ->> 'email', '')) = 'v.manuel512@yahoo.com'
);

drop policy if exists "Owner can delete vehicle photos" on storage.objects;
create policy "Owner can delete vehicle photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'vehicle-photos'
  and lower(coalesce(auth.jwt() ->> 'email', '')) = 'v.manuel512@yahoo.com'
);
