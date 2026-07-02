-- Landing-page CMS + settings: branding fields and structured hours/social
-- links on `locations` (jsonb, same flexible-config pattern already used
-- for `quoted_wait_settings`), and a second Storage bucket for hero/logo
-- images. See /Users/nithinboyapati/.claude/plans/noble-seeking-steele.md
-- for the Phase 5 rationale.

alter table locations
  add column hero_image_url text,
  add column logo_url text,
  add column accent_color text check (accent_color is null or accent_color ~ '^#[0-9a-fA-F]{6}$'),
  add column tagline text,
  add column about_text text,
  -- Keyed "0".."6" (Sun-Sat), matching the day-index convention already
  -- used for menu category scheduling (available_days) in Phase 2.
  add column business_hours jsonb not null default '{}',
  add column social_links jsonb not null default '{}';

insert into storage.buckets (id, name, public)
values ('location-branding', 'location-branding', true)
on conflict (id) do nothing;

-- Same trust level and path-namespacing (`{location_id}/{filename}`) as
-- the menu-images bucket from Phase 2 -- public read, owner/manager write.
create policy "location_branding_public_read" on storage.objects
  for select to public
  using (bucket_id = 'location-branding');

create policy "location_branding_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'location-branding'
    and private.has_location_role(
      (storage.foldername(name))[1]::uuid,
      array['owner', 'manager']::staff_role[]
    )
  );

create policy "location_branding_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'location-branding'
    and private.has_location_role(
      (storage.foldername(name))[1]::uuid,
      array['owner', 'manager']::staff_role[]
    )
  );

create policy "location_branding_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'location-branding'
    and private.has_location_role(
      (storage.foldername(name))[1]::uuid,
      array['owner', 'manager']::staff_role[]
    )
  );
