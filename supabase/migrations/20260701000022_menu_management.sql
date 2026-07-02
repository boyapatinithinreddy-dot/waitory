-- Menu management: per-item photos, a same-day "sold out" toggle distinct
-- from the permanent is_active switch, category-level scheduling windows,
-- and the first Supabase Storage bucket in this project (menu photo
-- uploads). See /Users/nithinboyapati/.claude/plans/noble-seeking-steele.md
-- for the Phase 2 rationale.

alter table menu_items
  add column image_url text,
  add column is_sold_out boolean not null default false;

alter table menu_categories
  add column available_days smallint[] not null default '{0,1,2,3,4,5,6}',
  add column available_start_time time,
  add column available_end_time time;

insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

-- Anyone can view menu photos (same trust level as the hotlinked category
-- images already used elsewhere in the app).
create policy "menu_images_public_read" on storage.objects
  for select to public
  using (bucket_id = 'menu-images');

-- Uploads are namespaced {location_id}/{filename} so authorization can
-- reuse the same private.has_location_role() check as the menu tables
-- themselves -- the first path segment must be a location the uploader
-- has owner/manager access to.
create policy "menu_images_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'menu-images'
    and private.has_location_role(
      (storage.foldername(name))[1]::uuid,
      array['owner', 'manager']::staff_role[]
    )
  );

create policy "menu_images_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'menu-images'
    and private.has_location_role(
      (storage.foldername(name))[1]::uuid,
      array['owner', 'manager']::staff_role[]
    )
  );

create policy "menu_images_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'menu-images'
    and private.has_location_role(
      (storage.foldername(name))[1]::uuid,
      array['owner', 'manager']::staff_role[]
    )
  );
