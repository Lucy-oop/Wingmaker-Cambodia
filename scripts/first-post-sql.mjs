#!/usr/bin/env node
/* Writes supabase/first-post.sql from supabase/first-post.json (npm run first-post-sql).
   The SQL adds the Emirates open day post to the blog as a DRAFT, so an owner reads it in the
   editor (Blog) and presses Publish. It never replaces a post that already has the same address. */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const post = JSON.parse(await readFile(path.join(ROOT, 'supabase/first-post.json'), 'utf8'));
const json = JSON.stringify(post.doc, null, 2);
const TAG = '$post$';
if (json.includes(TAG)) throw new Error(`the post text contains ${TAG}`);
const quote = (t) => `'${String(t).replace(/'/g, "''")}'`;

const sql = [
  '-- =====================================================================',
  '-- WingMaker Cambodia — the first blog post (Emirates open day in Phnom Penh)',
  '-- ---------------------------------------------------------------------',
  '-- Run ONCE, after setup.sql: SQL Editor → New query → paste → Run.',
  '-- The post arrives as a DRAFT: open the editor (/admin → Blog), read it, then press Publish.',
  '-- If a post with this address already exists, nothing changes.',
  '-- (Written by scripts/first-post-sql.mjs from supabase/first-post.json; edit that file instead.)',
  '-- =====================================================================',
  'insert into public.blog_posts (slug, status, published_at, doc)',
  'values (',
  `  ${quote(post.slug)},`,
  "  'draft',",
  `  ${quote(post.published_at)},`,
  `  ${TAG}${json}${TAG}::jsonb`,
  ')',
  'on conflict (slug) do nothing;',
  '',
].join('\n');

await writeFile(path.join(ROOT, 'supabase/first-post.sql'), sql);
console.log('wrote supabase/first-post.sql');
