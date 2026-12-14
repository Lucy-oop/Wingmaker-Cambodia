/* WingMaker Cambodia — CMS content layer
   ---------------------------------------------------------
   Takes what staff saved in the CMS (/admin, stored in Supabase), lays it over
   content-defaults.js, and renders the content-driven parts of the page before
   main.js starts. If the CMS cannot be reached the page shows the last content
   it saw, or the defaults.

   The admin page loads this file too (with window.CMS_ADMIN set) to reuse the
   clean-up rules below; in that case nothing is rendered. */
(() => {
  const D = window.SITE_DEFAULTS || {};
  const KEYS = ['settings', 'programs', 'schedule', 'team', 'airlines', 'gallery', 'partners', 'contact', 'seo', 'text'];
  const CACHE_KEY = 'wm-cms';      // last content fetched from the CMS
  const DEMO_KEY = 'wm-cms-demo';  // content saved by /admin in demo mode (no Supabase connected)
  const cfg = window.CMS_CONFIG || {};
  const live = !!(cfg.url && cfg.key);

  /* ---------------- Clean-up rules ----------------
     Everything that comes from the CMS passes through here, so a typo or a
     half-filled form can never break the page. */
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const str = (v, d = '') => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : d);
  const req = (v, d) => str(v) || d;
  const oneOf = (v, allowed, d) => (allowed.includes(v) ? v : d);
  const bi = (v, d) => (isObj(v) ? { en: str(v.en), km: str(v.km) } : { en: d ? d.en : '', km: d ? d.km : '' });
  const biItem = (v) => { const b = bi(v); return b.en || b.km ? b : null; };
  const url = (v, d = '') => { const s = str(v); return /^https?:\/\/\S+$/i.test(s) ? s : d; };
  const src = (v, d = '') => { const s = str(v); return /^(https?:\/\/|assets\/|data:image\/)\S+$/i.test(s) ? s : d; };
  const isoDate = (v) => { const s = str(v); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : ''; };
  const list = (v, d, fn) => (Array.isArray(v) ? v : d || []).map(fn).filter(Boolean);

  // page text may keep simple formatting tags only; everything else becomes plain text
  const TAGS = new Set(['B', 'STRONG', 'EM', 'I', 'U', 'BR', 'SPAN', 'SMALL']);
  const clean = (html) => {
    const t = document.createElement('template');
    t.innerHTML = String(html);
    const walk = (node) => {
      [...node.childNodes].forEach((c) => {
        if (c.nodeType === 1) {
          if (!TAGS.has(c.tagName)) { c.replaceWith(document.createTextNode(c.textContent)); return; }
          [...c.attributes].forEach((a) => c.removeAttribute(a.name));
          walk(c);
        } else if (c.nodeType !== 3) c.remove();
      });
    };
    walk(t.content);
    return t.innerHTML;
  };

  const PROGRAM_KEYS = ['offline', 'online'];
  const PROGRAM_TEXT = ['num', 'label', 'title', 'tag', 'desc', 'format', 'duration', 'type', 'materials', 'cta'];
  const REQ_ICONS = ['age', 'height', 'edu', 'lang', 'team', 'tattoo', 'visa'];
  // opening-hours choices → the days they cover (schema.org day names)
  const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const OPENING_DAYS = {
    'Mo-Su': WEEK, 'Mo-Fr': WEEK.slice(0, 5), 'Mo-Sa': WEEK.slice(0, 6), 'Sa-Su': WEEK.slice(5),
    Mo: ['Monday'], Tu: ['Tuesday'], We: ['Wednesday'], Th: ['Thursday'], Fr: ['Friday'], Sa: ['Saturday'], Su: ['Sunday'],
  };
  const hhmm = (v) => { const s = str(v); return /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : ''; };
  const coord = (v, max) => { const s = str(v); const n = Number(s); return s && Number.isFinite(n) && Math.abs(n) <= max ? String(n) : ''; };
  const keep = (o, k, d) => (k in o ? str(o[k]) : d);   // a field staff cleared stays empty

  const RULES = {
    settings(v) {
      const d = D.settings;
      v = isObj(v) ? v : {};
      const p = isObj(v.programs) ? v.programs : {};
      const it = isObj(v.intake) ? v.intake : {};
      const f = isObj(v.enrollForms) ? v.enrollForms : {};
      const status = ['open', 'coming-soon', 'hidden'];
      return {
        programs: { offline: oneOf(p.offline, status, d.programs.offline), online: oneOf(p.online, status, d.programs.online) },
        intake: {
          date: isoDate(it.date) || d.intake.date,
          days: bi(it.days, d.intake.days),
          time: bi(it.time, d.intake.time),
          duration: bi(it.duration, d.intake.duration),
        },
        enrollForms: {
          offline: 'offline' in f ? url(f.offline) : d.enrollForms.offline,
          online: 'online' in f ? url(f.online) : d.enrollForms.online,
        },
      };
    },
    programs(v) {
      const out = {};
      PROGRAM_KEYS.forEach((k) => {
        const d = D.programs[k];
        const p = isObj(v) && isObj(v[k]) ? v[k] : {};
        const o = {};
        PROGRAM_TEXT.forEach((f) => { o[f] = bi(p[f], d[f]); if (!o[f].en) o[f].en = d[f].en; });
        o.learn = list(p.learn, d.learn, biItem);
        o.benefits = list(p.benefits, d.benefits, biItem);
        out[k] = o;
      });
      return out;
    },
    schedule: (v) => list(v, D.schedule, (r) => {
      if (!isObj(r)) return null;
      const row = { day: bi(r.day), time: bi(r.time), tag: bi(r.tag) };
      return row.day.en || row.time.en ? row : null;
    }),
    team: (v) => list(v, D.team, (m) => {
      if (!isObj(m) || !str(m.name)) return null;
      return {
        name: str(m.name), tabName: str(m.tabName), short: str(m.short),
        photo: src(m.photo), photoFit: oneOf(m.photoFit, ['pad', 'full'], ''), avatarFocus: oneOf(m.avatarFocus, ['middle', 'low'], ''),
        tab: bi(m.tab), role: bi(m.role), chips: list(m.chips, [], biItem), bio: bi(m.bio), creds: list(m.creds, [], biItem), spec: bi(m.spec),
        badgeNum: /^\d{1,3}$/.test(str(m.badgeNum)) ? str(m.badgeNum) : '', badgeLabel: bi(m.badgeLabel),
      };
    }),
    airlines: (v) => list(v, D.airlines, (a) => {
      if (!isObj(a) || !str(a.name)) return null;
      const name = str(a.name);
      return {
        name,
        code: (str(a.code).replace(/[^A-Za-z0-9]/g, '') || name.replace(/[^A-Za-z]/g, '')).slice(0, 3).toUpperCase(),
        region: oneOf(a.region, ['me', 'asia'], 'asia'),
        status: oneOf(a.status, ['open', 'upcoming', 'watch'], 'watch'),
        base: str(a.base), note: str(a.note), role: clean(str(a.role)),
        url: url(a.url), urlLabel: str(a.urlLabel), checked: str(a.checked),
        dates: list(a.dates, [], (x) => (isObj(x) && isoDate(x.date) ? { date: isoDate(x.date), city: str(x.city), country: str(x.country), note: str(x.note) } : null)),
        reqs: list(a.reqs, [], (r) => {
          if (Array.isArray(r)) r = { icon: r[0], title: r[1], detail: r[2] };
          return isObj(r) && str(r.title) ? { icon: oneOf(r.icon, REQ_ICONS, 'team'), title: str(r.title), detail: str(r.detail) } : null;
        }),
      };
    }),
    gallery: (v) => list(v, D.gallery, (g) => (isObj(g) && src(g.src) ? { src: src(g.src), alt: str(g.alt), caption: bi(g.caption) } : null)),
    partners: (v) => list(v, D.partners, (p) => (isObj(p) && str(p.name) ? { name: str(p.name), logo: src(p.logo), role: bi(p.role) } : null)),
    contact(v) {
      const d = D.contact;
      v = isObj(v) ? v : {};
      const out = { phone: req(v.phone, d.phone), address: req(v.address, d.address) };
      out.email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(v.email)) ? str(v.email) : d.email;
      ['mapUrl', 'telegram', 'messenger', 'facebook', 'instagram', 'tiktok'].forEach((k) => { out[k] = url(v[k], d[k]); });
      return out;
    },
    seo(v) {
      const d = D.seo;
      v = isObj(v) ? v : {};
      const b = isObj(v.business) ? v.business : {};
      const title = bi(v.title, d.title);
      const description = bi(v.description, d.description);
      if (!title.en) title.en = d.title.en;
      if (!description.en) description.en = d.description.en;
      return {
        title, description,
        shareImage: src(v.shareImage) || d.shareImage,
        shareAlt: keep(v, 'shareAlt', d.shareAlt),
        business: {
          street: keep(b, 'street', d.business.street),
          district: keep(b, 'district', d.business.district),
          city: keep(b, 'city', d.business.city),
          postalCode: keep(b, 'postalCode', d.business.postalCode),
          lat: 'lat' in b ? coord(b.lat, 90) : d.business.lat,
          lng: 'lng' in b ? coord(b.lng, 180) : d.business.lng,
          hours: list(b.hours, d.business.hours, (x) => (isObj(x) && OPENING_DAYS[x.days] && hhmm(x.opens) && hhmm(x.closes)
            ? { days: x.days, opens: hhmm(x.opens), closes: hhmm(x.closes) } : null)),
        },
      };
    },
    text(v) {
      const out = {};
      if (!isObj(v)) return out;
      Object.entries(v).forEach(([k, t]) => {
        if (!/^[\w.-]+$/.test(k) || k.startsWith('cms.') || !isObj(t)) return;
        const en = clean(str(t.en));
        const km = clean(str(t.km));
        if (en || km) out[k] = { en, km };
      });
      return out;
    },
  };

  /* ---- Blog posts (table blog_posts): the editor's Blog section and the publish step ---- */
  // the four groups of the blog plan; the Khmer names are drafts for a native speaker to check
  const BLOG_CATEGORIES = {
    news: { en: 'Recruitment news', km: 'ព័ត៌មានជ្រើសរើសបុគ្គលិក' },
    start: { en: 'Getting started', km: 'ការចាប់ផ្តើម' },
    assessment: { en: 'Assessment day', km: 'ថ្ងៃវាយតម្លៃ' },
    wingmaker: { en: 'WingMaker', km: 'WingMaker' },
  };
  const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  const slugify = (t) => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
  const isoTime = (v) => { const s = str(v); return s && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : ''; };
  // one row of blog_posts → a safe post object
  const normalizePost = (row) => {
    const r = isObj(row) ? row : {};
    const d = isObj(r.doc) ? r.doc : {};
    return {
      id: str(r.id),
      slug: SLUG.test(str(r.slug)) && str(r.slug).length <= 80 ? str(r.slug) : '',
      status: oneOf(r.status, ['draft', 'published'], 'draft'),
      publishedAt: isoTime(r.published_at),
      updatedAt: isoTime(r.updated_at),
      updatedBy: str(r.updated_by),
      title: bi(d.title), summary: bi(d.summary), body: bi(d.body),
      faq: list(d.faq, [], (x) => (isObj(x) && biItem(x.q) ? { q: bi(x.q), a: bi(x.a) } : null)),
      cover: src(d.cover), coverAlt: bi(d.coverAlt),
      author: str(d.author),
      category: oneOf(d.category, Object.keys(BLOG_CATEGORIES), 'news'),
    };
  };
  // the part of a post that is stored in blog_posts.doc
  const postDoc = (p) => ({ title: p.title, summary: p.summary, body: p.body, faq: p.faq, cover: p.cover, coverAlt: p.coverAlt, author: p.author, category: p.category });
  const hasKhmer = (p) => !!(p.title.km && p.body.km);

  // the HTML of a post body (Markdown turned into HTML by marked) keeps only article formatting.
  // Links lose anything but web, mail and phone addresses; pictures only come from the site or https.
  const ARTICLE_TAGS = new Set(['H2', 'H3', 'H4', 'P', 'UL', 'OL', 'LI', 'A', 'IMG', 'BLOCKQUOTE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'STRONG', 'EM', 'B', 'I', 'BR', 'HR', 'CODE', 'DEL']);
  const DROP_TAGS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'FRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TEMPLATE', 'FORM', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'SVG', 'MATH', 'VIDEO', 'AUDIO', 'CANVAS', 'LINK', 'META', 'BASE', 'TITLE', 'HEAD']);
  const linkHref = (v) => {
    const s = String(v || '').replace(/[\u0000-\u0020\u007f-\u009f]/g, '');   // browsers ignore these inside a scheme
    if (!s) return '';
    if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return /^(https?|mailto|tel):/i.test(s) ? s : '';
    return s;   // a link inside the site, or #a-heading
  };
  const cleanArticle = (html) => {
    const t = document.createElement('template');
    t.innerHTML = String(html || '');
    const unwrap = (el) => { walk(el); el.replaceWith(...el.childNodes); };
    const walk = (node) => {
      [...node.childNodes].forEach((c) => {
        if (c.nodeType === 3) return;
        // comments, SVG and MathML (other namespaces) and anything that runs or embeds go entirely
        if (c.nodeType !== 1 || c.namespaceURI !== 'http://www.w3.org/1999/xhtml' || DROP_TAGS.has(c.tagName)) { c.remove(); return; }
        const tag = c.tagName === 'H1' ? 'H2' : /^H[56]$/.test(c.tagName) ? 'H4' : c.tagName;
        if (!ARTICLE_TAGS.has(tag)) { unwrap(c); return; }
        const keep = {};
        if (tag === 'A') {
          keep.href = linkHref(c.getAttribute('href'));
          if (!keep.href) { unwrap(c); return; }
          if (/^(https?:)?\/\//i.test(keep.href)) { keep.target = '_blank'; keep.rel = 'noopener'; }
        }
        if (tag === 'IMG') {
          keep.src = src(c.getAttribute('src'));
          if (!keep.src) { c.remove(); return; }
          keep.alt = str(c.getAttribute('alt'));
          keep.loading = 'lazy';
          keep.decoding = 'async';
        }
        let el = c;
        if (tag !== c.tagName) { el = document.createElement(tag); el.append(...c.childNodes); c.replaceWith(el); }
        [...el.attributes].forEach((a) => el.removeAttribute(a.name));
        Object.entries(keep).forEach(([k, v]) => el.setAttribute(k, v));
        walk(el);
      });
    };
    walk(t.content);
    // wide tables scroll sideways on a phone instead of stretching the page
    t.content.querySelectorAll('table').forEach((table) => {
      const wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      table.replaceWith(wrap);
      wrap.append(table);
    });
    return t.innerHTML;
  };

  const normalizeDoc = (key, value) => RULES[key](value === undefined ? D[key] : value);
  // docs: { key: value } as stored in the CMS  →  the full, safe content for the page
  const normalize = (docs) => {
    const out = {};
    KEYS.forEach((k) => {
      try { out[k] = normalizeDoc(k, docs && k in docs ? docs[k] : undefined); }
      catch (e) { out[k] = RULES[k](D[k]); }
    });
    return out;
  };
  // rows from the site_content table → { key: value }, in a fixed key order
  const toDocs = (rows) => {
    const out = {};
    (Array.isArray(rows) ? rows : []).slice().sort((a, b) => (a.key < b.key ? -1 : 1))
      .forEach((r) => { if (r && KEYS.includes(r.key)) out[r.key] = r.value; });
    return out;
  };

  window.CMS = {
    KEYS, CACHE_KEY, DEMO_KEY, live, normalize, normalizeDoc, toDocs, clean, REQ_ICONS, OPENING_DAYS,
    BLOG_CATEGORIES, SLUG, slugify, normalizePost, postDoc, hasKhmer, cleanArticle,
  };
  if (window.CMS_ADMIN) return;

  /* ---------------- Rendering ---------------- */
  const I18N = window.I18N || (window.I18N = { km: {}, ui: {} });
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  // pages written by the publish step can sit in a sub-folder (km/index.html): <html data-root="../">
  const asset = (path) => (/^assets\//.test(path) ? (document.documentElement.dataset.root || '') + path : path);
  const lines = (t) => esc(t).replace(/\n/g, '<br>');
  const has = (v) => !!(v && (v.en || v.km));
  // attribute + English text for an element; the Khmer text is registered for the language switch
  const tr = (key, v) => {
    I18N.km[key] = lines(v.km || v.en);
    return ` data-i18n="${key}">${lines(v.en || v.km)}`;
  };

  const renderSchedule = (rows) => {
    const ul = $('[data-schedule]');
    if (!ul) return;
    ul.innerHTML = rows.map((r, i) => `<li><span class="schedule__day"${tr(`cms.sch.${i}.day`, r.day)}</span><span class="schedule__time"${tr(`cms.sch.${i}.time`, r.time)}</span>${has(r.tag) ? `<span class="schedule__tag"${tr(`cms.sch.${i}.tag`, r.tag)}</span>` : ''}</li>`).join('');
  };

  const SPEC_ICON = '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>';
  const FOCUS = { middle: '50% 40%', low: '50% 75%' };
  const renderTeam = (team) => {
    const crew = $('[data-crew]');
    const tabs = $('[data-team-tabs]');
    const spotlight = crew && $('.spotlight', crew);
    if (!crew || !tabs || !spotlight) return;
    crew.style.display = team.length ? '' : 'none';

    tabs.innerHTML = team.map((m, i) => {
      const full = m.tabName || m.name;
      const pos = FOCUS[m.avatarFocus] ? ` style="object-position:${FOCUS[m.avatarFocus]}"` : '';
      return `<button class="crew-tab" type="button" role="tab" id="tab-m${i}" aria-controls="spot-m${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
        <span class="crew-tab__avatar${m.photoFit === 'pad' ? ' crew-tab__avatar--pad' : ''}">${m.photo ? `<img src="${esc(asset(m.photo))}" alt="" width="112" height="112"${pos}>` : ''}</span>
        <span class="crew-tab__text"><span class="crew-tab__name"><span class="crew-tab__full">${esc(full)}</span><span class="crew-tab__first" aria-hidden="true">${esc(m.short || full)}</span></span>${has(m.tab) ? `<span class="crew-tab__role"${tr(`cms.team.${i}.tab`, m.tab)}</span>` : ''}</span>
      </button>`;
    }).join('');

    $$('.spot', spotlight).forEach((el) => el.remove());
    spotlight.insertAdjacentHTML('beforeend', team.map((m, i) => {
      const k = `cms.team.${i}`;
      let spec = '';
      if (has(m.spec)) {
        I18N.km[`${k}.spec`] = `<b>ជំនាញពិសេស</b>${lines(m.spec.km || m.spec.en)}`;
        spec = `<div class="spot__spec"><span class="spot__spec-ico" aria-hidden="true">${SPEC_ICON}</span><p data-i18n="${k}.spec"><b>Specialty</b>${lines(m.spec.en || m.spec.km)}</p></div>`;
      }
      return `<article class="spot" role="tabpanel" id="spot-m${i}" aria-labelledby="tab-m${i}" tabindex="0"${i ? ' hidden' : ''}>
        <div class="spot__photo${m.photoFit ? ` spot__photo--${m.photoFit}` : ''}">
          ${m.photo ? `<img src="${esc(asset(m.photo))}" alt="${esc(m.tabName || m.name)}" width="600" height="800" loading="lazy">` : ''}
          ${m.badgeNum ? `<p class="spot__badge"><b data-count="${m.badgeNum}">${m.badgeNum}</b>${has(m.badgeLabel) ? `<span${tr(`${k}.badge`, m.badgeLabel)}</span>` : ''}</p>` : ''}
        </div>
        <div class="spot__body">
          ${has(m.role) ? `<p class="spot__role"${tr(`${k}.role`, m.role)}</p>` : ''}
          <h3 class="spot__name">${esc(m.name)}</h3>
          ${m.chips.length ? `<ul class="spot__chips" aria-label="Highlights">${m.chips.map((c, n) => `<li${tr(`${k}.chip${n}`, c)}</li>`).join('')}</ul>` : ''}
          ${has(m.bio) ? `<p class="spot__bio"${tr(`${k}.bio`, m.bio)}</p>` : ''}
          ${m.creds.length ? `<ul class="creds spot__creds">${m.creds.map((c, n) => `<li${tr(`${k}.cred${n}`, c)}</li>`).join('')}</ul>` : ''}
          ${spec}
        </div>
      </article>`;
    }).join(''));

    const total = $('[data-crew-total]', crew);
    if (total) total.textContent = String(team.length).padStart(2, '0');
  };

  const renderGallery = (items) => {
    const box = $('[data-gallery]');
    if (!box) return;
    box.innerHTML = items.map((g, i) => `<figure><img src="${esc(asset(g.src))}" alt="${esc(g.alt)}" loading="lazy">${has(g.caption) ? `<figcaption${tr(`cms.act.${i}`, g.caption)}</figcaption>` : ''}</figure>`).join('');
    const section = box.closest('section');
    if (section) section.hidden = !items.length;
  };

  const renderPartners = (items) => {
    const ul = $('[data-partners]');
    if (!ul) return;
    ul.innerHTML = items.map((p, i) => `<li class="partner">
      ${p.logo
        ? `<span class="partner__logo partner__logo--img"><img src="${esc(asset(p.logo))}" alt="${esc(p.name)} logo" decoding="async"></span>`
        : `<span class="partner__logo"><span>${esc(p.name.slice(0, 2).toUpperCase())}</span></span>`}
      <div><b>${esc(p.name)}</b>${has(p.role) ? `<small${tr(`cms.part.${i}`, p.role)}</small>` : ''}</div>
    </li>`).join('');
  };

  const renderContact = (c) => {
    const href = {
      phone: `tel:${c.phone.replace(/[^\d+]/g, '')}`, email: `mailto:${c.email}`, map: c.mapUrl,
      telegram: c.telegram, messenger: c.messenger, facebook: c.facebook, instagram: c.instagram, tiktok: c.tiktok,
    };
    $$('[data-contact]').forEach((a) => { const u = href[a.dataset.contact]; if (u) a.setAttribute('href', u); });
    const text = { phone: c.phone, email: c.email, address: c.address };
    $$('[data-contact-text]').forEach((el) => { const t = text[el.dataset.contactText]; if (t) el.textContent = t; });
    if (I18N.ui && I18N.ui.en) I18N.ui.en.call = `Call ${c.phone}`;
    if (I18N.ui && I18N.ui.km) I18N.ui.km.call = `ហៅ ${c.phone}`;
    // pages written by the publish step carry their own structured data; only the hand-written block is patched
    const ld = $('script[type="application/ld+json"]');
    if (ld && !document.documentElement.hasAttribute('data-built')) {
      const data = JSON.parse(ld.textContent);
      data.telephone = c.phone;
      data.email = c.email;
      data.sameAs = [c.instagram, c.tiktok, c.telegram, c.messenger];
      ld.textContent = JSON.stringify(data);
    }
  };

  // page-text changes: English goes into the page, Khmer into the translation table
  const renderText = (text) => {
    Object.entries(text).forEach(([key, t]) => {
      if (t.en) {
        $$(`[data-i18n="${key}"]`).forEach((el) => {
          el.innerHTML = t.en;
          if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim());
        });
      }
      if (t.km) I18N.km[key] = t.km;
    });
    const h1 = $('.hero__title');
    if (h1) h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
  };

  const apply = (content) => {
    window.SITE_CONTENT = content;
    [
      () => renderSchedule(content.schedule),
      () => renderTeam(content.team),
      () => renderGallery(content.gallery),
      () => renderPartners(content.partners),
      () => renderContact(content.contact),
      () => renderText(content.text),
    ].forEach((fn) => { try { fn(); } catch (e) { console.error('[cms]', e); } });
  };

  /* ---------------- Parts that depend on the language ----------------
     The intake strip, the program panel, the airline jobs list and the seats line.
     main.js draws them in the visitor's language (and again on a language switch);
     the publish step (scripts/build.mjs) draws them into the English and Khmer pages. */
  const KM_DIGITS = '០១២៣៤៥៦៧៨៩';
  const kmNum = (v) => String(v).replace(/\d/g, (d) => KM_DIGITS[d]);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MONTHS_KM = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
  const fmtDate = (iso, l) => {
    const [y, m, d] = iso.split('-').map(Number);
    return l === 'km' ? `${kmNum(d)} ${MONTHS_KM[m - 1]} ${kmNum(y)}` : `${d} ${MONTHS_LONG[m - 1]} ${y}`;
  };
  const ui = (l) => (I18N.ui && (I18N.ui[l] || I18N.ui.en)) || {};
  const inLang = (v, l) => (v && (v[l] || v.en)) || '';

  // the Khmer text of every [data-i18n] element (the build uses this; main.js keeps its own copy
  // because it also has to switch back to English)
  const translate = (l) => {
    document.documentElement.lang = l;
    if (l === 'en') return;
    $$('[data-i18n]').forEach((el) => {
      const v = I18N[l] && I18N[l][el.dataset.i18n];
      if (v == null) return;
      el.innerHTML = v;
      if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim());
    });
    const h1 = $('.hero__title');
    if (h1) h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
  };

  // next intake: date, days, time, duration come from the site settings
  const renderIntake = (content, l) => {
    const intake = (content.settings || {}).intake || {};
    const set = (k, html) => $$(`[data-cfg="${k}"]`).forEach((el) => { el.innerHTML = html; });
    if (intake.date) {
      const d = fmtDate(intake.date, l);
      set('date', esc(d));
      if (ui(l).note) set('note', esc(ui(l).note(d)));
    }
    if (intake.days) set('days', esc(inLang(intake.days, l)));
    if (intake.time) set('time', esc(inLang(intake.time, l)));
    if (intake.duration) set('duration', esc(inLang(intake.duration, l)));
  };

  // programs: 'open' | 'coming-soon' | 'hidden'
  const programStatus = (content) => ({ offline: 'open', online: 'open', ...((content.settings || {}).programs || {}) });
  const programView = (p, l) => ({
    num: inLang(p.num, l), label: inLang(p.label, l), title: inLang(p.title, l), tag: inLang(p.tag, l), desc: inLang(p.desc, l),
    facts: { format: inLang(p.format, l), duration: inLang(p.duration, l), type: inLang(p.type, l), materials: inLang(p.materials, l) },
    learn: (p.learn || []).map((t) => inLang(t, l)).filter(Boolean),
    benefits: (p.benefits || []).map((t) => inLang(t, l)).filter(Boolean),
    cta: inLang(p.cta, l),
  });
  // an enroll link goes to the program's form while it is open and has one, otherwise to the consultation section
  const setEnrollTarget = (btn, key, content) => {
    btn.dataset.enroll = key;
    const forms = (content.settings || {}).enrollForms || {};
    const url = programStatus(content)[key] === 'open' && forms[key];
    btn.href = url || '#consult';
    if (url) { btn.target = '_blank'; btn.rel = 'noopener'; } else { btn.removeAttribute('target'); }
  };
  // every enroll button: the main "Enroll now" points at the first open program; buttons of open programs link to their form
  const renderEnrollLinks = (content) => {
    const status = programStatus(content);
    const forms = (content.settings || {}).enrollForms || {};
    const open = ['offline', 'online'].filter((k) => status[k] === 'open');
    $$('[data-enroll-main]').forEach((b) => { if (open.length) b.dataset.enroll = open[0]; else b.removeAttribute('data-enroll'); });
    $$('[data-enroll]').forEach((b) => {
      const url = forms[b.dataset.enroll];
      if (url && status[b.dataset.enroll] === 'open') { b.href = url; b.target = '_blank'; b.rel = 'noopener'; }
    });
  };
  // the panel text for one program; onFactChange(dd) lets main.js flash the fact tiles that changed.
  // Returns true when the program is "coming soon".
  const fillProgram = (key, l, content, onFactChange) => {
    const panel = $('[data-pgm] [role="tabpanel"]');
    if (!panel || !content.programs[key]) return false;
    const p = programView(content.programs[key], l);
    const F = (k) => $(`[data-f="${k}"]`, panel);
    F('num').textContent = p.num;
    F('title').textContent = p.title;
    F('tag').textContent = p.tag;
    F('desc').textContent = p.desc;
    F('cta').textContent = p.cta;
    Object.entries(p.facts).forEach(([k, v]) => {
      const dd = F(k);
      if (dd.textContent === v) return;
      dd.textContent = v;
      if (onFactChange) onFactChange(dd);
    });
    F('learn').innerHTML = p.learn.map((t, i) => `<li style="--ci:${i}"><span>${esc(t)}</span></li>`).join('');
    F('benefits').innerHTML = p.benefits.map((t) => `<li>${esc(t)}</li>`).join('');
    const soon = programStatus(content)[key] === 'coming-soon';
    $('[data-pgm-notice]', panel).hidden = !soon;
    $('[data-pgm-enroll]', panel).hidden = soon;
    $('[data-pgm-notify]', panel).hidden = !soon;
    $$('[data-pgm-enroll], [data-enroll-bar] [data-enroll]').forEach((b) => setEnrollTarget(b, key, content));
    const label = $('[data-enroll-bar] [data-bar-label]');
    if (label) label.textContent = p.label;
    return soon;
  };
  // which program tabs show, which one starts selected, and its panel text. Returns the selected key.
  const renderPrograms = (content, l) => {
    const pgm = $('[data-pgm]');
    if (!pgm) return null;
    const status = programStatus(content);
    const all = $$('[role="tab"]', pgm);
    all.forEach((t) => { t.hidden = status[t.dataset.format] === 'hidden' || !content.programs[t.dataset.format]; });
    const tabs = all.filter((t) => !t.hidden);
    pgm.hidden = !tabs.length;
    $('[role="tablist"]', pgm).hidden = tabs.length < 2;
    tabs.forEach((t) => { $('[data-soon]', t).hidden = status[t.dataset.format] !== 'coming-soon'; });
    if (!tabs.length) return null;
    const first = tabs[Math.max(0, tabs.findIndex((t) => status[t.dataset.format] === 'open'))];
    all.forEach((t) => { t.setAttribute('aria-selected', String(t === first)); t.tabIndex = t === first ? 0 : -1; });
    $('[role="tabpanel"]', pgm).setAttribute('aria-labelledby', first.id);
    fillProgram(first.dataset.format, l, content);
    return first.dataset.format;
  };

  /* Airline recruitment listings (CMS → "Airline jobs", or content-defaults.js).
     status: 'open' (recruiting now) | 'upcoming' (dates announced, not yet open) | 'watch' (no dates yet)
     dates:  'YYYY-MM-DD'. Past dates are struck through, and an airline whose dates have all
             passed moves to the watchlist as "Closed". region: 'me' (Middle East) | 'asia' */
  const REQ_SVG = {
    age: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    height: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',
    edu: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
    lang: '<path d="M4 5h16v11H9l-5 4z"/>',
    team: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M14 20a4.5 4.5 0 0 1 7.5-3.4"/>',
    tattoo: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    visa: '<rect x="4" y="3" width="18" height="18" rx="2"/><circle cx="13" cy="10" r="3"/><path d="M9 17h8"/>',
  };
  // whole days between now and a date, both counted in Phnom Penh time (UTC+7)
  const ppDay = (ms) => Math.floor((ms + 7 * 36e5) / 864e5);
  const daysAway = (iso, now) => ppDay(Date.parse(`${iso}T12:00:00+07:00`)) - ppDay(now);
  const relLabel = (d) => (d < 0 ? 'Passed' : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`);
  const STATUS_TEXT = { open: 'Recruiting now', upcoming: 'Dates announced', closed: 'Closed', watch: 'No open day announced' };
  const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  const jobsEmptyHTML = (l, content) => {
    const t = ui(l);
    const telegram = (content.contact || {}).telegram || 'https://t.me/wingmakerkh';
    return `${esc(t.empty)} <a href="${esc(telegram)}" target="_blank" rel="noopener">${esc(t.emptyLink)}</a>${esc(t.emptyTail)}`;
  };
  // the whole list; main.js adds the filters on top. Returns the number of airlines shown.
  const renderJobs = (content, l, now = Date.now()) => {
    const root = $('[data-jobs-root]');
    if (!root) return 0;
    const listings = (content.airlines || []).map((a, i) => {
      const dates = (a.dates || []).map((d) => ({ ...d, away: daysAway(d.date, now) }));
      const reqs = (a.reqs || []).map((r) => (Array.isArray(r) ? { icon: r[0], title: r[1], detail: r[2] } : r));
      const next = dates.filter((d) => d.away >= 0).sort((x, y) => x.away - y.away)[0];
      let status = a.status;
      if (dates.length && !next) status = 'closed';
      return { ...a, dates, reqs, next, status, vt: `job-${i}`, live: status === 'open' || status === 'upcoming' };
    });
    const live = listings.filter((a) => a.live).sort((x, y) => (x.next ? x.next.away : 999) - (y.next ? y.next.away : 999));
    const rest = listings.filter((a) => !a.live);

    const logo = (a) => `<span class="job__logo" aria-hidden="true">${esc(a.code)}</span>`;
    const statusChip = (a) => `<span class="status status--${a.status}"><i></i>${STATUS_TEXT[a.status]}</span>`;
    const vt = (a) => `view-transition-name: ${a.vt}`;
    const dateRow = (d) => {
      const [, m, day] = d.date.split('-');
      const soon = d.away >= 0 && d.away <= 3;
      return `<li class="${d.away < 0 ? 'is-past' : ''}">
        <span class="date-tile"><b>${day}</b><small>${MONTHS[+m - 1]}</small></span>
        <span class="date-city">${esc(d.city)}<small>${esc(d.country)}${d.note ? ` · ${esc(d.note)}` : ''}</small></span>
        <span class="rel${soon ? ' rel--soon' : ''}">${relLabel(d.away)}</span>
      </li>`;
    };
    const liveCard = (a) => `
      <li class="job-card" data-region="${a.region}" data-live style="${vt(a)}">
        <div class="job-card__main">
          <div class="job__top">${logo(a)}<div><h4 class="job__name">${esc(a.name)}</h4><p class="job__base">${esc(a.base)}</p></div></div>
          ${statusChip(a)}
          <p class="job__role">${clean(a.role || '')}</p>
          ${a.dates.length ? `<h5 class="job__sub">Assessment days</h5><ul class="dates">${a.dates.map(dateRow).join('')}</ul>` : ''}
        </div>
        <div class="job-card__side">
          ${a.reqs.length ? `
            <h5 class="job__sub">What they look for</h5>
            <ul class="req-chips">${a.reqs.slice(0, 4).map((r) => `<li><b>${esc(r.title)}</b>${esc((r.detail || '').split(',')[0])}</li>`).join('')}</ul>
            <details class="more">
              <summary>See all ${a.reqs.length} requirements ${CHEVRON}</summary>
              <ul class="reqs__list">${a.reqs.map((r, i) => `<li style="--ci:${i}"><span class="reqs__ico"><svg viewBox="0 0 24 24">${REQ_SVG[r.icon] || ''}</svg></span><div><b>${esc(r.title)}</b><span>${esc(r.detail || '')}</span></div></li>`).join('')}</ul>
            </details>` : ''}
          <div class="job-card__actions">
            ${a.url ? `<a class="btn btn--primary btn--sm" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.urlLabel || 'Official careers site')} <span aria-hidden="true">↗</span></a>` : ''}
            <a class="btn btn--ghost-light btn--sm" href="#program">Prepare for ${esc(a.name)}</a>
          </div>
          <p class="job__checked">Checked ${esc(a.checked || '')}. Always confirm details on the official site.</p>
        </div>
      </li>`;
    const watchRow = (a) => {
      const last = a.dates.length ? a.dates[a.dates.length - 1] : null;
      const note = a.status === 'closed' && last ? `Last assessment day was ${+last.date.slice(8)} ${MONTHS[+last.date.slice(5, 7) - 1]}.` : (a.note || '');
      return `
      <li data-region="${a.region}" style="${vt(a)}">
        ${logo(a)}
        <div class="watch__name"><b>${esc(a.name)}</b><small>${esc(a.base)}</small></div>
        <p class="watch__note">${statusChip(a)}<span>${esc(note)}</span></p>
        ${a.url ? `<a class="job__link" href="${esc(a.url)}" target="_blank" rel="noopener" aria-label="${esc(a.name)} official careers site">Careers site <span aria-hidden="true">↗</span></a>` : ''}
      </li>`;
    };

    const t = ui(l);
    root.innerHTML = `
      ${live.length ? `<section class="jobs-group" data-group aria-label="Recruiting now">
        <div class="jobs-group__head jobs-group__head--live"><h3 data-ui="liveHead">${esc(t.liveHead)}</h3><span data-group-count>${live.length}</span></div>
        <ul class="live">${live.map(liveCard).join('')}</ul>
      </section>` : ''}
      ${rest.length ? `<section class="jobs-group" data-group aria-label="Watchlist">
        <div class="jobs-group__head"><h3 data-ui="watchHead">${esc(t.watchHead)}</h3><span data-group-count>${rest.length}</span></div>
        <ul class="watch">${rest.map(watchRow).join('')}</ul>
      </section>` : ''}
      <p class="jobs-empty" data-jobs-empty${listings.length ? ' hidden' : ''}>${jobsEmptyHTML(l, content)}</p>`;
    const count = $('[data-jobs-count]');
    if (count && t.count) count.textContent = t.count(listings.length);
    return listings.length;
  };

  // "seats" line under the tuition, shown until the intake starts (1:30 PM Phnom Penh time)
  const renderOffer = (content, l, now = Date.now()) => {
    const offer = document.getElementById('offer');
    if (!offer) return;
    const date = ((content.settings || {}).intake || {}).date;
    const start = date ? new Date(`${date}T13:30:00+07:00`) : null;
    offer.innerHTML = start && now < start && ui(l).seats ? ui(l).seats(esc(fmtDate(date, l))) : '';
    offer.hidden = !offer.innerHTML;
  };

  // everything above, for one language (the build calls this once per page)
  const renderLanguage = (content, l, now = Date.now()) => {
    [
      () => translate(l),
      () => renderIntake(content, l),
      () => renderEnrollLinks(content),
      () => renderPrograms(content, l),
      () => renderJobs(content, l, now),
      () => renderOffer(content, l, now),
    ].forEach((fn) => { try { fn(); } catch (e) { console.error('[cms]', e); } });
  };

  Object.assign(window.CMS, {
    apply,
    page: {
      kmNum, fmtDate, ui, translate, renderIntake, programStatus, programView, renderEnrollLinks,
      fillProgram, renderPrograms, jobsEmptyHTML, renderJobs, renderOffer, renderLanguage,
    },
  });
  // the publish step loads this file only to borrow the renderers above
  if (window.CMS_BUILD) return;

  /* ---------------- Loading ----------------
     index.html hides the page (html.cms-wait); main.js shows it once this file has drawn
     the content and main.js has finished setting the page up.
     Returning visitors see the content they saw last time straight away; the
     page then checks the CMS and, if staff changed something, refreshes once.
     First-time visitors wait a moment for the CMS (the page stays blank for at
     most 1.8 s), then see either the CMS content or the defaults.
     styles.css shows the page after 2.5 s no matter what, in case a script fails to load. */
  const read = (key) => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const parse = (raw) => { try { const v = JSON.parse(raw); return isObj(v) ? v : null; } catch (e) { return null; } };
  // a page written by the publish step carries the content it was built from: the fallback instead of the defaults
  const builtDocs = parse(($('#site-docs') || {}).textContent);
  const show = (docs) => apply(normalize(docs || builtDocs || {}));

  if (!live) {
    show(parse(read(DEMO_KEY)));
    window.CMS_READY = Promise.resolve();
    return;
  }

  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); };
  const store = (raw) => { try { localStorage.setItem(CACHE_KEY, raw); } catch (e) { /* storage blocked or full */ } };
  // staff changed something since this page was drawn: refresh once, but only while the visitor has barely started
  const refreshIfEarly = (raw) => {
    try {
      const sig = hash(raw);
      if (sessionStorage.getItem('wm-cms-refreshed') === sig) return;
      if (performance.now() > 8000 || window.scrollY > 120 || $('dialog[open]')) return;
      sessionStorage.setItem('wm-cms-refreshed', sig);
      location.reload();
    } catch (e) { /* storage blocked: the change shows on the next visit */ }
  };

  const request = (window.__cmsFetch || Promise.reject(new Error('no request'))).then((rows) => JSON.stringify(toDocs(rows)));
  const cachedRaw = read(CACHE_KEY);
  const cached = parse(cachedRaw);

  if (cached) {
    show(cached);
    window.CMS_READY = Promise.resolve();
    request.then((raw) => {
      if (raw === cachedRaw) return;
      store(raw);
      refreshIfEarly(raw);
    }).catch(() => {});
    return;
  }

  window.CMS_READY = new Promise((resolve) => {
    let shown = false;
    const finish = (docs) => { if (shown) return; shown = true; try { show(docs); } finally { resolve(); } };
    const timer = setTimeout(() => finish(null), 1800);
    request.then((raw) => {
      clearTimeout(timer);
      store(raw);
      if (!shown) finish(parse(raw));
      else if (raw !== '{}') refreshIfEarly(raw);
    }).catch(() => { clearTimeout(timer); finish(null); });
  });
})();
