#!/usr/bin/env node
/* WingMaker Cambodia — checks the website the publish step wrote (node scripts/check-build.mjs _site)
   Stops the publish (exit code 1) when a page is broken in a way search engines or visitors would notice:
   - every page: one <h1>, a title and description, structured data that parses, links and pictures that exist
   - the home pages: canonical and language links, the right <html lang>
   - every page with language versions (hreflang): each version exists and points back
   - blog posts: BlogPosting structured data
   - sitemap.xml lists every page and only pages that exist; robots.txt points at it
   - test copies tell search engines not to list them; the real site does not
   With a fixture build (scripts/fixtures/*.json) it also checks that the fixture's text reached the pages. */
import { readFile, readdir } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const OUT = path.resolve(process.argv[2] || '_site');
const errors = [];
const warnings = [];
const fail = (page, msg) => errors.push(`${page}: ${msg}`);
const warn = (page, msg) => warnings.push(`${page}: ${msg}`);

const walk = async (dir) => {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p)); else out.push(p);
  }
  return out;
};
const rel = (file) => path.relative(OUT, file).split(path.sep).join('/');

if (!existsSync(path.join(OUT, 'index.html'))) {
  console.error(`[check] no website in ${OUT}: run the build first`);
  process.exit(1);
}

const robots = await readFile(path.join(OUT, 'robots.txt'), 'utf8');
const PRODUCTION = !/^Disallow:\s*\/\s*$/m.test(robots);
const sitemapUrl = (/^Sitemap:\s*(\S+)/m.exec(robots) || [])[1];
const SITE = PRODUCTION
  ? (sitemapUrl || '').replace(/\/sitemap\.xml$/, '')
  : (await readFile(path.join(OUT, 'index.html'), 'utf8')).match(/<link rel="canonical" href="([^"]+?)\/?"/)[1];
if (PRODUCTION && !sitemapUrl) fail('robots.txt', 'no Sitemap line');

const files = await walk(OUT);
const pages = files.filter((f) => f.endsWith('.html') && !rel(f).startsWith('admin/'));
const docs = {};

// does a link inside the site lead to a file?
const resolves = (fromFile, href) => {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean) return true;
  let target;
  if (clean.startsWith(`${SITE}/`)) target = path.join(OUT, clean.slice(SITE.length + 1));
  else if (clean.startsWith('/')) return true;   // 404.html uses the site folder, checked separately
  else target = path.resolve(path.dirname(fromFile), decodeURI(clean));
  if (existsSync(target) && statSync(target).isDirectory()) target = path.join(target, 'index.html');
  return existsSync(target);
};

for (const file of pages) {
  const name = rel(file);
  const doc = new JSDOM(await readFile(file, 'utf8')).window.document;
  docs[name] = doc;
  const is404 = name === '404.html';
  const h1 = doc.querySelectorAll('h1').length;
  if (h1 !== 1) fail(name, `${h1} <h1> headings (should be 1)`);
  if (!doc.title.trim()) fail(name, 'no <title>');
  if (!is404 && !doc.querySelector('meta[name="description"]')?.content.trim()) fail(name, 'no meta description');
  const robotsMeta = doc.querySelector('meta[name="robots"]')?.content || '';
  if (!is404 && PRODUCTION && /noindex/.test(robotsMeta)) fail(name, 'the real site must not say noindex');
  if (!PRODUCTION && !/noindex/.test(robotsMeta)) fail(name, 'a test copy must say noindex');
  if (!is404) {
    const canonical = doc.querySelector('link[rel="canonical"]')?.href || '';
    const expected = `${SITE}/${name.replace(/index\.html$/, '')}`;
    if (canonical !== expected) fail(name, `canonical is "${canonical}", expected "${expected}"`);
  }
  doc.querySelectorAll('script[type="application/ld+json"]').forEach((s, i) => {
    try { JSON.parse(s.textContent); } catch (e) { fail(name, `structured data block ${i + 1} does not parse: ${e.message}`); }
  });
  doc.querySelectorAll('img').forEach((img) => { if (!img.hasAttribute('alt')) fail(name, `picture without alt text: ${img.getAttribute('src')}`); });
  const refs = [
    ...[...doc.querySelectorAll('[src]')].map((el) => el.getAttribute('src')),
    ...[...doc.querySelectorAll('link[href], a[href]')].map((el) => el.getAttribute('href')),
  ].filter((u) => u && !/^(https?:|mailto:|tel:|data:|javascript:|#|\/)/i.test(u));
  refs.forEach((u) => { if (!resolves(file, u)) fail(name, `link or file not found: ${u}`); });
  if (is404) {
    // GitHub Pages shows this page at any depth, so its links start from the site folder (BASE)
    const base = (doc.querySelector('link[rel="icon"]')?.getAttribute('href') || '/').replace(/assets\/favicon\.png$/, '');
    doc.querySelectorAll('[href^="/"], [src^="/"]').forEach((el) => {
      const u = el.getAttribute('href') || el.getAttribute('src');
      if (!u.startsWith(base)) { fail(name, `link outside the site folder ${base}: ${u}`); return; }
      const target = path.join(OUT, u.slice(base.length).split('#')[0]);
      if (!existsSync(target) || (statSync(target).isDirectory() && !existsSync(path.join(target, 'index.html')))) fail(name, `link or file not found: ${u}`);
    });
  }
}

// home pages: language versions point at each other
const home = { en: docs['index.html'], km: docs['km/index.html'] };
if (!home.km) fail('km/index.html', 'missing');
Object.entries(home).forEach(([l, doc]) => {
  if (!doc) return;
  const name = l === 'en' ? 'index.html' : 'km/index.html';
  if (doc.documentElement.lang !== l) fail(name, `<html lang="${doc.documentElement.lang}">, expected "${l}"`);
  const alt = Object.fromEntries([...doc.querySelectorAll('link[rel="alternate"][hreflang]')].map((a) => [a.hreflang, a.href]));
  if (alt.en !== `${SITE}/` || alt.km !== `${SITE}/km/` || alt['x-default'] !== `${SITE}/`) fail(name, `language links are wrong: ${JSON.stringify(alt)}`);
  const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'] || [];
  const types = graph.map((n) => [].concat(n['@type']).join('+'));
  ['EducationalOrganization+LocalBusiness', 'WebSite', 'WebPage', 'Course'].forEach((t) => { if (!types.includes(t)) fail(name, `structured data has no ${t}`); });
  if (!doc.querySelector('[data-pgm] [data-f="title"]')?.textContent.trim()) fail(name, 'the program panel is empty');
  if (!doc.querySelector('[data-jobs-root] [data-region]') && !doc.querySelector('[data-jobs-root] [data-jobs-empty]:not([hidden])')) fail(name, 'the airline jobs list is empty');
});
// Khmer page: page text that is still the English text
if (home.en && home.km) {
  const en = new Map([...home.en.querySelectorAll('[data-i18n]')].map((el) => [el.dataset.i18n, el.textContent.trim()]));
  const same = [...home.km.querySelectorAll('[data-i18n]')]
    .filter((el) => /[A-Za-z]{3,}/.test(el.textContent) && el.textContent.trim() === en.get(el.dataset.i18n))
    .map((el) => el.dataset.i18n);
  if (same.length) warn('km/index.html', `${same.length} text(s) are still in English: ${[...new Set(same)].slice(0, 12).join(', ')}`);
}

// language versions point at each other (Google ignores one-way hreflang links)
const canonicalOf = Object.fromEntries(Object.entries(docs).map(([name, doc]) => [doc.querySelector('link[rel="canonical"]')?.href, name]));
Object.entries(docs).forEach(([name, doc]) => {
  const self = doc.querySelector('link[rel="canonical"]')?.href;
  doc.querySelectorAll('link[rel="alternate"][hreflang]').forEach((a) => {
    const other = canonicalOf[a.href];
    if (!other) { fail(name, `language version ${a.hreflang} is not a built page: ${a.href}`); return; }
    if (a.hreflang !== 'x-default' && docs[other].documentElement.lang !== a.hreflang) fail(name, `${a.href} is not in ${a.hreflang}`);
    // the other version must name this page under this page's own language
    const lang = doc.documentElement.lang;
    const back = [...docs[other].querySelectorAll(`link[rel="alternate"][hreflang="${lang}"]`)].map((b) => b.href);
    if (!back.includes(self)) fail(name, `${other} does not link back to ${self} as hreflang="${lang}"`);
  });
});
// blog posts
Object.entries(docs).filter(([name]) => /^(km\/)?blog\/[^/]+\/index\.html$/.test(name)).forEach(([name, doc]) => {
  const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]')?.textContent || '{}')['@graph'] || [];
  const post = graph.find((n) => n['@type'] === 'BlogPosting');
  if (!post) fail(name, 'structured data has no BlogPosting');
  else ['headline', 'datePublished', 'dateModified', 'image', 'author'].forEach((k) => { if (!post[k]) fail(name, `BlogPosting has no ${k}`); });
});

// sitemap
const sitemapFile = path.join(OUT, 'sitemap.xml');
const sm = new JSDOM(await readFile(sitemapFile, 'utf8'), { contentType: 'text/xml' }).window.document;
if (sm.querySelector('parsererror')) fail('sitemap.xml', 'not valid XML');
const locs = [...sm.getElementsByTagName('loc')].map((n) => n.textContent.trim());
locs.forEach((loc) => {
  if (!loc.startsWith(`${SITE}/`)) fail('sitemap.xml', `address outside the site: ${loc}`);
  else if (!resolves(path.join(OUT, 'index.html'), loc)) fail('sitemap.xml', `lists a page that does not exist: ${loc}`);
});
pages.filter((f) => rel(f) !== '404.html').forEach((f) => {
  const loc = `${SITE}/${rel(f).replace(/index\.html$/, '')}`;
  if (!locs.includes(loc)) fail('sitemap.xml', `does not list ${loc}`);
});

// fixture build: its text must be on the pages
const expectFile = path.join(OUT, '.expect.json');
if (existsSync(expectFile)) {
  const expect = JSON.parse(await readFile(expectFile, 'utf8'));
  Object.entries(expect).forEach(([name, strings]) => {
    if (name.startsWith('!')) {
      if (existsSync(path.join(OUT, name.slice(1)))) fail(name.slice(1), 'built, but the fixture says it must not be');
      return;
    }
    const doc = docs[name];
    if (!doc) { fail(name, 'expected by the fixture but not built'); return; }
    const html = doc.documentElement.outerHTML;
    strings.forEach((s) => {
      if (s.startsWith('!')) { if (html.includes(s.slice(1))) fail(name, `fixture text must not appear: "${s.slice(1)}"`); }
      else if (!html.includes(s)) fail(name, `fixture text missing: "${s}"`);
    });
  });
}

warnings.forEach((w) => console.warn(`[check] warning — ${w}`));
if (errors.length) {
  errors.forEach((e) => console.error(`[check] ${e}`));
  console.error(`[check] ${errors.length} problem(s): the website was not published`);
  process.exit(1);
}
console.log(`[check] ${pages.length} pages OK (${PRODUCTION ? 'real site' : 'test copy, noindex'}; ${locs.length} in the sitemap)`);
