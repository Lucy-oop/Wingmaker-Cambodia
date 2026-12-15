#!/usr/bin/env node
/* WingMaker Cambodia — publish step
   ---------------------------------------------------------
   Writes the finished website into _site/ for GitHub Pages (.github/workflows/publish.yml):
   - index.html (English) and km/index.html (Khmer) with the CMS content already in the HTML,
     so search engines and AI tools that do not run JavaScript read the real page
   - each page's title, description, share picture, language links and structured data (JSON-LD)
   - the blog from the blog_posts table: /blog/, /blog/<slug>/ and Khmer versions under /km/blog/
   - robots.txt, sitemap.xml and 404.html
   In the browser cms.js and main.js still run as before; they reuse the same render code (cms.js).

   node scripts/build.mjs                       content from Supabase (cms-config.js), or the defaults
   node scripts/build.mjs --fixture file.json   content from a file instead (tests)
   node scripts/build.mjs --out dir             write somewhere other than _site/
   node scripts/build.mjs --production          build the real site (otherwise only when GITHUB_REPOSITORY
                                                is the productionRepo in cms-config.js); any other build
                                                tells search engines not to list it
   node scripts/build.mjs --base /path/         the folder the site is served from (default: worked out) */
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';
import { marked } from 'marked';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const flag = (name) => args.includes(name);
const OUT = path.resolve(ROOT, opt('--out') || '_site');
const NOW = Date.now();
const read = (file) => readFile(path.join(ROOT, file), 'utf8');
const log = (...m) => console.log('[build]', ...m);

/* ---------------- Settings ---------------- */
const loadConfig = async () => {
  const sandbox = { window: {} };
  vm.runInNewContext(await read('cms-config.js'), sandbox);
  return sandbox.window.CMS_CONFIG || {};
};
const CFG = await loadConfig();
const SITE = String(CFG.siteUrl || 'https://wingmaker-kh.com').replace(/\/+$/, '');
const REPO = process.env.GITHUB_REPOSITORY || '';
const PRODUCTION = flag('--production') || (!!REPO && REPO.toLowerCase() === String(CFG.productionRepo || '').toLowerCase());
const repoName = REPO.split('/')[1] || '';
// where the built site is served from: '/' on the real domain, '/<repo>/' on a github.io project page
const BASE = opt('--base') || (PRODUCTION || !repoName || repoName.endsWith('.github.io') ? '/' : `/${repoName}/`);
const LIVE = !!(CFG.url && CFG.key);

/* ---------------- Content ---------------- */
// rows from the Supabase tables (or the fixture file): { site_content: [{ key, value, updated_at }], blog_posts: [...] }
const loadRows = async () => {
  const fixture = opt('--fixture');
  if (fixture) {
    log(`content: ${fixture}`);
    const data = JSON.parse(await readFile(path.resolve(process.cwd(), fixture), 'utf8'));
    return { site_content: data.site_content || [], blog_posts: 'blog_posts' in data ? data.blog_posts : null, expect: data.expect };
  }
  if (!LIVE) {
    log('content: built-in defaults (cms-config.js has no Supabase project)');
    return { site_content: [], blog_posts: null };   // null: no blog table to read
  }
  const get = async (table, query) => {
    const headers = { apikey: CFG.key };
    if (CFG.key.startsWith('eyJ')) headers.Authorization = `Bearer ${CFG.key}`;
    const res = await fetch(`${CFG.url.replace(/\/+$/, '')}/rest/v1/${table}?${query}`, { headers });
    // a failed request stops the build: the last good website stays online
    if (!res.ok) throw new Error(`Supabase ${table}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
    return res.json();
  };
  log(`content: Supabase ${CFG.url}`);
  const site_content = await get('site_content', 'select=key,value,updated_at');
  let blog_posts = null;
  // visitors may read published posts whose date has come (row-level security); asked for explicitly as well
  try { blog_posts = await get('blog_posts', `select=id,slug,status,published_at,doc,updated_at&status=eq.published&published_at=lte.${new Date(NOW).toISOString()}&order=published_at.desc`); }
  catch (e) { if (!/HTTP 404|PGRST205|does not exist|schema cache/i.test(e.message)) throw e; log('no blog_posts table yet (run the blog part of setup.sql)'); }
  return { site_content, blog_posts };
};
const ROWS = await loadRows();

// the last time anything on the website changed: the newest saved content, or the newest commit
const gitDate = () => { try { return execFileSync('git', ['log', '-1', '--format=%cI'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) { return ''; } };
const newest = (...dates) => dates.filter((d) => d && !Number.isNaN(Date.parse(d))).sort((a, b) => Date.parse(b) - Date.parse(a))[0] || new Date(NOW).toISOString();
const day = (iso) => new Date(iso).toISOString().slice(0, 10);
const HOME_MODIFIED = newest(gitDate(), ...ROWS.site_content.map((r) => r.updated_at));

/* ---------------- Helpers ---------------- */
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inLang = (v, l) => (v && (v[l] || v.en)) || '';
const abs = (p) => (/^https?:\/\//i.test(p) ? p : `${SITE}/${String(p).replace(/^(\.\.\/|\.\/)+/, '')}`);
const DEFAULT_SHARE = 'assets/share.jpg';
const shareImage = (seo) => (!seo.shareImage || /^data:/i.test(seo.shareImage) ? DEFAULT_SHARE : seo.shareImage);
const jsonForScript = (data) => JSON.stringify(data, null, 2).replace(/</g, '\\u003c');
const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const isRelative = (u) => !!u && !/^([a-z][a-z0-9+.-]*:|\/|#|\?)/i.test(u);
const pageUrl = (rel) => `${SITE}/${rel}`;

// relative links and pictures in a page that is moved into a sub-folder
const rebase = (doc, prefix) => {
  doc.querySelectorAll('[src], [href], [srcset], [poster]').forEach((el) => {
    ['src', 'href', 'poster'].forEach((a) => {
      const v = el.getAttribute(a);
      if (v != null && isRelative(v)) el.setAttribute(a, prefix + v);
    });
    const set = el.getAttribute('srcset');
    if (set) {
      el.setAttribute('srcset', set.split(',').map((part) => {
        const [u, ...rest] = part.trim().split(/\s+/);
        return [isRelative(u) ? prefix + u : u, ...rest].join(' ');
      }).join(', '));
    }
  });
};

const meta = (doc, attr, key, value) => {
  let el = doc.head.querySelector(`meta[${attr}="${key}"]`);
  if (value == null || value === '') { if (el) el.remove(); return; }
  if (!el) {
    el = doc.createElement('meta');
    el.setAttribute(attr, key);
    const anchor = [...doc.head.querySelectorAll('meta')].pop();
    if (anchor) anchor.after(el); else doc.head.prepend(el);
  }
  el.setAttribute('content', value);
};

// a page in jsdom with the site's scripts loaded in "build" mode (cms.js only defines its renderers)
const SCRIPTS = { defaults: await read('content-defaults.js'), i18n: await read('i18n.js'), cms: await read('cms.js') };
const pageWindow = (html, url) => {
  const problems = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('error', (...m) => problems.push(m.map(String).join(' ')));
  virtualConsole.on('jsdomError', (e) => problems.push(String(e && (e.stack || e.message || e))));
  virtualConsole.on('warn', (...m) => console.warn('[page]', ...m));
  const dom = new JSDOM(html, { url, runScripts: 'outside-only', virtualConsole });
  const { window } = dom;
  window.CMS_BUILD = true;
  window.CMS_CONFIG = {};
  window.eval(SCRIPTS.defaults);
  window.eval(SCRIPTS.i18n);
  window.eval(SCRIPTS.cms);
  return { dom, window, doc: window.document, problems };
};

// one CMS instance just to read the content
const probe = pageWindow('<!doctype html><html><head></head><body></body></html>', `${SITE}/`);
const DOCS = probe.window.CMS.toDocs(ROWS.site_content);
const CONTENT = probe.window.CMS.normalize(DOCS);
const OPENING_DAYS = probe.window.CMS.OPENING_DAYS;
if (probe.problems.length) throw new Error(`content could not be read:\n${probe.problems.join('\n')}`);
const CMSP = probe.window.CMS;
const fmt = (isoDay, l) => CMSP.page.fmtDate(isoDay, l);

/* ---------------- Blog posts ---------------- */
// Until the blog table exists, the blog shows the first post from supabase/first-post.json.
const FIRST_POST = JSON.parse(await read('supabase/first-post.json'));
if (ROWS.blog_posts == null) log('blog: the first post from supabase/first-post.json (no blog table to read yet)');
const POSTS = (ROWS.blog_posts == null ? [FIRST_POST] : ROWS.blog_posts)
  .map((r) => CMSP.normalizePost(r))
  .filter((p) => p.status === 'published' && p.slug && p.title.en && p.body.en && p.publishedAt && Date.parse(p.publishedAt) <= NOW)
  .filter((p, i, all) => all.findIndex((q) => q.slug === p.slug) === i)
  .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
const KM_POSTS = POSTS.filter((p) => CMSP.hasKhmer(p));
const BLOG_LANGS = [POSTS.length && 'en', KM_POSTS.length && 'km'].filter(Boolean);
const homeDir = (l) => (l === 'km' ? 'km/' : '');
const blogDir = (l) => (l === 'km' ? 'km/blog/' : 'blog/');
const postDir = (p, l) => `${blogDir(l)}${p.slug}/`;
const postLangs = (p) => (CMSP.hasKhmer(p) ? ['en', 'km'] : ['en']);
const modifiedAt = (p) => newest(p.updatedAt, p.publishedAt);
const ppDay = (iso) => new Date(Date.parse(iso) + 7 * 36e5).toISOString().slice(0, 10);   // the date in Phnom Penh
// the post text: Markdown → HTML → only article formatting (cms.js cleanArticle, the same as the editor's preview)
const article = (md) => CMSP.cleanArticle(marked.parse(md || '', { gfm: true, async: false }));

// words on the blog pages. The Khmer is a draft for a native speaker to check.
const BLOG_TEXT = {
  en: {
    home: 'Home', blog: 'Blog', crumbs: 'Breadcrumb', skip: 'Skip to content', by: 'By', published: 'Published', updated: 'Updated',
    faq: 'Frequently asked questions',
    indexTitle: 'Cabin crew careers blog',
    indexLead: 'Guides for Cambodians who want to become cabin crew: airline open days, requirements, interviews and assessment days, from the WingMaker trainers in Phnom Penh.',
    indexHeadTitle: 'Cabin crew careers blog | WingMaker Cambodia',
    titleSuffix: ' | WingMaker',
    ctaTitle: 'Get ready for your assessment day',
    ctaText: (d) => `${d ? `In ${d}, the` : 'The'} WingMaker program covers what airline assessment days test: group tasks, interviews, English and grooming.`,
    ctaIntake: (date) => `The next intake starts on ${date}.`,
    enroll: 'Enroll in a program', programs: 'See our programs', consult: 'Free consultation on Telegram',
  },
  km: {
    home: 'ទំព័រដើម', blog: 'ប្លុក', crumbs: 'Breadcrumb', skip: 'រំលងទៅខ្លឹមសារ', by: 'ដោយ', published: 'ចុះផ្សាយ', updated: 'កែប្រែ',
    faq: 'សំណួរដែលសួរញឹកញាប់',
    indexTitle: 'ប្លុកអាជីពបុគ្គលិកបម្រើការលើយន្តហោះ',
    indexLead: 'ការណែនាំសម្រាប់យុវជនកម្ពុជាដែលចង់ក្លាយជាបុគ្គលិកបម្រើការលើយន្តហោះ៖ ថ្ងៃជ្រើសរើសរបស់ក្រុមហ៊ុនអាកាសចរណ៍ លក្ខខណ្ឌ ការសម្ភាសន៍ និងថ្ងៃវាយតម្លៃ ពីគ្រូបណ្តុះបណ្តាល WingMaker នៅភ្នំពេញ។',
    indexHeadTitle: 'ប្លុកអាជីពបុគ្គលិកបម្រើការលើយន្តហោះ | WingMaker Cambodia',
    titleSuffix: ' | WingMaker',
    ctaTitle: 'ត្រៀមខ្លួនសម្រាប់ថ្ងៃវាយតម្លៃ',
    ctaText: (d) => `${d ? `ក្នុងរយៈពេល ${d} ` : ''}កម្មវិធីរបស់ WingMaker ហ្វឹកហាត់អ្វីដែលថ្ងៃវាយតម្លៃរបស់ក្រុមហ៊ុនអាកាសចរណ៍សាកល្បង៖ ការងារជាក្រុម ការសម្ភាសន៍ ភាសាអង់គ្លេស និងរូបរាង។`,
    ctaIntake: (date) => `វគ្គសិក្សាបន្ទាប់ចាប់ផ្តើមនៅថ្ងៃទី ${date}។`,
    enroll: 'ចុះឈ្មោះឥឡូវនេះ', programs: 'មើលកម្មវិធីសិក្សា', consult: 'ពិគ្រោះយោបល់ឥតគិតថ្លៃតាម Telegram',
  },
};

// '~/path' is a path from the site folder; localize() turns it into a link from the page's own folder
const relPath = (fromDir, to) => {
  const a = fromDir.split('/').filter(Boolean);
  const b = to.split('/');
  let i = 0;
  while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++;
  return '../'.repeat(a.length - i) + b.slice(i).join('/') || './';
};
const localize = (root, fromDir) => root.querySelectorAll('[href^="~/"], [src^="~/"]').forEach((el) => {
  ['href', 'src'].forEach((a) => { const v = el.getAttribute(a); if (v && v.startsWith('~/')) el.setAttribute(a, relPath(fromDir, v.slice(2))); });
});
// the links of a page at `url` as '~/' paths, so its menu and footer work on a page in another folder
const toSitePaths = (root, url) => root.querySelectorAll('[href], [src]').forEach((el) => {
  ['href', 'src'].forEach((a) => {
    const v = el.getAttribute(a);
    if (!v || v.startsWith('~/') || /^[a-z][a-z0-9+.-]*:/i.test(v)) return;
    const u = new URL(v, url).href;
    if (u.startsWith(`${SITE}/`)) el.setAttribute(a, `~/${u.slice(SITE.length + 1)}`);
  });
});
const siteSrc = (u) => (/^(https?:|data:)/i.test(u) ? u : `~/${u}`);

// one post in a list; a post without Khmer shows in English on a Khmer page
const postCard = (p, l, h = 'h2') => {
  const pl = postLangs(p).includes(l) ? l : 'en';
  const day = ppDay(p.publishedAt);
  return `<li class="post-card"${pl !== l ? ` lang="${pl}"` : ''}>`
    + (p.cover ? `<img src="${esc(siteSrc(p.cover))}" alt="" width="1200" height="630" loading="lazy" decoding="async">` : '')
    + `<div class="post-card__body"><span class="post-card__cat">${esc(inLang(CMSP.BLOG_CATEGORIES[p.category], pl))}</span>`
    + `<${h}><a href="~/${postDir(p, pl)}">${esc(p.title[pl])}</a></${h}>`
    + `<p>${esc(p.summary[pl] || p.summary.en)}</p><time datetime="${day}">${esc(fmt(day, pl))}</time></div></li>`;
};

/* ---------------- Structured data (JSON-LD) ---------------- */
const ORG_ID = `${SITE}/#org`;
const address = (b) => ({
  '@type': 'PostalAddress',
  streetAddress: b.street || undefined,
  addressLocality: [b.district, b.city].filter(Boolean).join(', ') || undefined,
  postalCode: b.postalCode || undefined,
  addressCountry: 'KH',
});
const organization = (content) => {
  const c = content.contact;
  const s = content.seo;
  const b = s.business;
  const org = {
    '@type': ['EducationalOrganization', 'LocalBusiness'],
    '@id': ORG_ID,
    name: 'WingMaker Cambodia',
    url: `${SITE}/`,
    logo: `${SITE}/assets/logo-nav.png`,
    image: abs(shareImage(s)),
    slogan: 'From Cambodia, to the World.',
    description: s.description.en,
    telephone: c.phone,
    email: c.email,
    address: address(b),
    hasMap: c.mapUrl || undefined,
    // the Facebook setting is a search link until the page address is known; only real profiles go here
    sameAs: [c.facebook && !/\/search\//.test(c.facebook) ? c.facebook : null, c.instagram, c.tiktok, c.telegram, c.messenger].filter(Boolean),
  };
  if (b.lat && b.lng) org.geo = { '@type': 'GeoCoordinates', latitude: Number(b.lat), longitude: Number(b.lng) };
  if (b.hours.length) {
    org.openingHoursSpecification = b.hours.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: OPENING_DAYS[h.days], opens: h.opens, closes: h.closes }));
  }
  if (content.team.length) org.employee = content.team.map((m) => ({ '@id': `${SITE}/#person-${slug(m.name)}` }));
  return org;
};

const homeGraph = (content, l, url, title, description, ui) => {
  const status = { offline: 'open', online: 'open', ...content.settings.programs };
  const intake = content.settings.intake;
  const intakeAhead = !!intake.date && Date.parse(`${intake.date}T13:30:00+07:00`) > NOW;
  const open = ['offline', 'online'].filter((k) => status[k] === 'open');
  const place = { '@type': 'Place', name: 'WingMaker Cambodia', address: address(content.seo.business) };
  const graph = [
    organization(content),
    { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'WingMaker Cambodia', inLanguage: ['en', 'km'], publisher: { '@id': ORG_ID } },
    {
      '@type': 'WebPage', '@id': `${url}#webpage`, url, name: title, description, inLanguage: l,
      isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': ORG_ID },
      primaryImageOfPage: { '@type': 'ImageObject', url: abs(shareImage(content.seo)) },
    },
  ];
  ['offline', 'online'].filter((k) => status[k] !== 'hidden').forEach((k) => {
    const p = content.programs[k];
    const weeks = /(\d+)\s*weeks?/i.exec(p.duration.en);
    graph.push({
      '@type': 'Course',
      '@id': `${SITE}/#course-${k}`,
      name: inLang(p.title, l),
      description: inLang(p.desc, l),
      url: `${url}#program`,
      provider: { '@id': ORG_ID },
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: k === 'offline' ? 'Onsite' : 'Online',
        location: k === 'offline' ? place : undefined,
        duration: weeks ? `P${weeks[1]}W` : undefined,
        startDate: status[k] === 'open' && intakeAhead ? intake.date : undefined,
      },
    });
  });
  // the next intake, while it is still ahead and a program is open
  if (intakeAhead && open.length) {
    const first = content.programs[open[0]];
    const online = { '@type': 'VirtualLocation', url: `${url}#program` };
    const mode = open.length === 2 ? 'Mixed' : open[0] === 'offline' ? 'Offline' : 'Online';
    graph.push({
      '@type': 'EducationEvent',
      '@id': `${SITE}/#next-intake`,
      name: `${(l === 'km' && probe.window.I18N.km['intake.next']) || 'Next intake'}: ${inLang(first.title, l)}`,
      description: ui.note ? ui.note(probe.window.CMS.page.fmtDate(intake.date, l)) : undefined,
      startDate: intake.date,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: `https://schema.org/${mode}EventAttendanceMode`,
      location: mode === 'Mixed' ? [place, online] : mode === 'Offline' ? place : online,
      organizer: { '@id': ORG_ID },
      image: abs(shareImage(content.seo)),
      url: `${url}#program`,
    });
  }
  content.team.forEach((m) => {
    graph.push({
      '@type': 'Person',
      '@id': `${SITE}/#person-${slug(m.name)}`,
      name: m.name,
      jobTitle: inLang(m.role, l) || inLang(m.tab, l) || undefined,
      description: inLang(m.bio, l) || undefined,
      knowsAbout: inLang(m.spec, l) || undefined,
      image: m.photo && !/^data:/i.test(m.photo) ? abs(m.photo) : undefined,
      worksFor: { '@id': ORG_ID },
    });
  });
  return { '@context': 'https://schema.org', '@graph': graph };
};

/* ---------------- Head of a page ---------------- */
const LOCALE = { en: 'en_US', km: 'km_KH' };
const head = (doc, { l, url, title, description, alternates, image, imageAlt, type = 'website' }) => {
  doc.title = title;
  meta(doc, 'name', 'description', description);
  let canonical = doc.head.querySelector('link[rel="canonical"]');
  if (!canonical) { canonical = doc.createElement('link'); canonical.rel = 'canonical'; doc.head.querySelector('title').after(canonical); }
  canonical.href = url;
  doc.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
  [...(alternates || [])].reverse().forEach(([lang, href]) => {
    const link = doc.createElement('link');
    link.rel = 'alternate';
    link.hreflang = lang;
    link.href = href;
    canonical.after(link);
  });
  meta(doc, 'property', 'og:type', type);
  meta(doc, 'property', 'og:site_name', 'WingMaker Cambodia');
  meta(doc, 'property', 'og:url', url);
  meta(doc, 'property', 'og:locale', LOCALE[l]);
  meta(doc, 'property', 'og:locale:alternate', alternates && alternates.length > 1 ? LOCALE[l === 'en' ? 'km' : 'en'] : null);
  meta(doc, 'property', 'og:title', title);
  meta(doc, 'property', 'og:description', description);
  meta(doc, 'property', 'og:image', abs(image));
  const known = image === DEFAULT_SHARE || /^assets\/blog\//.test(image);   // pictures made at 1200 × 630
  meta(doc, 'property', 'og:image:width', known ? '1200' : null);
  meta(doc, 'property', 'og:image:height', known ? '630' : null);
  meta(doc, 'property', 'og:image:alt', imageAlt || null);
  meta(doc, 'name', 'twitter:card', 'summary_large_image');
  // copies of the site published anywhere but the real repository stay out of search results
  meta(doc, 'name', 'robots', PRODUCTION ? null : 'noindex');
};

/* ---------------- Home pages ---------------- */
const TEMPLATE = await read('index.html');
const HOME = { en: { rel: '', root: '' }, km: { rel: 'km/', root: '../' } };
const HOME_ALTERNATES = [['en', pageUrl('')], ['km', pageUrl('km/')], ['x-default', pageUrl('')]];

const redirectScript = (l) => (l === 'en'
  // a visitor who chose Khmer before (or follows a ?lang=km link) goes straight to the Khmer page
  ? "(function(){try{var q=new URLSearchParams(location.search).get('lang'),s=localStorage.getItem('wm-lang');if(q==='km'||(!q&&s==='km'))location.replace('km/'+location.hash)}catch(e){}})();"
  : "(function(){try{if(new URLSearchParams(location.search).get('lang')==='en')location.replace('../'+location.hash)}catch(e){}})();");

const buildHome = (l) => {
  const { rel, root } = HOME[l];
  const url = pageUrl(rel);
  const { dom, window, doc, problems } = pageWindow(TEMPLATE, url);
  if (root) rebase(doc, root);
  doc.documentElement.setAttribute('data-built', '');
  if (root) doc.documentElement.setAttribute('data-root', root);

  const CMS = window.CMS;
  CMS.apply(CONTENT);
  CMS.page.renderLanguage(CONTENT, l, NOW);

  const seo = CONTENT.seo;
  const title = inLang(seo.title, l);
  const description = inLang(seo.description, l);
  head(doc, { l, url, title, description, alternates: HOME_ALTERNATES, image: shareImage(seo), imageAlt: seo.shareAlt });

  const ld = doc.head.querySelector('script[type="application/ld+json"]') || doc.head.appendChild(doc.createElement('script'));
  ld.type = 'application/ld+json';
  ld.textContent = `\n${jsonForScript(homeGraph(CONTENT, l, url, title, description, CMS.page.ui(l)))}\n  `;

  const redirect = doc.createElement('script');
  redirect.textContent = redirectScript(l);
  doc.head.querySelector('meta[name="viewport"]').after(redirect);

  // the language buttons become links to the other page (main.js remembers the choice)
  const box = doc.querySelector('.lang');
  if (box) {
    box.innerHTML = `<a href="${l === 'en' ? './' : '../'}" lang="en" hreflang="en" data-lang="en" aria-label="English"${l === 'en' ? ' aria-current="true"' : ''}>EN</a>`
      + `<a href="${l === 'km' ? './' : 'km/'}" lang="km" hreflang="km" data-lang="km"${l === 'km' ? ' aria-current="true"' : ''}>ខ្មែរ</a>`;
  }

  // blog: the menu and footer links, and the newest posts (all removed while there are no posts)
  const blogFor = BLOG_LANGS.includes(l) ? l : 'en';
  doc.querySelectorAll('[data-blog-link], [data-blog-footer]').forEach((el) => {
    if (!POSTS.length) { el.remove(); return; }
    el.hidden = false;
    (el.matches('a') ? el : el.querySelector('a')).setAttribute('href', `~/${blogDir(blogFor)}`);
  });
  const latest = doc.querySelector('[data-latest]');
  if (latest) {
    const newestPosts = (l === 'km' && KM_POSTS.length ? KM_POSTS : POSTS).slice(0, 3);
    if (!newestPosts.length) latest.remove();
    else {
      latest.hidden = false;
      latest.querySelector('[data-latest-list]').innerHTML = newestPosts.map((p) => postCard(p, l, 'h3')).join('');
      latest.querySelector('[data-latest-all]').setAttribute('href', `~/${blogDir(blogFor)}`);
    }
  }
  localize(doc, rel);

  // the content this page was built from, for cms.js when the CMS is slow to answer
  if (Object.keys(DOCS).length) {
    const data = doc.createElement('script');
    data.type = 'application/json';
    data.id = 'site-docs';
    data.textContent = JSON.stringify(DOCS).replace(/</g, '\\u003c');
    const first = [...doc.querySelectorAll('body script[src]')].find((s) => /content-defaults\.js$/.test(s.getAttribute('src')));
    if (first) first.before(data); else doc.body.append(data);
  }

  if (problems.length) throw new Error(`${l} home page:\n${problems.join('\n')}`);
  // the menu and footer, for the blog pages in this language
  const shell = (sel) => { const el = doc.querySelector(sel).cloneNode(true); toSitePaths(el, url); return el.outerHTML; };
  return { html: dom.serialize(), nav: shell('header.nav'), footer: shell('footer.footer') };
};

/* ---------------- Blog pages ---------------- */
const FONTS = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=Plus+Jakarta+Sans:wght@600;700;800&family=Kantumruy+Pro:wght@400;600;700&family=Manrope:wght@400;500;600;700&display=swap';
const breadcrumb = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});

// a blog page: the home page's menu and footer (in this language) around `main`
const blogPage = ({ l, dir, title, description, image, imageAlt, alternates, type, main, graph, shells, langHref, times }) => {
  const t = BLOG_TEXT[l];
  const dom = new JSDOM(`<!doctype html>
<html lang="${l}" data-built>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title></title>
  <meta name="theme-color" content="#05C3DD">
  <link rel="icon" type="image/png" href="~/assets/favicon.png">
  <link rel="apple-touch-icon" href="~/assets/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${FONTS}" rel="stylesheet">
  <link rel="stylesheet" href="~/styles.css">
  <link rel="stylesheet" href="~/blog.css">
  <script type="application/ld+json"></script>
</head>
<body class="blog-page">
  <a class="skip" href="#main">${esc(t.skip)}</a>
  ${shells.nav}
  <main id="main">${main}</main>
  ${shells.footer}
  <script src="~/blog.js" defer></script>
</body>
</html>`);
  const doc = dom.window.document;
  const url = pageUrl(dir);
  head(doc, { l, url, title, description, alternates, image, imageAlt, type });
  if (times) {
    meta(doc, 'property', 'article:published_time', times.published);
    meta(doc, 'property', 'article:modified_time', times.modified);
  }
  doc.querySelector('script[type="application/ld+json"]').textContent = `\n${jsonForScript(graph)}\n  `;

  // menu: Blog is the current section; the language links go to this page in the other language
  const nav = doc.querySelector('header.nav');
  nav.querySelectorAll('.nav__link').forEach((a) => { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
  const blogLink = nav.querySelector('[data-blog-link]');
  if (blogLink) { blogLink.classList.add('is-active'); blogLink.setAttribute('aria-current', 'true'); }
  nav.querySelectorAll('.lang a[data-lang]').forEach((a) => {
    a.setAttribute('href', `~/${langHref[a.dataset.lang]}`);
    if (a.dataset.lang === l) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  // the home page's scroll animations need main.js, which blog pages do not load
  doc.querySelectorAll('[data-reveal]').forEach((el) => el.removeAttribute('data-reveal'));
  const links = doc.querySelector('footer [data-blog-footer]');
  if (links) links.insertAdjacentHTML('afterbegin', `<a href="~/${homeDir(l)}">${esc(t.home)}</a>`);
  // links and pictures in the post text are written from the site folder (assets/…, blog/…)
  doc.querySelectorAll('.prose [href], .prose [src]').forEach((el) => {
    ['href', 'src'].forEach((a) => { const v = el.getAttribute(a); if (v && isRelative(v) && !v.startsWith('~/')) el.setAttribute(a, `~/${v}`); });
  });
  localize(doc, dir);
  return dom.serialize();
};

const postCta = (l) => {
  const t = BLOG_TEXT[l];
  const status = CMSP.page.programStatus(CONTENT);
  const forms = CONTENT.settings.enrollForms || {};
  const open = ['offline', 'online'].filter((k) => status[k] === 'open');
  const form = open.map((k) => forms[k]).find(Boolean);
  const intake = CONTENT.settings.intake;
  const ahead = open.length && intake.date && Date.parse(`${intake.date}T13:30:00+07:00`) > NOW;
  const duration = status.offline !== 'hidden' ? inLang(CONTENT.programs.offline.duration, l) : '';
  const tg = CONTENT.contact.telegram;
  return `<aside class="post__cta"><h2>${esc(t.ctaTitle)}</h2>`
    + `<p>${esc(t.ctaText(duration))}${ahead ? ` ${esc(t.ctaIntake(fmt(intake.date, l)))}` : ''}</p>`
    + '<div class="post__cta-actions">'
    + (form ? `<a class="btn btn--primary" href="${esc(form)}" target="_blank" rel="noopener">${esc(t.enroll)}</a>`
      : `<a class="btn btn--primary" href="~/${homeDir(l)}#program">${esc(t.programs)}</a>`)
    + (tg ? `<a class="btn btn--light" href="${esc(tg)}" target="_blank" rel="noopener">${esc(t.consult)}</a>` : '')
    + '</div></aside>';
};

const buildPost = (p, l, shells) => {
  const t = BLOG_TEXT[l];
  const dir = postDir(p, l);
  const url = pageUrl(dir);
  const title = p.title[l];
  const summary = p.summary[l] || p.summary.en;
  const category = inLang(CMSP.BLOG_CATEGORIES[p.category], l);
  const member = p.author && CONTENT.team.find((m) => m.name === p.author);
  const role = member ? inLang(member.role, l) || inLang(member.tab, l) : '';
  const published = ppDay(p.publishedAt);
  const changed = ppDay(modifiedAt(p));
  const coverAlt = p.coverAlt[l] || p.coverAlt.en;
  const faq = p.faq.filter((x) => inLang(x.q, l) && inLang(x.a, l));
  const alts = postLangs(p).length > 1 ? [['en', pageUrl(postDir(p, 'en'))], ['km', pageUrl(postDir(p, 'km'))], ['x-default', pageUrl(postDir(p, 'en'))]] : [];

  const main = `<article class="post">
    <header class="post__head narrow">
      <nav class="crumbs" aria-label="${esc(t.crumbs)}"><a href="~/${homeDir(l)}">${esc(t.home)}</a><span aria-hidden="true">/</span><a href="~/${blogDir(l)}">${esc(t.blog)}</a><span aria-hidden="true">/</span><span>${esc(category)}</span></nav>
      <h1 class="post__title">${esc(title)}</h1>
      <p class="post__lead">${esc(summary)}</p>
      <p class="post__meta"><span>${esc(t.by)} <b>${esc(member ? member.name : 'WingMaker Cambodia')}</b>${role ? `, ${esc(role)}` : ''}</span><span>${esc(t.published)} <time datetime="${published}">${esc(fmt(published, l))}</time></span>${changed > published ? `<span>${esc(t.updated)} <time datetime="${changed}">${esc(fmt(changed, l))}</time></span>` : ''}</p>
    </header>
    ${p.cover ? `<figure class="post__cover"><img src="${esc(siteSrc(p.cover))}" alt="${esc(coverAlt)}" width="1200" height="630" fetchpriority="high"></figure>` : ''}
    <div class="prose narrow">
      ${article(p.body[l])}
      ${faq.length ? `<h2 id="faq">${esc(t.faq)}</h2><div class="faq">${faq.map((x) => `<details><summary>${esc(inLang(x.q, l))}</summary><p>${esc(inLang(x.a, l)).replace(/\n/g, '<br>')}</p></details>`).join('')}</div>` : ''}
    </div>
    <div class="post__foot narrow">${postCta(l)}</div>
  </article>`;

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        mainEntityOfPage: url,
        url,
        headline: title,
        description: summary,
        image: [abs(p.cover && !/^data:/i.test(p.cover) ? p.cover : shareImage(CONTENT.seo))],
        datePublished: p.publishedAt,
        dateModified: modifiedAt(p),
        inLanguage: l,
        articleSection: category,
        author: member
          ? { '@type': 'Person', '@id': `${SITE}/#person-${slug(member.name)}`, name: member.name, jobTitle: role || undefined, url: `${SITE}/#team` }
          : { '@type': 'Organization', name: 'WingMaker Cambodia', url: `${SITE}/` },
        publisher: { '@id': ORG_ID },
        // the blog is described in full on /blog/; name it here too so each post's data stands on its own
        isPartOf: { '@type': 'Blog', '@id': `${pageUrl(blogDir(l))}#blog`, name: t.indexTitle, url: pageUrl(blogDir(l)) },
      },
      organization(CONTENT),
      breadcrumb([[t.home, pageUrl(homeDir(l))], [t.blog, pageUrl(blogDir(l))], [title]]),
      ...(faq.length ? [{
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faq.map((x) => ({ '@type': 'Question', name: inLang(x.q, l), acceptedAnswer: { '@type': 'Answer', text: inLang(x.a, l) } })),
      }] : []),
    ],
  };

  const langHref = {
    en: postDir(p, 'en'),
    km: postLangs(p).includes('km') ? postDir(p, 'km') : BLOG_LANGS.includes('km') ? blogDir('km') : homeDir('km'),
  };
  const html = blogPage({
    l, dir, title: `${title}${t.titleSuffix}`, description: summary, image: p.cover && !/^data:/i.test(p.cover) ? p.cover : shareImage(CONTENT.seo),
    imageAlt: p.cover ? coverAlt : CONTENT.seo.shareAlt, alternates: alts, type: 'article', main, graph, shells, langHref,
    times: { published: p.publishedAt, modified: modifiedAt(p) },
  });
  return { dir, html, sitemap: { loc: url, lastmod: modifiedAt(p), alternates: alts } };
};

const buildBlogIndex = (l, shells) => {
  const t = BLOG_TEXT[l];
  const dir = blogDir(l);
  const url = pageUrl(dir);
  const list = l === 'km' ? KM_POSTS : POSTS;
  const alts = BLOG_LANGS.length > 1 ? [['en', pageUrl(blogDir('en'))], ['km', pageUrl(blogDir('km'))], ['x-default', pageUrl(blogDir('en'))]] : [];
  const main = `<div class="wrap">
    <header class="blog-head">
      <nav class="crumbs" aria-label="${esc(t.crumbs)}"><a href="~/${homeDir(l)}">${esc(t.home)}</a><span aria-hidden="true">/</span><span>${esc(t.blog)}</span></nav>
      <h1>${esc(t.indexTitle)}</h1>
      <p>${esc(t.indexLead)}</p>
    </header>
    <ul class="posts">${list.map((p) => postCard(p, l)).join('')}</ul>
  </div>`;
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        '@id': `${url}#blog`,
        url,
        name: t.indexTitle,
        description: t.indexLead,
        inLanguage: l,
        publisher: { '@id': ORG_ID },
        blogPost: list.map((p) => ({ '@type': 'BlogPosting', '@id': `${pageUrl(postDir(p, l))}#article`, headline: p.title[l], url: pageUrl(postDir(p, l)), datePublished: p.publishedAt })),
      },
      organization(CONTENT),
      breadcrumb([[t.home, pageUrl(homeDir(l))], [t.blog]]),
    ],
  };
  const html = blogPage({
    l, dir, title: t.indexHeadTitle, description: t.indexLead, image: list[0].cover && !/^data:/i.test(list[0].cover) ? list[0].cover : shareImage(CONTENT.seo),
    imageAlt: list[0].cover ? (list[0].coverAlt[l] || list[0].coverAlt.en) : CONTENT.seo.shareAlt, alternates: alts, main, graph, shells,
    langHref: { en: blogDir('en'), km: BLOG_LANGS.includes('km') ? blogDir('km') : homeDir('km') },
  });
  return { dir, html, sitemap: { loc: url, lastmod: newest(...list.map(modifiedAt)), alternates: alts } };
};

const buildBlog = (homes) => [
  ...BLOG_LANGS.map((l) => buildBlogIndex(l, homes[l])),
  ...POSTS.flatMap((p) => postLangs(p).map((l) => buildPost(p, l, homes[l]))),
];

/* ---------------- robots.txt, sitemap.xml, 404.html ---------------- */
const robots = () => (PRODUCTION
  ? `# WingMaker Cambodia — ${SITE}
# Every crawler may read the website; the staff editor (/admin/) is private.

User-agent: *
Allow: /
Disallow: /admin/

# OAI-SearchBot is the crawler behind ChatGPT search.
User-agent: OAI-SearchBot
Allow: /
Disallow: /admin/

Sitemap: ${SITE}/sitemap.xml
`
  : `# Test copy of ${SITE}: the real website is published from ${CFG.productionRepo || 'another repository'}.
User-agent: *
Disallow: /
`);

const sitemap = (pages) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.map((p) => `  <url>
    <loc>${esc(p.loc)}</loc>
    <lastmod>${day(p.lastmod)}</lastmod>
${(p.alternates || []).map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${esc(href)}"/>`).join('\n')}
  </url>`.replace(/\n\n/g, '\n')).join('\n')}
</urlset>
`;

// GitHub Pages shows this for any address that does not exist, at any depth: links start from the site folder
const notFound = () => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page not found | WingMaker Cambodia</title>
  <meta name="robots" content="noindex">
  <link rel="icon" type="image/png" href="${BASE}assets/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Kantumruy+Pro:wght@400;600&family=Manrope:wght@400;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${BASE}styles.css">
  <link rel="stylesheet" href="${BASE}blog.css">
</head>
<body class="blog-page">
  <main class="notfound narrow">
    <a href="${BASE}"><img src="${BASE}assets/logo-nav.png" alt="WingMaker Cambodia" width="150" height="23"></a>
    <h1>Page not found</h1>
    <p>This page may have moved. Start again from the home page or the blog.</p>
    <p lang="km">រកមិនឃើញទំព័រនេះទេ។ សូមចាប់ផ្ដើមម្ដងទៀតពីទំព័រដើម។</p>
    <p class="notfound__actions">
      <a class="btn btn--primary" href="${BASE}">Home page</a>
      <a class="btn btn--ghost" href="${BASE}km/" lang="km">ទំព័រដើម</a>
      <a class="btn btn--ghost" href="${BASE}blog/">Blog</a>
    </p>
  </main>
</body>
</html>
`;

/* ---------------- Write it all ---------------- */
// files the website needs at run time; everything else in the repository (photos in the root, supabase/, scripts/, docs) stays out
const COPY = ['assets', 'admin', 'styles.css', 'blog.css', 'main.js', 'cms.js', 'blog.js', 'i18n.js', 'content-defaults.js', 'cms-config.js', 'CNAME'];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const item of COPY) {
  if (existsSync(path.join(ROOT, item))) await cp(path.join(ROOT, item), path.join(OUT, item), { recursive: true, filter: (src) => !src.endsWith('.DS_Store') });
}
const homes = { en: buildHome('en'), km: buildHome('km') };
await writeFile(path.join(OUT, 'index.html'), homes.en.html);
await mkdir(path.join(OUT, 'km'), { recursive: true });
await writeFile(path.join(OUT, 'km', 'index.html'), homes.km.html);
const blog = buildBlog(homes);
for (const page of blog) {
  await mkdir(path.join(OUT, page.dir), { recursive: true });
  await writeFile(path.join(OUT, page.dir, 'index.html'), page.html);
}
const blogPages = blog.map((page) => page.sitemap);
await writeFile(path.join(OUT, '404.html'), notFound());
await writeFile(path.join(OUT, 'robots.txt'), robots());
await writeFile(path.join(OUT, 'sitemap.xml'), sitemap([
  { loc: pageUrl(''), lastmod: HOME_MODIFIED, alternates: HOME_ALTERNATES },
  { loc: pageUrl('km/'), lastmod: HOME_MODIFIED, alternates: HOME_ALTERNATES },
  ...blogPages,
]));
if (ROWS.expect) await writeFile(path.join(OUT, '.expect.json'), JSON.stringify(ROWS.expect));

log(`${PRODUCTION ? 'PRODUCTION' : 'test copy (noindex)'} build of ${SITE}, served from ${BASE}: ${path.relative(process.cwd(), OUT) || '.'}`);
log(`pages: /, /km/, ${blogPages.map((p) => p.loc.replace(SITE, '')).join(', ') || 'no blog pages'}`);
