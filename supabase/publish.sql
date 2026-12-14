-- =====================================================================
-- WingMaker Cambodia — publish the website when staff save
-- ---------------------------------------------------------------------
-- Run this ONCE, after setup.sql, in the Supabase dashboard:
-- SQL Editor → New query → paste the whole file → Run. It is safe to run again.
--
-- When someone saves in the editor (/admin), Supabase asks GitHub to run the
-- "Publish website" workflow (.github/workflows/publish.yml). About two minutes later
-- the pages Google and AI search read carry the change. Visitors see it at once anyway.
--
-- It needs two secrets in Supabase Vault (CMS-SETUP.md, "Automatic publishing"):
--   github_publish_token   a GitHub fine-grained token: this repository only, Actions read and write
--   github_publish_repo    the repository, for example  pwintsan4238/wingmakeracademy
-- Until both are there, saving works as before and nothing is sent; the daily rebuild still runs.
--
-- It creates:
--   cms_publish_log            each request to GitHub (who, when, why), kept 90 days
--   cms_request_publish()      sends one request (used by the triggers and the button)
--   cms_publish_now()          the "Rebuild the website now" button (owners)
--   cms_publish_status()       what the editor's Publishing page shows (owners)
--   triggers on site_content and blog_posts
-- =====================================================================

-- ---------- 0. Needs setup.sql ----------
do $$
begin
  if to_regclass('public.site_content') is null or to_regprocedure('public.cms_role()') is null then
    raise exception 'Run setup.sql first, then this file. Nothing was changed.';
  end if;
end;
$$;

-- pg_net sends web requests from the database (Database → Extensions in the dashboard shows it as on).
create extension if not exists pg_net with schema extensions;

-- ---------- 1. Log ----------
create table if not exists public.cms_publish_log (
  id           bigint generated always as identity primary key,
  requested_at timestamptz not null default now(),
  requested_by text,
  reason       text not null,
  request_id   bigint,   -- pg_net's number for the request; GitHub's answer is in net._http_response for 6 hours
  skipped      text      -- why nothing was sent
);
-- No policies: read through cms_publish_status() or the dashboard.
alter table public.cms_publish_log enable row level security;
revoke all on public.cms_publish_log from anon, authenticated;

-- ---------- 2. Ask GitHub to publish ----------
create or replace function public.cms_request_publish(reason text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  token text;
  repo  text;
  req   bigint;
  who   text := coalesce((select auth.jwt()) ->> 'email', 'dashboard');
begin
  select trim(s.decrypted_secret) into token from vault.decrypted_secrets s where s.name = 'github_publish_token';
  select trim(s.decrypted_secret) into repo  from vault.decrypted_secrets s where s.name = 'github_publish_repo';
  repo := regexp_replace(coalesce(repo, ''), '^https://github\.com/|\.git$|/+$', '', 'g');

  if coalesce(token, '') = '' or repo !~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$' then
    insert into public.cms_publish_log (requested_by, reason, skipped)
    values (who, reason, 'Automatic publishing is not set up: github_publish_token or github_publish_repo is missing in Vault.');
    return null;
  end if;

  select net.http_post(
    url := 'https://api.github.com/repos/' || repo || '/actions/workflows/publish.yml/dispatches',
    body := jsonb_build_object('ref', 'main', 'inputs', jsonb_build_object('reason', left(reason, 100))),
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || token,
      'Accept', 'application/vnd.github+json',
      'X-GitHub-Api-Version', '2022-11-28',
      'User-Agent', 'wingmaker-cms',
      'Content-Type', 'application/json'),
    timeout_milliseconds := 10000
  ) into req;

  insert into public.cms_publish_log (requested_by, reason, request_id) values (who, reason, req);
  delete from public.cms_publish_log where requested_at < now() - interval '90 days';
  return req;
end;
$$;
revoke all on function public.cms_request_publish(text) from public, anon, authenticated;

-- ---------- 3. After every save ----------
-- Once per saved batch: the editor's save is one statement (insert … on conflict update),
-- which would otherwise fire both the insert and the update trigger.
create or replace function public.cms_publish_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- someone signed in who is not staff cannot change any row (row-level security), so there is nothing to publish
  if (select auth.uid()) is not null and public.cms_role() is null then
    return null;
  end if;
  if current_setting('wingmaker.publish_requested', true) = 'yes' then
    return null;
  end if;
  perform set_config('wingmaker.publish_requested', 'yes', true);
  begin
    perform public.cms_request_publish(case tg_table_name when 'blog_posts' then 'blog post saved' else 'content saved' end);
  exception when others then
    -- a problem reaching GitHub must never stop a save
    raise warning 'WingMaker: could not ask GitHub to publish: %', sqlerrm;
    begin
      insert into public.cms_publish_log (requested_by, reason, skipped)
      values (coalesce((select auth.jwt()) ->> 'email', 'dashboard'), tg_table_name, 'Could not send the request: ' || left(sqlerrm, 200));
    exception when others then null;
    end;
  end;
  return null;
end;
$$;
revoke all on function public.cms_publish_after_change() from public, anon, authenticated;

drop trigger if exists cms_publish_after_change on public.site_content;
create trigger cms_publish_after_change
  after insert or update or delete on public.site_content
  for each statement execute function public.cms_publish_after_change();

-- blog_posts comes with the blog part of setup.sql; if it is added later, setup.sql attaches the trigger itself
do $$
begin
  if to_regclass('public.blog_posts') is not null then
    drop trigger if exists cms_publish_after_change on public.blog_posts;
    create trigger cms_publish_after_change
      after insert or update or delete on public.blog_posts
      for each statement execute function public.cms_publish_after_change();
  end if;
end;
$$;

-- ---------- 4. For the editor's "Publishing" page (owners) ----------
create or replace function public.cms_publish_now()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.cms_role() is distinct from 'owner' then
    raise exception 'Only an owner can rebuild the website.';
  end if;
  return public.cms_request_publish('rebuild now');
end;
$$;

create or replace function public.cms_publish_status()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  repo text;
  has_token boolean;
  recent jsonb;
begin
  if public.cms_role() is distinct from 'owner' then
    raise exception 'Only an owner can see the publishing status.';
  end if;
  select trim(s.decrypted_secret) into repo from vault.decrypted_secrets s where s.name = 'github_publish_repo';
  select exists (select 1 from vault.decrypted_secrets s where s.name = 'github_publish_token' and coalesce(trim(s.decrypted_secret), '') <> '') into has_token;
  repo := nullif(regexp_replace(coalesce(repo, ''), '^https://github\.com/|\.git$|/+$', '', 'g'), '');

  select coalesce(jsonb_agg(row_to_json(x)::jsonb order by x.requested_at desc), '[]'::jsonb) into recent
  from (
    select l.requested_at, l.requested_by, l.reason, l.skipped,
           r.status_code, r.timed_out, r.error_msg,
           case when r.status_code >= 300 then left(r.content, 300) end as answer,
           l.request_id is not null and r.id is null and l.requested_at > now() - interval '6 hours' as waiting
    from public.cms_publish_log l
    left join net._http_response r on r.id = l.request_id
    order by l.id desc
    limit 8
  ) x;

  return jsonb_build_object('configured', has_token and repo is not null, 'repo', repo, 'recent', recent);
end;
$$;

revoke all on function public.cms_publish_now() from public, anon;
revoke all on function public.cms_publish_status() from public, anon;
grant execute on function public.cms_publish_now() to authenticated;
grant execute on function public.cms_publish_status() to authenticated;
