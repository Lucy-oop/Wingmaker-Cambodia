/* WingMaker Cambodia — CMS admin
   ---------------------------------------------------------
   Staff sign in here and edit the website content. Everything is saved to the
   Supabase project named in ../cms-config.js; the public page reads it through
   ../cms.js. While cms-config.js is empty this page runs in demo mode and keeps
   changes in this browser only. */
(() => {
  'use strict';

  const CMS = window.CMS;
  const CFG = window.CMS_CONFIG || {};
  const LIVE = CMS.live;
  const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  const BUCKET = 'site-media';
  const BLOG_DEMO_KEY = 'wm-blog-demo';   // blog posts saved in demo mode
  // the Markdown preview uses the same marked version as the publish step (package.json)
  const MARKED = 'https://cdn.jsdelivr.net/npm/marked@18.4.1/lib/marked.umd.js';
  const MARKED_SRI = 'sha384-SJ+I3dJg+sJEce9OVHQmvC9rdBsK1s2PWpTgyRszuNqNkiAqsN0HivO/4vjD7EE9';
  const app = document.getElementById('app');

  /* ---------------- Small helpers ---------------- */
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const getPath = (o, path) => path.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
  const setPath = (o, path, v) => {
    const keys = path.split('.');
    const last = keys.pop();
    keys.reduce((x, k) => (isObj(x[k]) || Array.isArray(x[k]) ? x[k] : (x[k] = {})), o)[last] = v;
  };

  // h('div', { class: 'x', onclick: fn }, child, 'text', [more])
  const h = (tag, props, ...kids) => {
    const el = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    });
    kids.flat(Infinity).forEach((c) => { if (c != null && c !== false && c !== '') el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  };
  const button = (label, onClick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick: onClick }, label);

  let toastTimer;
  const toast = (msg, kind = 'ok') => {
    document.querySelector('.toast')?.remove();
    const el = h('div', { class: `toast toast--${kind}`, role: kind === 'error' ? 'alert' : 'status' }, msg);
    document.body.append(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), kind === 'error' ? 9000 : 4500);
  };

  // plain-language versions of the errors Supabase sends back
  const friendly = (e) => {
    const m = String((e && e.message) || e || '');
    if (/invalid login credentials/i.test(m)) return 'Wrong email or password.';
    if (/email not confirmed/i.test(m)) return 'This account is not confirmed yet. Ask the site owner to confirm it in Supabase.';
    if (/row-level security|permission denied|not authorized/i.test(m)) return 'This account is not allowed to change the website. Ask the site owner to add you to the staff list.';
    if (/failed to fetch|networkerror|load failed/i.test(m)) return 'Could not reach the server. Check your internet connection and try again.';
    if (/relation .* does not exist|could not find the (table|function)/i.test(m)) return 'The CMS database is not set up yet. Run supabase/setup.sql in the Supabase SQL editor (see CMS-SETUP.md).';
    if (/jwt expired/i.test(m)) return 'You were signed out. Reload the page and sign in again.';
    if (/blog_posts_slug_key|duplicate key/i.test(m)) return 'Another post already uses this address. Change the address and save again.';
    if (/blog_posts_slug_check/i.test(m)) return 'The address may only use lowercase letters, numbers and dashes.';
    return m || 'Something went wrong.';
  };

  const autosize = (ta) => {
    if (!ta.offsetParent) return; // hidden (inside a closed card): sized when it opens
    ta.style.height = 'auto';
    ta.style.height = `${ta.scrollHeight + 2}px`;
  };
  const autosizeAll = (root) => root.querySelectorAll('textarea').forEach(autosize);

  /* ---------------- Photos: shrink in the browser before uploading ---------------- */
  const shrink = (file, max, type = 'image/webp') => new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(objectUrl);
      c.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not read this photo.'))), type, 0.84);
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('This file is not a photo the browser can read. Use a JPG, PNG or WebP file.')); };
    img.src = objectUrl;
  });
  const toDataUrl = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('Could not read this photo.'));
    r.readAsDataURL(blob);
  });

  /* ---------------- Where content is stored ---------------- */
  // Demo mode: no Supabase connected. Everything stays in this browser.
  const demoBackend = () => ({
    async init() { return sessionStorage.getItem('wm-demo-in') ? { email: 'Demo mode', role: 'owner' } : null; },
    async signIn() { sessionStorage.setItem('wm-demo-in', '1'); return { email: 'Demo mode', role: 'owner' }; },
    async signOut() { sessionStorage.removeItem('wm-demo-in'); },
    async load() {
      let docs = {};
      try { docs = JSON.parse(localStorage.getItem(CMS.DEMO_KEY)) || {}; } catch (e) { /* start fresh */ }
      return { docs, meta: {} };
    },
    async save(docs) {
      const all = { ...(await this.load()).docs, ...docs };
      try { localStorage.setItem(CMS.DEMO_KEY, JSON.stringify(all)); }
      catch (e) { throw new Error('This browser ran out of space for demo content. Remove a photo you uploaded in demo mode and try again.'); }
    },
    async upload(file, folder, max, type) { return toDataUrl(await shrink(file, 900, type)); },
    async publishStatus() { return { demo: true, configured: false, recent: [] }; },
    // blog posts, kept in this browser like the rest of the demo content
    async posts() {
      try { return JSON.parse(localStorage.getItem(BLOG_DEMO_KEY)) || []; } catch (e) { return []; }
    },
    async savePost(row) {
      const all = await this.posts();
      if (all.some((r) => r.slug === row.slug && r.id !== row.id)) throw new Error('duplicate key value violates unique constraint "blog_posts_slug_key"');
      const old = all.find((r) => r.id === row.id);
      const now = new Date().toISOString();
      const textChanged = !old || old.slug !== row.slug || JSON.stringify(old.doc) !== JSON.stringify(row.doc);
      const saved = { ...row, id: row.id || `demo-${Date.now().toString(36)}`, updated_at: textChanged ? now : old.updated_at, updated_by: 'Demo mode' };
      const next = old ? all.map((r) => (r.id === row.id ? saved : r)) : [saved, ...all];
      try { localStorage.setItem(BLOG_DEMO_KEY, JSON.stringify(next)); }
      catch (e) { throw new Error('This browser ran out of space for demo content. Remove a photo you uploaded in demo mode and try again.'); }
      return saved;
    },
    async deletePost(id) {
      localStorage.setItem(BLOG_DEMO_KEY, JSON.stringify((await this.posts()).filter((r) => r.id !== id)));
    },
    async publishNow() { throw new Error('Demo mode: nothing is published.'); },
  });

  // Live mode: Supabase holds the staff logins, the content and the photos.
  const liveBackend = () => {
    let sb;
    const check = (error) => { if (error) throw error; };
    const whoAmI = async (authUser) => {
      const { data, error } = await sb.rpc('cms_role');
      check(error);
      return { email: authUser.email, role: data || null };
    };
    return {
      async init() {
        if (!window.supabase) {
          await new Promise((resolve, reject) => {
            const s = h('script', { src: SUPABASE_JS });
            s.onload = resolve;
            s.onerror = () => reject(new Error('Could not load the sign-in library. Check your internet connection and reload the page.'));
            document.head.append(s);
          });
        }
        sb = window.supabase.createClient(CFG.url, CFG.key);
        const { data } = await sb.auth.getSession();
        return data && data.session ? whoAmI(data.session.user) : null;
      },
      async signIn(email, password) {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        check(error);
        return whoAmI(data.user);
      },
      async signOut() { await sb.auth.signOut(); },
      async load() {
        const { data, error } = await sb.from('site_content').select('key,value,updated_at,updated_by');
        check(error);
        const meta = {};
        data.forEach((r) => { meta[r.key] = { at: r.updated_at, by: r.updated_by }; });
        return { docs: CMS.toDocs(data), meta };
      },
      async save(docs) {
        const rows = Object.entries(docs).map(([key, value]) => ({ key, value }));
        const { error } = await sb.from('site_content').upsert(rows, { onConflict: 'key' });
        check(error);
      },
      // after saving, give this browser the fresh copy so "View website" shows the change at once
      async refreshSiteCopy() {
        const { data, error } = await sb.from('site_content').select('key,value');
        if (!error) try { localStorage.setItem(CMS.CACHE_KEY, JSON.stringify(CMS.toDocs(data))); } catch (e) { /* storage full */ }
      },
      async upload(file, folder, max, type) {
        const blob = await shrink(file, max, type);
        const ext = { 'image/webp': 'webp', 'image/png': 'png' }[blob.type] || 'jpg';
        const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
        check(error);
        return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      },
      async staff() {
        const { data, error } = await sb.from('cms_staff').select('email,role,added_at').order('added_at');
        check(error);
        return data;
      },
      async addStaff(email, role) { check((await sb.rpc('cms_add_staff', { staff_email: email, staff_role: role })).error); },
      async removeStaff(email) { check((await sb.rpc('cms_remove_staff', { staff_email: email })).error); },
      async changePassword(password) { check((await sb.auth.updateUser({ password })).error); },
      // supabase/publish.sql: GitHub rebuilds the pages search engines read
      async publishStatus() {
        const { data, error } = await sb.rpc('cms_publish_status');
        if (error && /cms_publish_status|PGRST202/.test(`${error.code} ${error.message}`)) return { missing: true, recent: [] };
        check(error);
        return data;
      },
      async publishNow() { const { data, error } = await sb.rpc('cms_publish_now'); check(error); return data; },
      // blog posts (setup.sql, part 4)
      async posts() {
        const { data, error } = await sb.from('blog_posts').select('id,slug,status,published_at,doc,updated_at,updated_by').order('published_at', { ascending: false });
        check(error);
        return data;
      },
      async savePost(row) {
        const { id, ...fields } = row;
        const query = id ? sb.from('blog_posts').update(fields).eq('id', id) : sb.from('blog_posts').insert(fields);
        const { data, error } = await query.select('id,slug,status,published_at,doc,updated_at,updated_by').single();
        check(error);
        return data;
      },
      async deletePost(id) { check((await sb.from('blog_posts').delete().eq('id', id)).error); },
    };
  };

  const backend = LIVE ? liveBackend() : demoBackend();

  /* ---------------- State ---------------- */
  let user = null;        // { email, role: 'owner' | 'editor' | null }
  const state = {};       // working copy of each content document
  let savedDocs = {};     // what is stored right now
  let meta = {};          // who saved each document, and when
  let dirty = false;
  let touch = () => {};   // called by every field when the user changes something

  /* ---------------- Form engine ----------------
     A section is described by a small schema; draw() turns it into form fields
     that read from and write straight into `state`. */
  const f = {
    str: (label, o = {}) => ({ kind: 'str', label, ...o }),
    area: (label, o = {}) => ({ kind: 'str', area: true, label, ...o }),
    sel: (label, options, o = {}) => ({ kind: 'sel', label, options, ...o }),
    bi: (label, o = {}) => ({ kind: 'bi', label, ...o }),      // English + Khmer pair
    img: (label, o = {}) => ({ kind: 'img', label, ...o }),
    obj: (fields, o = {}) => ({ kind: 'obj', fields, ...o }),
    list: (label, item, o = {}) => ({ kind: 'list', label, item, ...o }),
  };

  const control = (s, value, onInput, extra = {}) => {
    const common = { placeholder: s.placeholder, required: s.required, maxlength: s.maxlength, ...extra };
    const el = s.area
      ? h('textarea', { rows: s.rows || 3, ...common })
      : h('input', { type: s.type || 'text', min: s.min, max: s.max, ...common });
    el.value = value == null ? '' : value;
    el.addEventListener('input', () => { onInput(el.value); touch(); if (s.area) autosize(el); });
    if (!s.count) return el;
    // a soft length guide, for example a title Google shows whole up to about 70 characters
    const counter = h('small', { class: 'count', 'aria-hidden': 'true' });
    const paint = () => { counter.textContent = `${el.value.length} / ${s.count}`; counter.classList.toggle('is-over', el.value.length > s.count); };
    el.addEventListener('input', paint);
    paint();
    return h('span', { class: 'counted' }, el, counter);
  };
  const wrap = (s, body) => h('div', { class: `field${s.wide ? ' field--wide' : ''}` },
    s.label && h('span', { class: 'field__label' }, s.label, s.required && h('i', { class: 'req', title: 'Required' }, ' *')),
    body,
    s.help && h('small', { class: 'field__help' }, s.help));

  const draw = (s, get, set) => drawers[s.kind](s, get, set);
  const openCards = new WeakSet(); // list cards the user has opened stay open while the list redraws

  const drawers = {
    str(s, get, set) {
      const el = control(s, get(), set, { 'aria-label': s.label || s.aria });
      return s.label === null ? el : wrap(s, el);
    },

    sel(s, get, set) {
      const el = h('select', { 'aria-label': s.label }, s.options.map(([v, text]) => h('option', { value: v }, text)));
      const cur = get();
      el.value = s.options.some(([v]) => v === cur) ? cur : s.options[0][0];
      if (el.value !== cur) set(el.value);
      el.addEventListener('change', () => { set(el.value); touch(); });
      return wrap(s, el);
    },

    bi(s, get, set) {
      const v = get();
      const val = { en: (isObj(v) && v.en) || '', km: (isObj(v) && v.km) || '' };
      set(val);
      const side = (lang, tag) => h('label', { class: 'bi__side' }, h('span', { class: 'bi__tag' }, tag),
        control({ ...s, required: s.required && lang === 'en', placeholder: lang === 'en' ? (s.placeholder || 'English') : 'ខ្មែរ' }, val[lang], (x) => { val[lang] = x; },
          { lang, class: lang === 'km' ? 'km' : null, 'aria-label': `${s.label || s.aria || 'Text'} (${lang === 'en' ? 'English' : 'Khmer'})` }));
      const pair = h('div', { class: `bi${s.stack ? ' bi--stack' : ''}` }, side('en', 'EN'), side('km', 'ខ្មែរ'));
      return s.label === null ? pair : wrap({ ...s, wide: s.wide !== false }, pair);
    },

    img(s, get, set) {
      const preview = h('div', { class: 'img__preview' });
      const note = h('small', { class: 'field__help', hidden: true });   // upload status; the help text is added by wrap()
      const paint = () => {
        const v = get();
        preview.replaceChildren(v ? h('img', { src: /^assets\//.test(v) ? `../${v}` : v, alt: '' }) : h('span', null, 'No photo yet'));
        remove.hidden = !v;
      };
      const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
      const pick = button('Upload a photo', () => file.click(), 'btn btn--soft btn--sm');
      const remove = button('Remove', () => { set(''); touch(); paint(); }, 'btn btn--plain btn--sm');
      file.addEventListener('change', async () => {
        const chosen = file.files[0];
        file.value = '';
        if (!chosen) return;
        pick.disabled = true;
        note.classList.remove('is-error');
        note.hidden = false;
        note.textContent = 'Uploading…';
        try {
          set(await backend.upload(chosen, s.folder || 'media', s.max || 1600, s.format));
          touch();
          paint();
          note.textContent = 'Photo added. Save to put it on the website.';
        } catch (e) {
          note.classList.add('is-error');
          note.textContent = friendly(e);
        } finally { pick.disabled = false; }
      });
      paint();
      return wrap(s, h('div', { class: 'img' }, preview, h('div', { class: 'img__side' }, h('div', { class: 'img__actions' }, pick, remove, file), note)));
    },

    obj(s, get, set) {
      if (!isObj(get())) set({});
      const box = h(s.legend ? 'fieldset' : 'div', { class: `group${s.cols ? ` group--${s.cols}` : ''}${s.card ? ' group--card' : ''}` },
        s.legend && h('legend', null, s.legend),
        s.intro && h('p', { class: 'group__intro' }, s.intro));
      Object.entries(s.fields).forEach(([path, sub]) => {
        // a key starting with "@" is a sub-group that works on this same object
        box.append(path[0] === '@'
          ? draw(sub, get, set)
          : draw(sub, () => getPath(get(), path), (v) => setPath(get(), path, v)));
      });
      return box;
    },

    list(s, get, set) {
      if (!Array.isArray(get())) set([]);
      const rows = h('div', { class: `list__rows${s.title ? ' list__rows--cards' : ''}` });
      const blank = () => clone(s.blank !== undefined ? s.blank : s.item.kind === 'bi' ? { en: '', km: '' } : s.item.kind === 'obj' ? {} : '');
      const tools = (i, n, name) => {
        const act = (label, text, fn, off) => h('button', {
          type: 'button', class: 'tool', title: label, 'aria-label': label, disabled: off,
          onclick: (e) => { e.preventDefault(); e.stopPropagation(); fn(); },
        }, text);
        const swap = (j) => { const a = get(); [a[i], a[j]] = [a[j], a[i]]; touch(); paint(); };
        return h('span', { class: 'tools' },
          act('Move up', '↑', () => swap(i - 1), i === 0),
          act('Move down', '↓', () => swap(i + 1), i === n - 1),
          act('Remove', '✕', () => {
            if (s.title && !window.confirm(`Remove ${name() || 'this item'}?`)) return;
            get().splice(i, 1);
            touch();
            paint();
          }));
      };
      const paint = () => {
        const a = get();
        rows.replaceChildren(...a.map((item, i) => {
          const body = draw(s.item.kind === 'obj' ? s.item : { ...s.item, label: null, aria: s.label }, () => get()[i], (v) => { get()[i] = v; });
          if (!s.title) return h('div', { class: 'row' }, body, tools(i, a.length, () => ''));
          const name = () => s.title(get()[i]) || '';
          const title = h('span', { class: 'card__title' }, name() || s.untitled || 'New item');
          const card = h('details', { class: 'card' },
            h('summary', null, h('span', { class: 'card__n' }, String(i + 1)), title, tools(i, a.length, name)),
            h('div', { class: 'card__body' }, body));
          card.open = openCards.has(item);
          card.addEventListener('toggle', () => {
            if (card.open) { openCards.add(get()[i]); autosizeAll(card); } else openCards.delete(get()[i]);
          });
          card.addEventListener('input', () => { title.textContent = name() || s.untitled || 'New item'; });
          return card;
        }));
        if (!a.length) rows.append(h('p', { class: 'list__empty' }, s.empty || 'Nothing here yet.'));
        autosizeAll(rows);
      };
      const add = button(`+ ${s.add || 'Add'}`, () => {
        const item = blank();
        if (isObj(item)) openCards.add(item);
        get().push(item);
        touch();
        paint();
        const last = rows.lastElementChild;
        if (last) { last.scrollIntoView({ block: 'nearest' }); last.querySelector('input:not([type=file]), textarea')?.focus(); }
      }, 'btn btn--soft btn--sm');
      paint();
      return h('div', { class: 'field field--wide list' },
        s.label && h('span', { class: 'field__label' }, s.label),
        s.help && h('small', { class: 'field__help' }, s.help),
        rows, add);
    },
  };

  /* ---------------- Sections ---------------- */
  const PROGRAM_STATUS = [
    ['open', 'Open — students can enroll'],
    ['coming-soon', 'Coming soon — shown, enrolling turned off'],
    ['hidden', 'Hidden — not shown on the website'],
  ];
  const program = (key, legend) => f.obj({
    [`settings.programs.${key}`]: f.sel('Status on the website', PROGRAM_STATUS),
    [`settings.enrollForms.${key}`]: f.str('Enrollment form link (Google Form)', { type: 'url', placeholder: 'https://docs.google.com/forms/…', help: 'Leave empty and the Enroll button offers Telegram, Messenger and phone instead.' }),
    [`programs.${key}.num`]: f.bi('Small label above the title', { required: true }),
    [`programs.${key}.title`]: f.bi('Program title', { required: true }),
    [`programs.${key}.tag`]: f.bi('Tagline', { required: true }),
    [`programs.${key}.desc`]: f.bi('Description', { area: true, required: true }),
    [`programs.${key}.format`]: f.bi('Learning format', { required: true }),
    [`programs.${key}.duration`]: f.bi('Duration', { required: true }),
    [`programs.${key}.type`]: f.bi('Class type', { required: true }),
    [`programs.${key}.materials`]: f.bi('Materials', { required: true }),
    [`programs.${key}.learn`]: f.list("What you'll learn", f.bi(), { add: 'Add a topic' }),
    [`programs.${key}.benefits`]: f.list('Program benefits', f.bi(), { add: 'Add a benefit' }),
    [`programs.${key}.cta`]: f.bi('Enroll button text', { required: true }),
    [`programs.${key}.label`]: f.bi('Short name (enroll bar on phones)', { required: true }),
  }, { legend, card: true, cols: 2 });

  const OPENING_DAY_NAMES = [
    ['Mo-Fr', 'Monday to Friday'], ['Mo-Sa', 'Monday to Saturday'], ['Mo-Su', 'Every day'], ['Sa-Su', 'Saturday and Sunday'],
    ['Mo', 'Monday'], ['Tu', 'Tuesday'], ['We', 'Wednesday'], ['Th', 'Thursday'], ['Fr', 'Friday'], ['Sa', 'Saturday'], ['Su', 'Sunday'],
  ];
  const REQ_ICON_NAMES = { age: 'Age', height: 'Height', edu: 'Education', lang: 'Language', team: 'Teamwork', tattoo: 'Tattoos', visa: 'Visa' };

  const SECTIONS = [
    {
      id: 'courses', label: 'Courses & intake', docs: ['settings', 'programs', 'schedule'],
      intro: 'The next intake class, both programs and the weekly class schedule.',
      schema: f.obj({
        'settings.intake': f.obj({
          date: f.str('Start date', { type: 'date', required: true }),
          duration: f.bi('Duration', { stack: true, wide: false }),
          days: f.bi('Class days', { stack: true, wide: false }),
          time: f.bi('Class time', { stack: true, wide: false }),
        }, { legend: 'Next intake class', card: true, cols: 2, intro: 'Shown in the strip under the main banner and in the "Next intake starts…" notes.' }),
        '@offline': program('offline', 'In-class program'),
        '@online': program('online', 'Online program'),
        '@schedule': f.obj({
          schedule: f.list(null, f.obj({
            day: f.bi('Days', { stack: true, wide: false }),
            time: f.bi('Time', { stack: true, wide: false }),
            tag: f.bi('Tag', { stack: true, wide: false }),
          }, { cols: 3 }), { add: 'Add a class time', blank: { day: { en: '', km: '' }, time: { en: '', km: '' }, tag: { en: '', km: '' } }, empty: 'No class times yet.' }),
        }, { legend: 'Class schedule', card: true, intro: 'One row per class time. If the Khmer box is empty the English text is used.' }),
      }),
    },
    {
      id: 'team', label: 'Team', docs: ['team'],
      intro: 'The people in "Meet the team", in the order shown. The first one is open when the page loads.',
      schema: f.obj({
        team: f.list(null, f.obj({
          name: f.str('Full name', { required: true, help: 'The heading of the profile.' }),
          tabName: f.str('Name on the tab', { help: 'Optional. Leave empty to use the full name.' }),
          short: f.str('First name', { help: 'Optional. Used on the tab on phone screens.' }),
          photo: f.img('Photo', { folder: 'team', max: 1200, help: 'A portrait photo with the face near the top works best.' }),
          photoFit: f.sel('Large photo', [['', 'Standard crop'], ['pad', 'Keep the very top of the photo'], ['full', 'Show the whole photo on phones']]),
          avatarFocus: f.sel('Face position in the small round photo', [['', 'Near the top'], ['middle', 'In the middle'], ['low', 'Lower down']]),
          tab: f.bi('Short role on the tab', { help: 'One or two words, for example Trainer.' }),
          role: f.bi('Role line above the name'),
          chips: f.list('Highlight tags', f.bi(), { add: 'Add a tag' }),
          bio: f.bi('Bio', { area: true, rows: 4 }),
          creds: f.list('Credentials (tick list)', f.bi(), { add: 'Add a credential' }),
          spec: f.bi('Specialty'),
          badgeNum: f.str('Badge number', { type: 'number', min: 0, max: 999, help: 'Optional, for example 20. Leave empty for no badge.' }),
          badgeLabel: f.bi('Badge text', { area: true, rows: 2, stack: true, wide: false, help: 'Two short lines, for example "+ years in" then "aviation".' }),
        }, { cols: 2 }), {
          title: (m) => m && m.name, untitled: 'New team member', add: 'Add a team member', empty: 'No team members yet.',
          blank: { name: '', tabName: '', short: '', photo: '', photoFit: '', avatarFocus: '', tab: { en: '', km: '' }, role: { en: '', km: '' }, chips: [], bio: { en: '', km: '' }, creds: [], spec: { en: '', km: '' }, badgeNum: '', badgeLabel: { en: '', km: '' } },
        }),
      }),
    },
    {
      id: 'airlines', label: 'Airline jobs', docs: ['airlines'],
      intro: 'The "Which airlines are hiring" list. An airline with status "Recruiting now" or "Dates announced" gets a large card; the rest go to the watchlist. Past dates are crossed out automatically.',
      schema: f.obj({
        airlines: f.list(null, f.obj({
          name: f.str('Airline', { required: true }),
          code: f.str('Short code', { maxlength: 3, help: 'Two letters shown in the round badge, for example EK.' }),
          status: f.sel('Status', [['open', 'Recruiting now'], ['upcoming', 'Dates announced'], ['watch', 'Watchlist — no open day yet']]),
          region: f.sel('Region', [['me', 'Middle East'], ['asia', 'Asia']]),
          base: f.str('Base', { placeholder: 'Based in Dubai, UAE' }),
          url: f.str('Official careers page', { type: 'url', placeholder: 'https://' }),
          note: f.str('Watchlist note', { wide: true, help: 'One line shown while the airline is on the watchlist.' }),
          role: f.area('Recruitment summary', { wide: true, rows: 2, help: 'Shown on the large card. Wrap words in <b>…</b> to make them bold.' }),
          urlLabel: f.str('Apply button text', { placeholder: 'Official careers site' }),
          checked: f.str('Last checked', { placeholder: 'Dec 2026' }),
          dates: f.list('Assessment days', f.obj({
            date: f.str('Date', { type: 'date', required: true }),
            city: f.str('City'), country: f.str('Country'), note: f.str('Note'),
          }, { cols: 4 }), { add: 'Add a date', blank: { date: '', city: '', country: '', note: '' }, empty: 'No dates.' }),
          reqs: f.list('What they look for', f.obj({
            icon: f.sel('Icon', CMS.REQ_ICONS.map((k) => [k, REQ_ICON_NAMES[k] || k])),
            title: f.str('Short', { required: true, placeholder: '21+' }),
            detail: f.str('Detail', { placeholder: 'Minimum age' }),
          }, { cols: 3 }), { add: 'Add a requirement', blank: { icon: 'age', title: '', detail: '' }, empty: 'No requirements listed.' }),
        }, { cols: 2 }), {
          title: (a) => a && a.name, untitled: 'New airline', add: 'Add an airline', empty: 'No airlines yet.',
          blank: { name: '', code: '', region: 'asia', status: 'watch', base: '', note: '', role: '', url: '', urlLabel: '', checked: '', dates: [], reqs: [] },
        }),
      }),
    },
    {
      id: 'blog', label: 'Blog', docs: [],
      intro: 'Articles for /blog/. Each post has its own page; a post with Khmer text gets a Khmer page as well.',
      custom: (box) => drawBlog(box),
    },
    {
      id: 'gallery', label: 'Activity photos', docs: ['gallery'],
      intro: 'The "Life at WingMaker" gallery. The first photo is the large one.',
      check: () => { const i = state.gallery.findIndex((g) => !g.src); return i < 0 ? '' : `Photo ${i + 1} has no image yet. Upload one or remove the row.`; },
      schema: f.obj({
        gallery: f.list(null, f.obj({
          src: f.img('Photo', { folder: 'gallery', max: 1600 }),
          caption: f.bi('Caption', { stack: true, wide: false }),
          alt: f.str('What the photo shows', { wide: true, required: true, help: 'One sentence for people using screen readers, and for Google.' }),
        }, { cols: 2 }), { title: (g) => g && g.caption && g.caption.en, untitled: 'New photo', add: 'Add a photo', empty: 'No photos yet.', blank: { src: '', alt: '', caption: { en: '', km: '' } } }),
      }),
    },
    {
      id: 'partners', label: 'Partners', docs: ['partners'],
      intro: 'The partner cards in "Our Partnership".',
      schema: f.obj({
        partners: f.list(null, f.obj({
          name: f.str('Partner name', { required: true }),
          logo: f.img('Logo or card artwork', { folder: 'partners', max: 1200, help: 'Portrait artwork fits the card best.' }),
          role: f.bi('Short description'),
        }, { cols: 2 }), { title: (p) => p && p.name, untitled: 'New partner', add: 'Add a partner', empty: 'No partners yet.', blank: { name: '', logo: '', role: { en: '', km: '' } } }),
      }),
    },
    {
      id: 'contact', label: 'Contact & social', docs: ['contact'],
      intro: 'Used by every phone, message and social button on the website.',
      schema: f.obj({
        contact: f.obj({
          phone: f.str('Phone number', { type: 'tel', required: true }),
          email: f.str('Email', { type: 'email', required: true }),
          address: f.area('Address', { rows: 2, required: true, wide: true }),
          mapUrl: f.str('Google Maps link', { type: 'url', required: true, wide: true }),
          telegram: f.str('Telegram link', { type: 'url', required: true }),
          messenger: f.str('Messenger link', { type: 'url', required: true }),
          facebook: f.str('Facebook link', { type: 'url', required: true }),
          instagram: f.str('Instagram link', { type: 'url', required: true }),
          tiktok: f.str('TikTok link', { type: 'url', required: true }),
        }, { card: true, cols: 2 }),
      }),
    },
    {
      id: 'seo', label: 'Search & sharing', docs: ['seo'],
      intro: 'What Google, ChatGPT and social apps show for the website. Changes go live with the next publish, about 2 minutes after you save.',
      schema: f.obj({
        '@page': f.obj({
          'seo.title': f.bi('Page title', { required: true, maxlength: 70, help: 'The blue link in Google search results. Keep it under about 60 characters and include "cabin crew" and "Phnom Penh".' }),
          'seo.description': f.bi('Page description', { area: true, rows: 3, required: true, maxlength: 200, help: 'The grey text under the link. Keep it under about 155 characters.' }),
          'seo.shareImage': f.img('Share picture', { folder: 'share', max: 1200, format: 'image/jpeg', help: 'Shown when someone shares the website on Facebook, Telegram or Messenger. A wide photo (about 1200 × 630) works best.' }),
          'seo.shareAlt': f.str('What the share picture shows', { wide: true, help: 'One sentence, for people using screen readers.' }),
        }, { legend: 'Google and social apps', card: true }),
        '@business': f.obj({
          'seo.business.street': f.str('Street address', { wide: true, required: true }),
          'seo.business.district': f.str('District (khan)'),
          'seo.business.city': f.str('City', { required: true }),
          'seo.business.lat': f.str('Map position: latitude', { placeholder: '11.5449', help: 'In Google Maps, right-click the school and click the two numbers at the top of the menu to copy them. The first goes here…' }),
          'seo.business.lng': f.str('Map position: longitude', { placeholder: '104.9282', help: '…and the second here.' }),
          'seo.business.postalCode': f.str('Postal code'),
          'seo.business.hours': f.list('Opening hours', f.obj({
            days: f.sel('Days', OPENING_DAY_NAMES),
            opens: f.str('Opens', { type: 'time', required: true }),
            closes: f.str('Closes', { type: 'time', required: true }),
          }, { cols: 3 }), { add: 'Add opening hours', blank: { days: 'Mo-Fr', opens: '09:00', closes: '17:00' }, empty: 'No opening hours yet, so Google shows none.' }),
        }, { legend: 'Business details', card: true, cols: 2, intro: 'Google Maps and AI search use these to describe the school. The address people read on the website is under Contact & social.' }),
      }),
    },
    {
      id: 'text', label: 'Other page text', docs: ['text'],
      intro: 'Headings, paragraphs and button labels across the page, in English and Khmer. Change a box and save; clear your change with "Reset" to go back to the original text.',
      custom: (box) => drawPageText(box),
    },
    {
      id: 'publish', label: 'Publishing', docs: [], ownerOnly: true,
      intro: 'Visitors see a change as soon as you save. Google and AI search read a copy of each page that GitHub writes after every save; it takes about 2 minutes.',
      custom: (box) => drawPublishing(box),
    },
    {
      id: 'staff', label: 'Staff logins', docs: [], ownerOnly: true, liveOnly: true,
      intro: 'Who can sign in and edit the website.',
      custom: (box) => drawStaff(box),
    },
  ];

  /* ---------------- "Other page text" editor ----------------
     The list of texts is read from the website itself (index.html + i18n.js),
     so it always matches what is on the page. Only changed texts are saved. */
  const TEXT_GROUPS = [
    [/^nav\./, 'Menu'], [/^hero\./, 'Main banner'], [/^intake\./, 'Intake strip'], [/^(about|chip)\./, 'About & why prepare'],
    [/^(pgm|tab|fact)\.|^soon$/, 'Programs'], [/^sch\./, 'Class schedule card'], [/^fee\./, 'Tuition card'], [/^team\./, 'Meet the team'],
    [/^act\./, 'Activities'], [/^jobs\./, 'Airline jobs'], [/^path\./, '"Found a vacancy?" card'], [/^part\./, 'Partners'],
    [/^cta\./, 'Free consultation banner'], [/^contact\./, 'Contact'], [/^(bar|dlg)\./, 'Enroll bar & form'], [/^footer\./, 'Footer'],
  ];
  const plainAmp = (html) => String(html || '').replace(/&amp;/g, '&').trim();
  let pageTexts = null; // [{ key, en, km }] original texts
  const loadPageTexts = async () => {
    if (pageTexts) return pageTexts;
    const res = await fetch('../index.html', { cache: 'no-store' });
    if (!res.ok) throw new Error('Could not read the website page.');
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const km = (window.I18N && window.I18N.km) || {};
    const seen = new Set();
    pageTexts = [];
    doc.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (seen.has(key)) return;
      seen.add(key);
      pageTexts.push({ key, en: plainAmp(el.innerHTML), km: plainAmp(km[key]) });
    });
    return pageTexts;
  };

  const drawPageText = async (box) => {
    box.append(h('p', { class: 'boot' }, 'Loading the page text…'));
    let texts;
    try { texts = await loadPageTexts(); } catch (e) { box.replaceChildren(h('p', { class: 'notice notice--error' }, friendly(e))); return; }
    if (!isObj(state.text)) state.text = {};

    const search = h('input', { type: 'search', class: 'search', placeholder: 'Search the text…', 'aria-label': 'Search the page text' });
    const onlyChanged = h('input', { type: 'checkbox' });
    const groups = new Map();
    const rows = [];

    texts.forEach((t) => {
      const groupName = (TEXT_GROUPS.find(([re]) => re.test(t.key)) || [null, 'Other'])[1];
      if (!groups.has(groupName)) groups.set(groupName, h('fieldset', { class: 'group group--card' }, h('legend', null, groupName)));
      const changed = () => !!state.text[t.key];
      const tag = h('span', { class: 'changed' }, 'Changed');
      const reset = button('Reset', () => {
        delete state.text[t.key];
        areas.en.value = t.en;
        areas.km.value = t.km;
        mark();
        touch();
        autosizeAll(row);
      }, 'btn btn--plain btn--sm');
      const mark = () => { tag.hidden = reset.hidden = !changed(); };
      const area = (lang) => {
        const ta = h('textarea', { rows: 1, lang, class: lang === 'km' ? 'km' : null, 'aria-label': `${t.key} (${lang === 'en' ? 'English' : 'Khmer'})` });
        const saved = state.text[t.key] && state.text[t.key][lang];
        ta.value = saved ? plainAmp(saved) : t[lang];
        ta.addEventListener('input', () => {
          const v = ta.value.trim();
          const o = state.text[t.key] || (state.text[t.key] = { en: '', km: '' });
          o[lang] = v === t[lang] ? '' : v;
          if (!o.en && !o.km) delete state.text[t.key];
          mark();
          touch();
          autosize(ta);
        });
        return ta;
      };
      const areas = { en: area('en'), km: area('km') };
      const row = h('div', { class: 'text-row' },
        h('div', { class: 'text-row__head' }, h('code', null, t.key), tag, reset),
        h('div', { class: 'bi' },
          h('label', { class: 'bi__side' }, h('span', { class: 'bi__tag' }, 'EN'), areas.en),
          h('label', { class: 'bi__side' }, h('span', { class: 'bi__tag' }, 'ខ្មែរ'), areas.km)));
      mark();
      groups.get(groupName).append(row);
      rows.push({ row, changed, hay: () => `${t.key} ${areas.en.value} ${areas.km.value}`.toLowerCase() });
    });

    const filter = () => {
      const q = search.value.trim().toLowerCase();
      rows.forEach((r) => { r.row.hidden = (q && !r.hay().includes(q)) || (onlyChanged.checked && !r.changed()); });
      groups.forEach((g) => { g.hidden = ![...g.querySelectorAll('.text-row')].some((r) => !r.hidden); });
      autosizeAll(box);
    };
    search.addEventListener('input', filter);
    onlyChanged.addEventListener('change', filter);

    box.replaceChildren(
      h('div', { class: 'text-tools' }, search, h('label', { class: 'check' }, onlyChanged, ' Only show changed text')),
      h('p', { class: 'notice' }, 'Keep small tags such as <b>…</b>, <em>…</em> and <br> where you find them: they make words bold, italic or start a new line.'),
      ...groups.values());
    autosizeAll(box);
  };

  /* ---------------- "Blog" ----------------
     Posts live in their own table (blog_posts), one row each. This section lists them and edits one at a time.
     The text is Markdown; the preview and the publish step turn it into the same HTML (cms.js cleanArticle). */
  let markedReady = null;
  const loadMarked = () => markedReady || (markedReady = new Promise((resolve, reject) => {
    if (window.marked) { resolve(window.marked); return; }
    const s = h('script', { src: MARKED, integrity: MARKED_SRI, crossorigin: 'anonymous' });
    s.onload = () => resolve(window.marked);
    s.onerror = () => { markedReady = null; reject(new Error('The preview could not load. Check your internet connection and try again.')); };
    document.head.append(s);
  }));
  const renderMarkdown = async (md) => {
    const marked = await loadMarked();
    const out = h('div');
    out.innerHTML = CMS.cleanArticle(marked.parse(md || '', { gfm: true, async: false }));
    out.querySelectorAll('img[src^="assets/"]').forEach((img) => img.setAttribute('src', `../${img.getAttribute('src')}`));
    out.querySelectorAll('a[href]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
    return [...out.childNodes];
  };

  const ppToday = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);          // today in Phnom Penh
  const ppDay = (iso) => (iso ? new Date(Date.parse(iso) + 7 * 36e5).toISOString().slice(0, 10) : '');
  const fmtDay = (d) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');
  const postState = (p, short) => {
    if (p.status !== 'published') return ['Draft', 'muted'];
    const d = ppDay(p.publishedAt);
    return d > ppToday() ? [short ? 'Scheduled' : `Scheduled for ${fmtDay(d)}`, 'pub-wait'] : ['Published', 'pub-ok'];
  };

  const drawBlog = (box) => {
    let watchTimer;
    const top = () => { const m = box.closest('.main'); if (m) m.scrollTop = 0; window.scrollTo(0, 0); };

    const showList = async () => {
      clearTimeout(watchTimer);
      box.replaceChildren(h('p', { class: 'boot' }, 'Loading…'));
      let posts;
      try { posts = (await backend.posts()).map(CMS.normalizePost).sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1)); }
      catch (e) { box.replaceChildren(h('p', { class: 'notice notice--error' }, friendly(e))); return; }
      box.replaceChildren(
        h('p', { class: 'pub-actions' }, button('+ New post', () => showEditor(null), 'btn btn--primary')),
        h('fieldset', { class: 'group group--card' }, h('legend', null, 'Posts'),
          posts.length
            ? h('div', { class: 'pub-scroll' }, h('table', { class: 'table blog-list' },
              h('thead', null, h('tr', null, h('th', null, 'Title'), h('th', null, 'Category'), h('th', null, 'Status'), h('th', null, 'Date'), h('th', null, 'Languages'))),
              h('tbody', null, posts.map((p) => {
                const [state, cls] = postState(p, true);
                return h('tr', null,
                  h('td', null, h('button', { type: 'button', class: 'linklike', onclick: () => showEditor(p) }, p.title.en || '(no title yet)')),
                  h('td', null, CMS.BLOG_CATEGORIES[p.category].en),
                  h('td', null, h('b', { class: cls }, state)),
                  h('td', null, fmtDay(ppDay(p.publishedAt))),
                  h('td', null, h('span', { class: 'lang-badge' }, 'EN'), CMS.hasKhmer(p) && h('span', { class: 'lang-badge' }, 'ខ្មែរ')));
              }))))
            : h('p', { class: 'muted' }, 'No posts yet. Press "New post" to write the first one.')),
        h('fieldset', { class: 'group group--card' }, h('legend', null, 'Writing tips'),
          h('ul', { class: 'tips' },
            h('li', null, 'Answer the question in the first two sentences, then give the detail.'),
            h('li', null, "Take airline facts only from the airline's own careers page. Link it and say the date you checked."),
            h('li', null, 'Choose a trainer as the author, so readers and Google see who checked the facts.'),
            h('li', null, 'Promise no jobs, and give no salary figure without an official source.'))));
      top();
    };

    const showEditor = (existing) => {
      clearTimeout(watchTimer);
      const p = clone(existing || CMS.normalizePost({ doc: { category: 'news' } }));
      p.date = ppDay(p.publishedAt) || ppToday();
      let slugAuto = !existing || (existing.status !== 'published' && p.slug === CMS.slugify(p.title.en));
      const team = CMS.normalizeDoc('team', savedDocs.team);
      const part = (schema) => draw(schema, () => p, () => {});

      // title, summary and the address
      const titleCard = part(f.obj({
        title: f.bi('Title', { required: true, maxlength: 140, count: 70, help: 'Google shows about 70 characters. Put the main words first.' }),
        summary: f.bi('Summary', { area: true, rows: 2, required: true, maxlength: 320, count: 160, help: 'One or two sentences under the title. Google and Facebook show it too.' }),
      }, { legend: 'Title and summary', card: true }));
      const slugInput = h('input', { type: 'text', maxlength: 80, required: true, spellcheck: 'false', autocapitalize: 'off', 'aria-label': 'Address of the post' });
      slugInput.value = p.slug;
      slugInput.addEventListener('input', () => { slugAuto = false; p.slug = slugInput.value.trim(); touch(); });
      const slugHelp = h('small', { class: 'field__help' });
      titleCard.append(h('div', { class: 'field field--wide' },
        h('span', { class: 'field__label' }, 'Address', h('i', { class: 'req', title: 'Required' }, ' *')),
        h('div', { class: 'slug' }, h('span', { class: 'slug__base' }, '/blog/'), slugInput, h('span', { class: 'slug__base' }, '/')),
        slugHelp));
      const titleEn = titleCard.querySelector('input[lang="en"]');
      titleEn.addEventListener('input', () => { if (slugAuto) { p.slug = CMS.slugify(titleEn.value); slugInput.value = p.slug; } });

      const detailsCard = part(f.obj({
        category: f.sel('Category', Object.entries(CMS.BLOG_CATEGORIES).map(([k, v]) => [k, v.en])),
        author: f.sel('Author', [['', 'WingMaker Cambodia'], ...team.map((m) => [m.name, m.name])]),
        date: f.str('Publish date', { type: 'date', required: true, help: 'A later date schedules the post: it appears early that morning.' }),
      }, { legend: 'Details', card: true, cols: 3 }));
      let dateTouched = false;   // a draft published later gets that day's date, unless someone chose a date
      detailsCard.querySelector('input[type=date]').addEventListener('input', () => { dateTouched = true; });

      const coverCard = part(f.obj({
        cover: f.img('Cover photo', { folder: 'blog', max: 1200, format: 'image/jpeg', help: 'A wide photo, about 1200 × 630. Shown at the top of the post and when it is shared.' }),
        coverAlt: f.bi('What the cover photo shows', { help: 'For people who cannot see the photo, and for Google.' }),
      }, { legend: 'Cover photo', card: true }));

      // the text, in English and Khmer, with a formatting toolbar and a preview
      const mdEditor = (lang) => {
        const ta = h('textarea', { rows: 18, lang, class: `md__text${lang === 'km' ? ' km' : ''}`, 'aria-label': `Text (${lang === 'en' ? 'English' : 'Khmer'})` });
        ta.value = p.body[lang] || '';
        ta.addEventListener('input', () => { p.body[lang] = ta.value; touch(); });
        const preview = h('div', { class: 'md__preview', hidden: true });
        const edit = (fn) => { fn(); ta.dispatchEvent(new Event('input')); ta.focus(); };
        const wrapSel = (before, after = before, placeholder = 'text') => edit(() => {
          const a = ta.selectionStart;
          const sel = ta.value.slice(a, ta.selectionEnd) || placeholder;
          ta.setRangeText(before + sel + after, a, ta.selectionEnd, 'end');
          ta.setSelectionRange(a + before.length, a + before.length + sel.length);
        });
        const prefixLines = (prefix) => edit(() => {
          const v = ta.value;
          const start = v.lastIndexOf('\n', ta.selectionStart - 1) + 1;
          const stop = v.indexOf('\n', ta.selectionEnd);
          const end = stop === -1 ? v.length : stop;
          const text = v.slice(start, end).split('\n').map((line, i) => (typeof prefix === 'function' ? prefix(i) : prefix) + line.replace(/^(#{1,6} |> |- |\d+\. )/, '')).join('\n');
          ta.setRangeText(text, start, end, 'select');
        });
        const insertBlock = (text) => edit(() => {
          const a = ta.selectionStart;
          const before = ta.value.slice(0, a);
          const gap = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
          ta.setRangeText(`${gap}${text}\n`, a, ta.selectionEnd, 'end');
        });
        const tool = (label, text, fn) => h('button', { type: 'button', class: 'md__tool', title: label, 'aria-label': label, onclick: fn }, text);
        const fileIn = h('input', { type: 'file', accept: 'image/*', hidden: true });
        const photoBtn = tool('Add a photo', 'Photo', () => fileIn.click());
        fileIn.addEventListener('change', async () => {
          const file = fileIn.files[0];
          fileIn.value = '';
          if (!file) return;
          photoBtn.disabled = true;
          toast('Uploading the photo…');
          try {
            insertBlock(`![Describe the photo here](${await backend.upload(file, 'blog', 1200, 'image/jpeg')})`);
            toast('Photo added. Replace "Describe the photo here" with what the photo shows.');
          } catch (e) { toast(friendly(e), 'error'); }
          finally { photoBtn.disabled = false; }
        });
        const tools = h('div', { class: 'md__tools', role: 'toolbar', 'aria-label': `Formatting (${lang === 'en' ? 'English' : 'Khmer'})` },
          tool('Heading', 'H2', () => prefixLines('## ')),
          tool('Smaller heading', 'H3', () => prefixLines('### ')),
          h('b', null, tool('Bold', 'B', () => wrapSel('**'))),
          h('i', null, tool('Italic', 'I', () => wrapSel('_'))),
          tool('Bulleted list', '• List', () => prefixLines('- ')),
          tool('Numbered list', '1. List', () => prefixLines((i) => `${i + 1}. `)),
          tool('Link', 'Link', () => {
            const url = (window.prompt('Address of the page to link to', 'https://') || '').trim();
            if (/^(https?:\/\/\S+\.\S+|mailto:\S+|tel:\S+)$/i.test(url)) wrapSel('[', `](${url})`, 'link text');
            else if (url && url !== 'https://') toast('A link starts with https://', 'error');
          }),
          tool('Note (a highlighted paragraph)', 'Note', () => prefixLines('> ')),
          tool('Table', 'Table', () => insertBlock('| Heading | Heading |\n| --- | --- |\n| Text | Text |')),
          photoBtn, fileIn);
        const previewBtn = h('button', { type: 'button', class: 'btn btn--soft btn--sm', 'aria-pressed': 'false' }, 'Preview');
        previewBtn.addEventListener('click', async () => {
          const show = preview.hidden;
          preview.hidden = !show;
          ta.hidden = show;
          tools.classList.toggle('is-off', show);
          previewBtn.textContent = show ? 'Back to writing' : 'Preview';
          previewBtn.setAttribute('aria-pressed', String(show));
          if (!show) { ta.focus(); return; }
          preview.replaceChildren(h('p', { class: 'boot' }, 'Loading…'));
          try {
            preview.replaceChildren(...(ta.value.trim() ? await renderMarkdown(ta.value) : [h('p', { class: 'muted' }, 'Nothing written yet.')]));
            preview.lang = lang;
          } catch (e) { preview.replaceChildren(h('p', { class: 'notice notice--error' }, friendly(e))); }
        });
        return { lang, el: h('div', { class: 'md', hidden: lang !== 'en' }, h('div', { class: 'md__bar' }, tools, previewBtn), ta, preview) };
      };
      const editors = ['en', 'km'].map(mdEditor);
      const tabs = editors.map((ed) => h('button', {
        type: 'button', role: 'tab', class: 'md-tab', 'aria-selected': String(ed.lang === 'en'),
        onclick: () => {
          editors.forEach((x) => { x.el.hidden = x !== ed; });
          tabs.forEach((t, i) => t.setAttribute('aria-selected', String(editors[i] === ed)));
        },
      }, ed.lang === 'en' ? 'English' : 'ខ្មែរ Khmer'));
      const bodyCard = h('fieldset', { class: 'group group--card' }, h('legend', null, 'Text'),
        h('p', { class: 'group__intro' }, 'Use the buttons for headings, bold, lists, links, notes and photos; "Preview" shows how it will look. Khmer is optional: with a Khmer title, summary and text the post also gets a Khmer page.'),
        h('div', { class: 'field field--wide' }, h('div', { class: 'md-tabs', role: 'tablist', 'aria-label': 'Language of the text' }, tabs), editors.map((ed) => ed.el)));

      const faqCard = part(f.obj({
        faq: f.list(null, f.obj({
          q: f.bi('Question', { required: true }),
          a: f.bi('Answer', { area: true, required: true }),
        }), { add: 'Add a question', title: (x) => x && x.q && x.q.en, untitled: 'New question', blank: { q: { en: '', km: '' }, a: { en: '', km: '' } }, empty: 'No questions. Optional: two to five questions readers ask, each with a short, direct answer.' }),
      }, { legend: 'Frequently asked questions', card: true, intro: 'Shown at the end of the post. Google can show them in its results.' }));

      // status, buttons and "is it live yet?"
      const statusLine = h('p', { class: 'post-status' });
      const liveNote = h('p', { class: 'notice', hidden: true });
      const bar = h('div', { class: 'savebar is-dirty post-bar' });
      const back = () => {
        if (dirty && !window.confirm('You have changes that are not saved. Leave this post and lose them?')) return;
        dirty = false;
        showList();
      };
      const watchLive = (since) => {
        clearTimeout(watchTimer);
        const url = `../blog/${p.slug}/`;
        liveNote.hidden = false;
        liveNote.replaceChildren('Publishing… the post goes live in about 2 minutes. You can keep working.');
        let tries = 0;
        const look = async () => {
          if (!box.isConnected) return;
          tries += 1;
          try {
            const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
            const changed = Date.parse(res.headers.get('last-modified') || '');
            if (res.ok && (Number.isNaN(changed) || changed >= since - 60000)) {
              liveNote.replaceChildren(h('b', { class: 'pub-ok' }, 'Live. '), h('a', { href: url, target: '_blank', rel: 'noopener' }, 'View the post ↗'));
              return;
            }
          } catch (e) { /* offline for a moment */ }
          if (tries < 36) watchTimer = setTimeout(look, 10000);
          else liveNote.replaceChildren('Not live after 6 minutes. An owner can see what GitHub answered under Publishing.');
        };
        watchTimer = setTimeout(look, 15000);
      };
      const save = async (status) => {
        p.slug = slugInput.value.trim();
        // the same clean-up the website applies: trimmed text, empty questions dropped
        const doc = CMS.postDoc(CMS.normalizePost({ doc: CMS.postDoc(p) }));
        const missing = [];
        if (!doc.title.en) missing.push('an English title');
        if (!CMS.SLUG.test(p.slug)) missing.push('an address made of lowercase letters, numbers and dashes');
        if (status === 'published') {
          if (!doc.summary.en) missing.push('an English summary');
          if (!doc.body.en) missing.push('the English text');
          if (doc.cover && !doc.coverAlt.en) missing.push('what the cover photo shows');
          if (/!\[(\s*|Describe the photo here)\]\(/.test(`${doc.body.en}\n${doc.body.km}`)) missing.push('a description for each photo in the text (between the square brackets)');
          if (doc.body.km && !(doc.title.km && doc.summary.km)) missing.push('a Khmer title and summary (or remove the Khmer text)');
        }
        if (missing.length) { toast(`First add ${missing.join(', ')}.`, 'error'); return; }
        if (status === 'published' && !box.reportValidity()) { toast('Please fill in the highlighted box first.', 'error'); return; }
        const today = ppToday();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || (status === 'published' && p.status !== 'published' && !dateTouched && p.date < today)) p.date = today;
        // the same day keeps its time; today means now; another day starts at midnight in Phnom Penh
        const publishedAt = ppDay(p.publishedAt) === p.date ? p.publishedAt
          : p.date === today ? new Date().toISOString() : new Date(`${p.date}T00:00:00+07:00`).toISOString();
        const wasLive = p.status === 'published';
        bar.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        const since = Date.now();
        try {
          const saved = CMS.normalizePost(await backend.savePost({ id: p.id || undefined, slug: p.slug, status, published_at: publishedAt, doc }));
          // only the stored facts change here: the text boxes keep writing into p's own title, body… objects
          ['id', 'slug', 'status', 'publishedAt', 'updatedAt', 'updatedBy'].forEach((k) => { p[k] = saved[k]; });
          p.date = ppDay(saved.publishedAt);
          detailsCard.querySelector('input[type=date]').value = p.date;
          dateTouched = false;
          if (status === 'published') slugAuto = false;   // a draft's address keeps following its title
          dirty = false;
          const later = p.date > ppToday();
          toast(!LIVE ? 'Saved in this browser (demo mode).'
            : status === 'draft' ? (wasLive ? 'Unpublished. The post leaves the website in about 2 minutes.' : 'Draft saved. Visitors do not see it.')
              : later ? `Scheduled. The post appears on ${fmtDay(p.date)}.`
                : wasLive ? 'Saved. The post updates in about 2 minutes.' : 'Published. The post goes live in about 2 minutes.');
          if (LIVE && status === 'published' && !later) watchLive(since); else { clearTimeout(watchTimer); liveNote.hidden = true; }
        } catch (e) { toast(`Not saved. ${friendly(e)}`, 'error'); }
        paint();
      };
      const remove = async () => {
        if (!window.confirm(`Delete "${p.title.en || 'this post'}"?${p.status === 'published' ? ' It leaves the website in about 2 minutes.' : ''}${LIVE ? ' The database keeps a copy in its history.' : ''}`)) return;
        try { await backend.deletePost(p.id); dirty = false; toast('Post deleted.'); showList(); }
        catch (e) { toast(friendly(e), 'error'); }
      };
      const paint = () => {
        const [state, cls] = postState(p);
        const live = p.id && p.status === 'published' && p.date <= ppToday();
        statusLine.replaceChildren(...[h('b', { class: p.id ? cls : 'muted' }, p.id ? state : 'New post, not saved yet'),
          p.updatedAt && h('span', { class: 'muted' }, ` · last changed ${fmtDay(ppDay(p.updatedAt))}${p.updatedBy ? ` by ${p.updatedBy}` : ''}`),
          live && LIVE && h('a', { class: 'post-view', href: `../blog/${p.slug}/`, target: '_blank', rel: 'noopener' }, 'View post ↗')].filter(Boolean));
        slugHelp.textContent = p.id && p.status === 'published'
          ? 'Changing the address of a published post breaks links people have already shared.'
          : slugAuto ? 'Made from the English title. Lowercase letters, numbers and dashes only.' : 'Lowercase letters, numbers and dashes only.';
        bar.replaceChildren(
          h('span', { class: 'savebar__status' }, p.status === 'published' ? 'Saving updates the published post.' : 'Visitors see the post once you publish it.'),
          p.id && button('Delete', remove, 'btn btn--plain btn--danger'),
          p.status === 'published' ? button('Unpublish', () => save('draft'), 'btn btn--plain') : button('Save draft', () => save('draft'), 'btn btn--plain'),
          button(p.status === 'published' ? 'Save changes' : 'Publish', () => save('published'), 'btn btn--primary'));
      };
      paint();
      dirty = false;
      box.replaceChildren(
        h('div', { class: 'post-head' }, button('← All posts', back, 'btn btn--plain btn--sm'), h('h2', null, existing ? 'Edit post' : 'New post')),
        statusLine, liveNote, titleCard, detailsCard, coverCard, bodyCard, faqCard, bar);
      autosizeAll(box);
      top();
      if (!existing) titleEn.focus();
    };

    showList();
  };

  /* ---------------- "Publishing" ---------------- */
  const PUBLISH_RESULT = (r) => {
    if (r.skipped) return ['Not sent', 'muted', r.skipped];
    if (r.waiting) return ['Waiting for GitHub…', 'muted'];
    if (r.status_code === 204) return ['GitHub started the publish', 'pub-ok'];
    if (r.status_code === 401) return ['GitHub refused the token', 'pub-error', 'The token is wrong or has expired. Make a new one and replace github_publish_token in Supabase Vault (CMS-SETUP.md).'];
    if (r.status_code === 403 || r.status_code === 404) return ['GitHub refused the request', 'pub-error', 'Check that the token is for this repository with Actions "Read and write", and that github_publish_repo names it.'];
    if (r.status_code === 422) return ['GitHub could not start the publish', 'pub-error', 'The publish workflow (.github/workflows/publish.yml) or the main branch is missing in the repository.'];
    if (r.timed_out || r.error_msg) return ['Could not reach GitHub', 'pub-error', r.error_msg || 'No answer in 10 seconds. The daily rebuild will catch up.'];
    if (r.status_code) return [`GitHub answered ${r.status_code}`, 'pub-error', r.answer || ''];
    return ['Sent', 'muted', 'GitHub\'s answer is only kept for 6 hours.'];
  };

  const drawPublishing = (box) => {
    const when = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const statusBox = h('div', null, h('p', { class: 'boot' }, 'Loading…'));
    const logBox = h('div');
    const nowBtn = button('Rebuild the website now', async () => {
      nowBtn.disabled = true;
      try {
        const id = await backend.publishNow();
        toast(id ? 'GitHub was asked to publish. The pages update in about 2 minutes.' : 'Nothing was sent: automatic publishing is not set up yet.', id ? 'ok' : 'error');
      } catch (e) { toast(friendly(e), 'error'); }
      nowBtn.disabled = false;
      refresh();
    }, 'btn btn--primary');

    let timer;
    let looks = 0;
    const refresh = async (again) => {
      clearTimeout(timer);
      looks = again ? looks + 1 : 0;
      let st;
      try { st = await backend.publishStatus(); }
      catch (e) { statusBox.replaceChildren(h('p', { class: 'notice notice--error' }, friendly(e))); return; }
      const runs = st.repo ? `https://github.com/${st.repo}/actions/workflows/publish.yml` : null;
      statusBox.replaceChildren(
        st.demo ? h('p', { class: 'notice notice--demo' }, 'Demo mode: nothing is published. With Supabase connected this page shows each publish and its result.')
          : st.missing ? h('p', { class: 'notice notice--error' }, 'Automatic publishing is not installed: run supabase/publish.sql in the Supabase SQL Editor (CMS-SETUP.md, "Automatic publishing").')
            : st.configured ? h('p', { class: 'notice' }, `On: every save asks GitHub (${st.repo}) to publish. There is also a rebuild every morning at 05:00.`)
              : h('p', { class: 'notice notice--error' }, 'Not set up yet: saving works and visitors see your changes, but the pages Google reads only update at the 05:00 daily rebuild. Add the GitHub token in Supabase Vault (CMS-SETUP.md, "Automatic publishing").'),
        h('p', { class: 'pub-actions' }, nowBtn, runs && h('a', { class: 'btn btn--plain', href: runs, target: '_blank', rel: 'noopener' }, 'See the publish runs on GitHub ↗')));
      nowBtn.disabled = !!(st.demo || st.missing);
      logBox.replaceChildren(st.recent && st.recent.length
        ? h('div', { class: 'pub-scroll' }, h('table', { class: 'table pub-log' },
          h('thead', null, h('tr', null, h('th', null, 'When'), h('th', null, 'Who'), h('th', null, 'Why'), h('th', null, 'Result'))),
          h('tbody', null, st.recent.map((r) => {
            const [label, cls, detail] = PUBLISH_RESULT(r);
            return h('tr', null, h('td', null, when(r.requested_at)), h('td', null, r.requested_by || ''), h('td', null, r.reason),
              h('td', null, h('b', { class: cls }, label), detail && h('div', { class: 'muted pub-detail' }, detail)));
          }))))
        : h('p', { class: 'muted' }, 'Nothing has been sent yet.'));
      // GitHub answers within seconds: look again for up to a minute while a request is waiting and this page is open
      if ((st.recent || []).some((r) => r.waiting) && looks < 20) timer = setTimeout(() => { if (box.isConnected) refresh(true); }, 3000);
    };

    box.append(
      h('fieldset', { class: 'group group--card' }, h('legend', null, 'Automatic publishing'), statusBox),
      h('fieldset', { class: 'group group--card' }, h('legend', null, 'Recent requests'), logBox));
    refresh();
  };

  /* ---------------- "Staff logins" ---------------- */
  const drawStaff = async (box) => {
    const listBox = h('div', { class: 'staff' }, h('p', { class: 'boot' }, 'Loading…'));
    const refresh = async () => {
      try {
        const people = await backend.staff();
        listBox.replaceChildren(h('table', { class: 'table' },
          h('thead', null, h('tr', null, h('th', null, 'Email'), h('th', null, 'Role'), h('th', null, 'Added'), h('th', null, ''))),
          h('tbody', null, people.map((p) => h('tr', null,
            h('td', null, p.email),
            h('td', null, p.role === 'owner' ? 'Owner' : 'Editor'),
            h('td', null, new Date(p.added_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })),
            h('td', null, p.email.toLowerCase() === String(user.email).toLowerCase() ? h('span', { class: 'muted' }, 'You') : button('Remove', async () => {
              if (!window.confirm(`Remove ${p.email} from the staff list? They will no longer be able to edit the website.`)) return;
              try { await backend.removeStaff(p.email); toast(`${p.email} removed.`); refresh(); } catch (e) { toast(friendly(e), 'error'); }
            }, 'btn btn--plain btn--sm')))))));
      } catch (e) { listBox.replaceChildren(h('p', { class: 'notice notice--error' }, friendly(e))); }
    };

    const email = h('input', { type: 'email', required: true, placeholder: 'name@example.com', 'aria-label': 'Email of the new staff member' });
    const role = h('select', { 'aria-label': 'Role' }, h('option', { value: 'editor' }, 'Editor — can edit content'), h('option', { value: 'owner' }, 'Owner — can also manage staff'));
    const addForm = h('form', { class: 'staff-add', onsubmit: async (e) => {
      e.preventDefault();
      const btn = addForm.querySelector('button');
      btn.disabled = true;
      try { await backend.addStaff(email.value.trim(), role.value); toast(`${email.value.trim()} can now edit the website.`); email.value = ''; refresh(); }
      catch (err) { toast(friendly(err), 'error'); }
      finally { btn.disabled = false; }
    } }, email, role, h('button', { type: 'submit', class: 'btn btn--primary btn--sm' }, 'Add to staff list'));

    box.append(
      h('fieldset', { class: 'group group--card' }, h('legend', null, 'People who can edit'), listBox),
      h('fieldset', { class: 'group group--card' }, h('legend', null, 'Add someone'),
        h('ol', { class: 'steps' },
          h('li', null, 'In the Supabase dashboard open Authentication → Users → Add user. Enter their email and a password, and tick "Auto Confirm User".'),
          h('li', null, 'Come back here, enter the same email and press "Add to staff list".'),
          h('li', null, 'Send them the address of this page, their email and the password. They can change the password after signing in.')),
        addForm));
    refresh();
  };

  /* ---------------- Screens ---------------- */
  const LOGO = () => h('img', { class: 'logo', src: '../assets/logo-nav.png', alt: 'WingMaker', width: 150, height: 23 });

  const viewLogin = (message) => {
    const error = h('p', { class: 'login__error', role: 'alert' }, message || '');
    const email = h('input', { type: 'email', required: true, autocomplete: 'username', placeholder: 'you@example.com' });
    const password = h('input', { type: 'password', required: true, autocomplete: 'current-password' });
    const submit = h('button', { type: 'submit', class: 'btn btn--primary btn--block' }, LIVE ? 'Sign in' : 'Open the editor');
    const form = h('form', { class: 'login__card', onsubmit: async (e) => {
      e.preventDefault();
      submit.disabled = true;
      error.textContent = '';
      try { user = await backend.signIn(email.value.trim(), password.value); await enter(); }
      catch (err) { error.textContent = friendly(err); submit.disabled = false; }
    } },
      LOGO(),
      h('h1', null, LIVE ? 'Staff sign in' : 'Website editor — demo'),
      LIVE
        ? [h('p', { class: 'login__lead' }, 'Sign in to update the WingMaker Cambodia website.'),
          h('label', { class: 'field' }, h('span', { class: 'field__label' }, 'Email'), email),
          h('label', { class: 'field' }, h('span', { class: 'field__label' }, 'Password'), password)]
        : h('p', { class: 'notice' }, 'The CMS is not connected to Supabase yet, so there is no login. You can try every screen; changes are kept in this browser only and visitors do not see them.'),
      error, submit,
      LIVE && h('p', { class: 'login__foot' }, 'Forgot your password? Ask the site owner to reset it.'));
    app.replaceChildren(h('div', { class: 'login' }, form));
    (LIVE ? email : submit).focus();
  };

  const viewNotStaff = () => {
    app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'login__card' },
      LOGO(),
      h('h1', null, 'Not on the staff list'),
      h('p', { class: 'login__lead' }, `You are signed in as ${user.email}, but this account has not been given access to the website editor. Ask the site owner to add you under "Staff logins".`),
      button('Sign out', async () => { await backend.signOut(); user = null; viewLogin(); }, 'btn btn--primary btn--block'))));
  };

  const passwordDialog = () => {
    const pw = h('input', { type: 'password', required: true, minlength: 8, autocomplete: 'new-password' });
    const again = h('input', { type: 'password', required: true, minlength: 8, autocomplete: 'new-password' });
    const error = h('p', { class: 'login__error', role: 'alert' });
    const dlg = h('dialog', { class: 'dialog' }, h('form', { method: 'dialog', onsubmit: async (e) => {
      e.preventDefault();
      if (pw.value !== again.value) { error.textContent = 'The two passwords do not match.'; return; }
      try { await backend.changePassword(pw.value); dlg.close(); toast('Password changed.'); }
      catch (err) { error.textContent = friendly(err); }
    } },
      h('h2', null, 'Change your password'),
      h('label', { class: 'field' }, h('span', { class: 'field__label' }, 'New password (8 characters or more)'), pw),
      h('label', { class: 'field' }, h('span', { class: 'field__label' }, 'New password again'), again),
      error,
      h('div', { class: 'dialog__actions' }, button('Cancel', () => dlg.close(), 'btn btn--plain'), h('button', { type: 'submit', class: 'btn btn--primary' }, 'Change password'))));
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  };

  const viewShell = () => {
    const sections = SECTIONS.filter((s) => (!s.ownerOnly || user.role === 'owner') && (!s.liveOnly || LIVE));
    let current = null;

    const title = h('h1');
    const intro = h('p', { class: 'main__intro' });
    const savedLine = h('p', { class: 'main__saved' });
    const form = h('form', { class: 'form', onsubmit: (e) => e.preventDefault() });
    // a required field inside a closed card: open the card so the browser can point at it
    form.addEventListener('invalid', (e) => { for (let d = e.target.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; }, true);

    const status = h('span', { class: 'savebar__status' });
    const discardBtn = button('Discard changes', () => { if (window.confirm('Throw away the changes you have not saved?')) open(current.id, true); }, 'btn btn--plain');
    const saveBtn = button('Save changes', () => save(), 'btn btn--primary');
    const bar = h('div', { class: 'savebar' }, status, discardBtn, saveBtn);
    const syncBar = () => {
      bar.classList.toggle('is-dirty', dirty);
      status.textContent = dirty ? 'You have changes that are not saved yet.' : 'Everything is saved.';
      discardBtn.disabled = saveBtn.disabled = !dirty;
    };
    touch = () => { if (!dirty) { dirty = true; syncBar(); } };

    const navButtons = new Map();
    const nav = h('nav', { class: 'side__nav', 'aria-label': 'Sections' }, sections.map((s) => {
      const b = button(s.label, () => open(s.id), 'side__link');
      navButtons.set(s.id, b);
      return b;
    }));

    const showSaved = () => {
      const times = current.docs.map((k) => meta[k]).filter((m) => m && m.at).sort((a, b) => (a.at < b.at ? 1 : -1));
      savedLine.textContent = times.length
        ? `Last saved ${new Date(times[0].at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}${times[0].by ? ` by ${times[0].by}` : ''}.`
        : (current.docs.length && !current.docs.some((k) => k in savedDocs) ? 'Showing the original website content — nothing has been saved here yet.' : '');
    };

    const open = (id, force) => {
      const next = sections.find((s) => s.id === id) || sections[0];
      if (!force && dirty && next !== current && !window.confirm('You have changes that are not saved. Leave this section and lose them?')) return;
      current = next;
      // every visit starts from what is stored
      current.docs.forEach((k) => { state[k] = clone(CMS.normalizeDoc(k, k in savedDocs ? savedDocs[k] : undefined)); });
      dirty = false;
      navButtons.forEach((b, key) => { if (key === current.id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      title.textContent = current.label;
      intro.textContent = current.intro || '';
      showSaved();
      form.replaceChildren();
      if (current.custom) current.custom(form); else form.append(draw(current.schema, () => state, () => {}));
      bar.hidden = !current.docs.length;
      syncBar();
      autosizeAll(form);
      main.scrollTop = 0;
      window.scrollTo(0, 0);
      try { history.replaceState(null, '', `#${current.id}`); } catch (e) { /* file:// */ }
    };

    const save = async () => {
      if (!form.reportValidity()) { toast('Please fill in the highlighted box first.', 'error'); return; }
      const problem = current.check && current.check();
      if (problem) { toast(problem, 'error'); return; }
      const docs = {};
      current.docs.forEach((k) => { docs[k] = CMS.normalizeDoc(k, state[k]); });
      saveBtn.disabled = true;
      status.textContent = 'Saving…';
      try {
        await backend.save(docs);
        Object.assign(savedDocs, clone(docs));
        const now = new Date().toISOString();
        current.docs.forEach((k) => { meta[k] = { at: now, by: LIVE ? user.email : '' }; });
        if (backend.refreshSiteCopy) await backend.refreshSiteCopy();
        open(current.id, true);
        toast(LIVE ? 'Saved. The website now shows your changes.' : 'Saved in this browser (demo mode).');
      } catch (e) {
        syncBar();
        toast(`Not saved. ${friendly(e)}`, 'error');
      }
    };

    const main = h('main', { class: 'main' },
      !LIVE && h('p', { class: 'notice notice--demo' }, h('b', null, 'Demo mode. '), 'Supabase is not connected yet, so changes are kept in this browser only. Open the website in this same browser to preview them.'),
      h('header', { class: 'main__head' }, title, intro, savedLine),
      form, bar);

    app.replaceChildren(h('div', { class: 'shell' },
      h('aside', { class: 'side' },
        h('div', { class: 'side__brand' }, LOGO(), h('span', null, 'Website editor')),
        nav,
        h('div', { class: 'side__foot' },
          h('p', { class: 'side__user', title: user.email }, user.email),
          h('a', { class: 'side__action', href: '../', target: '_blank', rel: 'noopener' }, 'View website ↗'),
          LIVE && button('Change password', passwordDialog, 'side__action'),
          button(LIVE ? 'Sign out' : 'Leave demo', async () => {
            if (dirty && !window.confirm('You have changes that are not saved. Sign out and lose them?')) return;
            await backend.signOut();
            dirty = false;
            user = null;
            viewLogin();
          }, 'side__action'))),
      main));

    window.onbeforeunload = () => (dirty ? 'You have changes that are not saved.' : undefined);
    open((location.hash || '').slice(1));
  };

  // after signing in: check access, load the content, show the editor
  const enter = async () => {
    if (!user.role) { viewNotStaff(); return; }
    const loaded = await backend.load();
    savedDocs = loaded.docs;
    meta = loaded.meta;
    viewShell();
  };

  (async () => {
    try {
      user = await backend.init();
      if (user) await enter(); else viewLogin();
    } catch (e) {
      user = null;
      viewLogin(friendly(e));
    }
  })();
})();
