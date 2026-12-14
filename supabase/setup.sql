-- =====================================================================
-- WingMaker Cambodia — CMS database setup
-- ---------------------------------------------------------------------
-- Run this ONCE in the Supabase dashboard:  SQL Editor → New query →
-- paste the whole file → Run.  It is safe to run again later.
--
-- It creates:
--   site_content          the website content staff edit at /admin
--   site_content_history  the previous version of anything that is changed
--   cms_staff             who is allowed to edit (everyone else can only read)
--   site-media            a public storage bucket for uploaded photos
--   blog_posts            the blog posts staff write at /admin (Blog)
--   blog_posts_history    the previous version of a changed or deleted post
--
-- Nothing here touches other tables in the project.
-- After running it, follow step 3 in CMS-SETUP.md to add the first owner.
-- =====================================================================

-- ---------- 0. Safety check ----------
-- If this project already has a DIFFERENT table with one of these names, stop
-- before changing anything (the whole file runs as one unit, so nothing is kept).
do $$
begin
  if to_regclass('public.site_content') is not null and not exists (
       select 1 from information_schema.columns
       where table_schema = 'public' and table_name = 'site_content' and column_name = 'value' and data_type = 'jsonb') then
    raise exception 'This project already has a different table called site_content. Nothing was changed - please tell the developer.';
  end if;
  if to_regclass('public.cms_staff') is not null and not exists (
       select 1 from information_schema.columns
       where table_schema = 'public' and table_name = 'cms_staff' and column_name = 'user_id' and data_type = 'uuid') then
    raise exception 'This project already has a different table called cms_staff. Nothing was changed - please tell the developer.';
  end if;
  if to_regclass('public.blog_posts') is not null and not exists (
       select 1 from information_schema.columns
       where table_schema = 'public' and table_name = 'blog_posts' and column_name = 'doc' and data_type = 'jsonb') then
    raise exception 'This project already has a different table called blog_posts. Nothing was changed - please tell the developer.';
  end if;
  if to_regclass('public.site_content_history') is not null and not exists (
       select 1 from information_schema.columns
       where table_schema = 'public' and table_name = 'site_content_history' and column_name = 'replaced_at') then
    raise exception 'This project already has a different table called site_content_history. Nothing was changed - please tell the developer.';
  end if;
end;
$$;

-- ---------- 1. Staff list ----------
create table if not exists public.cms_staff (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  email    text not null,
  role     text not null default 'editor' check (role in ('owner', 'editor')),
  added_at timestamptz not null default now()
);
alter table public.cms_staff enable row level security;

-- The signed-in person's CMS role: 'owner', 'editor', or null when they are not staff.
create or replace function public.cms_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.role from public.cms_staff s where s.user_id = (select auth.uid());
$$;

-- Staff can see the staff list. Changes only go through the two functions below.
drop policy if exists "cms staff can see the staff list" on public.cms_staff;
create policy "cms staff can see the staff list" on public.cms_staff
  for select to authenticated
  using (public.cms_role() is not null);

-- Owner adds a person who already has a login (Authentication → Users → Add user).
create or replace function public.cms_add_staff(staff_email text, staff_role text default 'editor')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  if public.cms_role() is distinct from 'owner' then
    raise exception 'Only an owner can add staff.';
  end if;
  if staff_role not in ('owner', 'editor') then
    raise exception 'Role must be owner or editor.';
  end if;
  select u.id into target from auth.users u where lower(u.email) = lower(trim(staff_email));
  if target is null then
    raise exception 'There is no login for % yet. Create it first in Supabase: Authentication > Users > Add user.', trim(staff_email);
  end if;
  insert into public.cms_staff (user_id, email, role)
  values (target, lower(trim(staff_email)), staff_role)
  on conflict (user_id) do update set role = excluded.role, email = excluded.email;
end;
$$;

-- Owner removes a person from the staff list (their login itself is not deleted).
create or replace function public.cms_remove_staff(staff_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  if public.cms_role() is distinct from 'owner' then
    raise exception 'Only an owner can remove staff.';
  end if;
  select s.user_id into target from public.cms_staff s where s.email = lower(trim(staff_email));
  if target is null then
    return;
  end if;
  if target = (select auth.uid()) then
    raise exception 'You cannot remove yourself.';
  end if;
  delete from public.cms_staff where user_id = target;
end;
$$;

revoke all on function public.cms_role() from public, anon;
revoke all on function public.cms_add_staff(text, text) from public, anon;
revoke all on function public.cms_remove_staff(text) from public, anon;
grant execute on function public.cms_role() to authenticated;
grant execute on function public.cms_add_staff(text, text) to authenticated;
grant execute on function public.cms_remove_staff(text) to authenticated;
revoke all on public.cms_staff from anon, authenticated;
grant select on public.cms_staff to authenticated;

-- ---------- 2. Website content ----------
create table if not exists public.site_content (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table public.site_content enable row level security;

create table if not exists public.site_content_history (
  id         bigint generated always as identity primary key,
  key        text not null,
  value      jsonb not null,
  updated_at timestamptz,
  updated_by text,
  replaced_at timestamptz not null default now()
);
-- No policies: the history can only be read from the Supabase dashboard.
alter table public.site_content_history enable row level security;

-- Stamp who saved, and keep the previous version.
create or replace function public.cms_stamp_content()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.value is distinct from old.value then
      insert into public.site_content_history (key, value, updated_at, updated_by)
      values (old.key, old.value, old.updated_at, old.updated_by);
    end if;
  end if;
  new.updated_at := now();
  new.updated_by := coalesce((select auth.jwt()) ->> 'email', 'dashboard');
  return new;
end;
$$;
revoke all on function public.cms_stamp_content() from public, anon, authenticated;

drop trigger if exists cms_stamp_content on public.site_content;
create trigger cms_stamp_content
  before insert or update on public.site_content
  for each row execute function public.cms_stamp_content();

-- Everyone can read the content (the website needs it). Only staff can write.
drop policy if exists "anyone can read site content" on public.site_content;
create policy "anyone can read site content" on public.site_content
  for select to anon, authenticated
  using (true);

drop policy if exists "cms staff can add site content" on public.site_content;
create policy "cms staff can add site content" on public.site_content
  for insert to authenticated
  with check (public.cms_role() is not null);

drop policy if exists "cms staff can change site content" on public.site_content;
create policy "cms staff can change site content" on public.site_content
  for update to authenticated
  using (public.cms_role() is not null)
  with check (public.cms_role() is not null);

revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;
revoke all on public.site_content_history from anon, authenticated;

-- ---------- 3. Photos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- The bucket is public, so anyone can view a photo by its link. Only staff can upload or delete.
drop policy if exists "cms staff can upload site media" on storage.objects;
create policy "cms staff can upload site media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-media' and public.cms_role() is not null);

drop policy if exists "cms staff can delete site media" on storage.objects;
create policy "cms staff can delete site media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-media' and public.cms_role() is not null);

-- ---------- 4. Blog posts ----------
-- One row per post. doc holds the text in English and Khmer (title, summary, body in Markdown,
-- FAQ), the cover photo, the author and the category. The address is /blog/<slug>/.
create table if not exists public.blog_posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  status       text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz not null default now(),   -- a later date schedules the post
  doc          jsonb not null default '{}'::jsonb check (jsonb_typeof(doc) = 'object'),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),   -- when the text last changed (shown to readers)
  updated_by   text
);
alter table public.blog_posts enable row level security;
create index if not exists blog_posts_published on public.blog_posts (published_at desc) where status = 'published';

create table if not exists public.blog_posts_history (
  id           bigint generated always as identity primary key,
  post_id      uuid not null,
  slug         text not null,
  status       text not null,
  published_at timestamptz,
  doc          jsonb not null,
  updated_at   timestamptz,
  updated_by   text,
  change       text not null,   -- 'changed' or 'deleted'
  replaced_at  timestamptz not null default now()
);
-- No policies: the history can only be read from the Supabase dashboard.
alter table public.blog_posts_history enable row level security;

-- Keep the previous version of a post, and stamp who saved it.
create or replace function public.cms_stamp_post()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    insert into public.blog_posts_history (post_id, slug, status, published_at, doc, updated_at, updated_by, change)
    values (old.id, old.slug, old.status, old.published_at, old.doc, old.updated_at, old.updated_by, 'deleted');
    return old;
  end if;
  if tg_op = 'UPDATE' then
    if (new.slug, new.status, new.published_at, new.doc) is distinct from (old.slug, old.status, old.published_at, old.doc) then
      insert into public.blog_posts_history (post_id, slug, status, published_at, doc, updated_at, updated_by, change)
      values (old.id, old.slug, old.status, old.published_at, old.doc, old.updated_at, old.updated_by, 'changed');
    end if;
    new.id := old.id;
    new.created_at := old.created_at;
    -- "Updated" on the post moves only when the text or address changes, not when it is published or unpublished
    new.updated_at := case when (new.doc, new.slug) is distinct from (old.doc, old.slug) then now() else old.updated_at end;
  else
    new.created_at := now();
    new.updated_at := now();
  end if;
  new.updated_by := coalesce((select auth.jwt()) ->> 'email', 'dashboard');
  return new;
end;
$$;
revoke all on function public.cms_stamp_post() from public, anon, authenticated;

drop trigger if exists cms_stamp_post on public.blog_posts;
create trigger cms_stamp_post
  before insert or update or delete on public.blog_posts
  for each row execute function public.cms_stamp_post();

-- Everyone can read published posts whose date has come (the website needs them).
-- Staff can read, write and delete every post, drafts included.
drop policy if exists "anyone can read published posts" on public.blog_posts;
create policy "anyone can read published posts" on public.blog_posts
  for select to anon, authenticated
  using (status = 'published' and published_at <= now());

drop policy if exists "cms staff can read all posts" on public.blog_posts;
create policy "cms staff can read all posts" on public.blog_posts
  for select to authenticated
  using (public.cms_role() is not null);

drop policy if exists "cms staff can add posts" on public.blog_posts;
create policy "cms staff can add posts" on public.blog_posts
  for insert to authenticated
  with check (public.cms_role() is not null);

drop policy if exists "cms staff can change posts" on public.blog_posts;
create policy "cms staff can change posts" on public.blog_posts
  for update to authenticated
  using (public.cms_role() is not null)
  with check (public.cms_role() is not null);

drop policy if exists "cms staff can delete posts" on public.blog_posts;
create policy "cms staff can delete posts" on public.blog_posts
  for delete to authenticated
  using (public.cms_role() is not null);

revoke all on public.blog_posts from anon, authenticated;
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;
revoke all on public.blog_posts_history from anon, authenticated;

-- If automatic publishing (publish.sql) is already installed, saving a post publishes the website too.
do $$
begin
  if to_regprocedure('public.cms_publish_after_change()') is not null then
    drop trigger if exists cms_publish_after_change on public.blog_posts;
    create trigger cms_publish_after_change
      after insert or update or delete on public.blog_posts
      for each statement execute function public.cms_publish_after_change();
  end if;
end;
$$;
