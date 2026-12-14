/* WingMaker Cambodia — interactions
   Runs once cms.js has put the page content in place (window.CMS_READY),
   then un-hides the page (index.html hides it with html.cms-wait while CMS content loads). */
((start) => {
  const run = () => { try { start(); } finally { document.documentElement.classList.remove('cms-wait'); } };
  (window.CMS_READY || Promise.resolve()).then(run, run);
})(() => {
  document.documentElement.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- Site content ----------------
     Saved by staff in the CMS (/admin) and prepared by cms.js;
     content-defaults.js is what shows until something is saved. */
  const CONTENT = window.SITE_CONTENT || window.SITE_DEFAULTS || {};
  const CFG = CONTENT.settings || {};
  const CONTACT = CONTENT.contact || {};
  const TELEGRAM = CONTACT.telegram || 'https://t.me/wingmakerkh';
  const MESSENGER = CONTACT.messenger || 'https://m.me/wingmakercambodia';
  const TEL = `tel:${(CONTACT.phone || '+855964416322').replace(/[^\d+]/g, '')}`;
  const STATUS = { offline: 'open', online: 'open', ...(CFG.programs || {}) }; // 'open' | 'coming-soon' | 'hidden'
  const FORMS = CFG.enrollForms || {};

  /* ---------------- Language: English / Khmer (i18n.js) ---------------- */
  const I18N = window.I18N || { km: {}, ui: {} };
  // English lives in the HTML; remember it before anything rewrites the text
  const i18nEls = [...document.querySelectorAll('[data-i18n]')].map((el) => ({ el, key: el.dataset.i18n, en: el.innerHTML }));
  // pages written by the publish step are one language each (/ and /km/); the hand-written page switches in place
  const BUILT = document.documentElement.hasAttribute('data-built');
  let lang = 'en';
  if (BUILT) {
    lang = document.documentElement.lang === 'km' ? 'km' : 'en';
  } else {
    try { if (localStorage.getItem('wm-lang') === 'km') lang = 'km'; } catch (e) { /* storage blocked */ }
    const qLang = new URLSearchParams(location.search).get('lang'); // ?lang=km links straight to Khmer
    if (qLang === 'km' || qLang === 'en') lang = qLang;
  }
  const ui = () => (I18N.ui && (I18N.ui[lang] || I18N.ui.en)) || {};
  const langHooks = []; // sections that rebuild their own text on a language change

  // the language-dependent parts are drawn by cms.js (shared with the publish step)
  const P = window.CMS.page;
  const ASSET_ROOT = document.documentElement.dataset.root || ''; // '../' on the Khmer page (km/index.html)

  const applyText = () => {
    document.documentElement.lang = lang;
    i18nEls.forEach(({ el, key, en }) => {
      const v = lang === 'km' ? I18N.km[key] : en;
      if (v == null) return;
      el.innerHTML = v;
      if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim());
    });
    const h1 = document.querySelector('.hero__title');
    if (h1) h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
  };

  // next intake: date, days, time, duration come from the site settings
  const renderIntake = () => P.renderIntake(CONTENT, lang);

  if (lang !== 'en') applyText();
  renderIntake();

  /* ---------------- Nav ---------------- */
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  const bubble = links.querySelector('.nav__bubble');
  const navLinks = [...links.querySelectorAll('.nav__link')];
  const mqMobile = window.matchMedia('(max-width: 1120px)');
  let menuOpen = false;

  // scroll: solid pill once scrolled, progress line, hide on scroll down / show on scroll up
  let lastY = window.scrollY;
  let ticking = false;
  const updateOnScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('is-scrolled', y > 12);
    nav.style.setProperty('--progress', max > 0 ? (y / max).toFixed(4) : 0);
    const delta = y - lastY;
    const keepVisible = menuOpen || y < 200 || nav.contains(document.activeElement);
    if (keepVisible || delta < 0) nav.classList.remove('is-hidden');
    else if (delta > 8) nav.classList.add('is-hidden');
    if (Math.abs(delta) > 8 || keepVisible) lastY = y;
  };
  updateOnScroll();
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateOnScroll); }
  }, { passive: true });
  nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));

  // sliding highlight (desktop)
  let activeLink = null;
  const moveBubble = (link) => {
    if (!link || mqMobile.matches) { bubble.classList.remove('is-on'); return; }
    bubble.style.setProperty('--bx', `${link.offsetLeft}px`);
    bubble.style.setProperty('--bw', `${link.offsetWidth}px`);
    bubble.classList.add('is-on');
  };
  navLinks.forEach((l) => {
    l.addEventListener('mouseenter', () => moveBubble(l));
    l.addEventListener('focus', () => moveBubble(l));
  });
  links.addEventListener('mouseleave', () => moveBubble(activeLink));
  links.addEventListener('focusout', (e) => { if (!links.contains(e.relatedTarget)) moveBubble(activeLink); });

  // scroll-spy: mark the section currently in the middle of the viewport
  const setActive = (id) => {
    activeLink = navLinks.find((l) => l.getAttribute('href') === `#${id}`) || null;
    navLinks.forEach((l) => {
      const on = l === activeLink;
      l.classList.toggle('is-active', on);
      if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
    if (!links.matches(':hover')) moveBubble(activeLink);
  };
  const spyTargets = ['top', 'why', 'program', 'team', 'activity', 'recruitment', 'partners', 'consult', 'contact']
    .map((id) => document.getElementById(id)).filter(Boolean);
  const spyIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  spyTargets.forEach((el) => spyIO.observe(el));
  window.addEventListener('resize', () => moveBubble(activeLink));
  if (document.fonts) document.fonts.ready.then(() => moveBubble(activeLink));

  // mobile menu sheet: focus trap, scroll lock, inert when closed
  const syncInert = () => {
    const hide = mqMobile.matches && !menuOpen;
    if (hide) links.setAttribute('inert', ''); else links.removeAttribute('inert');
  };
  const setMenu = (open, { restoreFocus = true } = {}) => {
    menuOpen = open;
    links.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    syncInert();
    if (open) { nav.classList.remove('is-hidden'); navLinks[0]?.focus({ preventScroll: true }); }
    else if (restoreFocus && links.contains(document.activeElement)) toggle.focus();
  };
  toggle.addEventListener('click', () => setMenu(!menuOpen));
  links.addEventListener('click', (e) => { if (menuOpen && e.target.closest('a')) setMenu(false, { restoreFocus: false }); });
  document.addEventListener('keydown', (e) => {
    if (!menuOpen) return;
    if (e.key === 'Escape') { setMenu(false); toggle.focus(); return; }
    if (e.key !== 'Tab') return;
    // cycle through toggle + menu links in visual order, never leaving the sheet
    const focusables = [toggle, ...links.querySelectorAll('a'), ...document.querySelectorAll('.lang [data-lang]')];
    const i = focusables.indexOf(document.activeElement);
    e.preventDefault();
    focusables[(i + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length].focus();
  });
  mqMobile.addEventListener('change', () => { if (!mqMobile.matches && menuOpen) setMenu(false); syncInert(); moveBubble(activeLink); });
  syncInert();

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------------- Headline character roll ---------------- */
  let delay = 0.15;
  // per-character roll would break Khmer glyph shaping, so the Khmer headline just fades in
  (lang === 'en' ? document.querySelectorAll('[data-roll]') : []).forEach((line) => {
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          // wrap each word so lines only break between words, never mid-word
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); delay += 0.035; return; }
            const word = document.createElement('span');
            word.className = 'word';
            word.setAttribute('aria-hidden', 'true');
            for (const c of part) {
              const s = document.createElement('span');
              s.className = 'ch';
              s.textContent = c;
              s.style.animationDelay = `${delay.toFixed(2)}s`;
              delay += 0.035;
              word.appendChild(s);
            }
            frag.appendChild(word);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(line);
    delay += 0.12;
  });

  /* ---------------- Enrollment forms (Google Forms) ----------------
     Form links come from the site settings (enrollForms). While a link is empty,
     the popup offers Telegram / WhatsApp / phone instead. */
  const WA_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M12 2C6.5 2 2 6.2 2 11.5c0 2.9 1.3 5.4 3.4 7.1V22l3.1-1.7c.8.2 1.6.3 2.5.3 5.5 0 10-4.2 10-9.5S17.5 2 12 2zm1 12.7-2.5-2.7-4.9 2.7 5.4-5.7 2.6 2.7 4.8-2.7-5.4 5.7z"/></svg>';
  const TG_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M21.5 4.5 2.8 11.7c-.9.4-.9 1.6.1 1.9l4.6 1.4 1.8 5.6c.2.7 1.1.9 1.6.4l2.6-2.5 4.9 3.6c.6.4 1.4.1 1.6-.6L23 5.8c.2-.9-.7-1.6-1.5-1.3z"/></svg>';

  // the main "Enroll now" button points at the first open program; open programs link to their form (cms.js)
  P.renderEnrollLinks(CONTENT);

  const dialog = document.getElementById('enrollDialog');
  const dialogBody = document.getElementById('enrollBody');
  const dialogTitle = document.getElementById('enrollTitle');
  const toEmbed = (url) => {
    if (!/docs\.google\.com\/forms/.test(url)) return url;
    const u = new URL(url);
    u.searchParams.set('embedded', 'true');
    return u.toString();
  };
  let PROGRAMS = {}; // filled below; used here for the popup title
  const openEnroll = (key) => {
    if (!(key in STATUS) || STATUS[key] !== 'open') return false;
    const url = FORMS[key] || '';
    if (!dialog || typeof dialog.showModal !== 'function') {
      if (url) { window.open(url, '_blank', 'noopener'); return true; }
      return false;
    }
    const title = (PROGRAMS[key] && PROGRAMS[key][lang].title) || '';
    const t = ui();
    dialogTitle.textContent = title;
    if (url) {
      dialogBody.innerHTML =
        `<iframe class="enroll__frame" src="${esc(toEmbed(url))}" title="${esc(title)}" loading="lazy">Loading…</iframe>` +
        `<div class="enroll__bar"><span>${esc(t.dlgNotLoading)}</span><a href="${esc(url)}" target="_blank" rel="noopener">${esc(t.dlgOpenTab)}</a></div>`;
    } else {
      dialogBody.innerHTML =
        '<div class="enroll__empty">' +
        `<h3>${esc(t.dlgSoonTitle)}</h3><p>${esc(t.dlgSoonText)}</p>` +
        '<div class="enroll__actions">' +
        `<a class="btn btn--primary" href="${esc(TELEGRAM)}" target="_blank" rel="noopener">${TG_ICON}${esc(t.telegram)}</a>` +
        `<a class="btn btn--wa" href="${esc(MESSENGER)}" target="_blank" rel="noopener">${WA_ICON}${esc(t.whatsapp)}</a>` +
        `<a class="btn btn--navy" href="${esc(TEL)}">${esc(t.call)}</a>` +
        '</div></div>';
    }
    dialog.showModal();
    document.documentElement.classList.add('dialog-open');
    return true;
  };
  document.querySelectorAll('[data-enroll]').forEach((btn) => {
    btn.addEventListener('click', (e) => { if (openEnroll(btn.dataset.enroll)) e.preventDefault(); });
  });
  if (dialog) {
    dialog.querySelector('[data-enroll-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // backdrop click
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('dialog-open');
      dialogBody.replaceChildren();
    });
  }

  /* ---------------- Programs: format switcher ----------------
     Text for both programs, in English and Khmer, plus which programs show and
     whether they are open or "coming soon", all come from the site content. */
  Object.entries(CONTENT.programs || {}).forEach(([key, p]) => { PROGRAMS[key] = { en: P.programView(p, 'en'), km: P.programView(p, 'km') }; });

  // slide a pill under the active button of a segmented control
  const placePill = (pill, el) => {
    if (!pill || !el) return;
    pill.style.setProperty('--px', `${el.offsetLeft}px`);
    pill.style.setProperty('--pw', `${el.offsetWidth}px`);
  };

  const enrollBar = document.querySelector('[data-enroll-bar]');
  const pgm = document.querySelector('[data-pgm]');
  let currentSoon = false; // selected program is "coming soon": no enroll button, no sticky bar
  if (pgm) {
    const tablist = pgm.querySelector('[role="tablist"]');
    // cms.js hides the tabs of hidden programs, marks "coming soon" ones and selects the first open program
    const firstKey = P.renderPrograms(CONTENT, lang);
    const tabs = [...pgm.querySelectorAll('[role="tab"]')].filter((t) => !t.hidden);
    const pill = pgm.querySelector('.pgm__pill');
    const panel = pgm.querySelector('[role="tabpanel"]');
    let current = Math.max(0, tabs.findIndex((t) => t.dataset.format === firstKey));

    const flashTile = (dd) => {
      const tile = dd.parentElement;
      tile.classList.remove('is-changed');
      void tile.offsetWidth;
      tile.classList.add('is-changed');
    };
    const fill = (key, { flash = true } = {}) => {
      currentSoon = P.fillProgram(key, lang, CONTENT, flash ? flashTile : null);
      if (enrollBar) enrollBar.dispatchEvent(new Event('wm:sync'));
    };

    const select = (i, { focus = false } = {}) => {
      i = (i + tabs.length) % tabs.length;
      if (focus) tabs[i].focus();
      if (i === current) return;
      current = i;
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      panel.setAttribute('aria-labelledby', tabs[i].id);
      placePill(pill, tabs[i]);
      const key = tabs[i].dataset.format;
      if (reduceMotion) { fill(key); return; }
      pgm.classList.add('is-swapping');
      setTimeout(() => {
        fill(key);
        pgm.classList.remove('is-drawn');
        void pgm.offsetWidth; // replay the curriculum line + stagger
        pgm.classList.remove('is-swapping');
        pgm.classList.add('is-drawn');
      }, 200);
    };

    if (tabs.length) {
      currentSoon = P.programStatus(CONTENT)[firstKey] === 'coming-soon';
      langHooks.push(() => fill(tabs[current].dataset.format, { flash: false }));
    }
    tabs.forEach((t, i) => t.addEventListener('click', () => select(i)));
    tablist.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      select(current + step, { focus: true });
    });
    const syncPill = () => placePill(pill, tabs[current]);
    syncPill();
    window.addEventListener('resize', syncPill);
    if (document.fonts) document.fonts.ready.then(syncPill);

    // draw the curriculum journey once the panel scrolls into view
    const drawIO = new IntersectionObserver((entries) => {
      if (!entries.some((en) => en.isIntersecting)) return;
      pgm.classList.add('is-drawn');
      drawIO.disconnect();
    }, { threshold: 0.2 });
    drawIO.observe(panel);
  }

  /* ---------------- Mobile sticky enroll bar ---------------- */
  if (enrollBar && pgm && !pgm.hidden) {
    let inProgram = false;
    let ctaVisible = false;
    const sync = () => {
      const on = inProgram && !ctaVisible && !currentSoon && !(dialog && dialog.open);
      enrollBar.classList.toggle('is-on', on);
      if (on) { enrollBar.removeAttribute('inert'); enrollBar.removeAttribute('aria-hidden'); }
      else { enrollBar.setAttribute('inert', ''); enrollBar.setAttribute('aria-hidden', 'true'); }
    };
    enrollBar.addEventListener('wm:sync', sync);
    new IntersectionObserver(([en]) => { inProgram = en.isIntersecting; sync(); }, { rootMargin: '0px 0px -30% 0px' })
      .observe(document.getElementById('program'));
    new IntersectionObserver(([en]) => { ctaVisible = en.isIntersecting; sync(); })
      .observe(pgm.querySelector('.pgm__cta'));
    if (dialog) { dialog.addEventListener('close', sync); }
    document.querySelectorAll('[data-enroll]').forEach((b) => b.addEventListener('click', () => setTimeout(sync, 0)));
  }

  /* ---------------- Airline recruitment listings ----------------
     cms.js draws the list (CMS → "Airline jobs", or content-defaults.js); this adds the filters. */
  const jobsRoot = document.querySelector('[data-jobs-root]');
  if (jobsRoot) {
    P.renderJobs(CONTENT, lang);
    const emptyEl = jobsRoot.querySelector('[data-jobs-empty]');
    const relabelJobs = () => {
      const t = ui();
      jobsRoot.querySelectorAll('[data-ui]').forEach((el) => { el.textContent = t[el.dataset.ui]; });
      emptyEl.innerHTML = P.jobsEmptyHTML(lang, CONTENT);
    };

    // cursor-follow glow on live cards
    jobsRoot.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.job-card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });

    // filters
    const group = document.querySelector('.jobs-filter__group');
    const filterPill = group && group.querySelector('.jobs-filter__pill');
    const buttons = [...document.querySelectorAll('[data-filter]')];
    const countEl = document.querySelector('[data-jobs-count]');
    const items = [...jobsRoot.querySelectorAll('[data-region]')];
    let activeFilter = 'all';
    const apply = (f) => {
      let shown = 0;
      items.forEach((el) => {
        const match = f === 'all' || (f === 'live' ? el.hasAttribute('data-live') : el.dataset.region === f);
        el.hidden = !match;
        if (match) shown++;
      });
      jobsRoot.querySelectorAll('[data-group]').forEach((g) => {
        const visible = [...g.querySelectorAll('[data-region]')].filter((el) => !el.hidden).length;
        g.hidden = visible === 0;
        g.querySelector('[data-group-count]').textContent = visible;
      });
      jobsRoot.querySelector('[data-jobs-empty]').hidden = shown > 0;
      if (countEl) countEl.textContent = ui().count(shown);
    };
    const setFilter = (f, btn) => {
      if (f === activeFilter) return;
      activeFilter = f;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      placePill(filterPill, btn);
      if (document.startViewTransition && !reduceMotion) document.startViewTransition(() => apply(f));
      else apply(f);
    };
    buttons.forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.filter, b)));
    apply('all');
    langHooks.push(() => { relabelJobs(); apply(activeFilter); });
    const syncFilterPill = () => placePill(filterPill, buttons.find((b) => b.getAttribute('aria-pressed') === 'true'));
    syncFilterPill();
    window.addEventListener('resize', syncFilterPill);
    if (document.fonts) document.fonts.ready.then(syncFilterPill);
  }

  /* ---------------- Seats line under tuition (date from the site settings) ---------------- */
  const renderOffer = () => P.renderOffer(CONTENT, lang);
  renderOffer();

  /* ---------------- Language switch ---------------- */
  const langBtns = [...document.querySelectorAll('[data-lang]')];
  const setLang = (next) => {
    if (next === lang) return;
    lang = next;
    try { localStorage.setItem('wm-lang', next); } catch (e) { /* storage blocked */ }
    if (dialog && dialog.open) dialog.close();
    langBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    applyText();
    renderIntake();
    renderOffer();
    langHooks.forEach((fn) => fn());
    window.dispatchEvent(new Event('resize')); // re-measure nav bubble and switch pills for the new text widths
  };
  if (BUILT) {
    // the language links go to the other page: remember the choice and stay on the same section
    langBtns.forEach((a) => a.addEventListener('click', (e) => {
      try { localStorage.setItem('wm-lang', a.dataset.lang); } catch (err) { /* storage blocked */ }
      if (location.hash && a.href) { e.preventDefault(); location.href = a.href.split('#')[0] + location.hash; }
    }));
  } else {
    langBtns.forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
      b.addEventListener('click', () => setLang(b.dataset.lang));
    });
  }

  /* ---------------- Count-up stat ---------------- */
  const counters = document.querySelectorAll('[data-count]');
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = +el.dataset.count;
      if (reduceMotion) { el.textContent = target; countIO.unobserve(el); return; }
      const t0 = performance.now();
      const dur = 1400;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      countIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  counters.forEach((c) => countIO.observe(c));

  /* ---------------- Section intros (scroll reveal) ---------------- */
  const revealEls = [...document.querySelectorAll('[data-reveal]')];

  // headings inside a reveal: wrap each word so it can rise out of its own mask
  const splitWords = (el) => {
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) { splitWords(node); return; }
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const w = document.createElement('span');
        w.className = 'w';
        w.innerHTML = '<span></span>';
        w.firstChild.textContent = part;
        frag.appendChild(w);
      });
      node.replaceWith(frag);
    });
  };
  if (!reduceMotion) {
    document.querySelectorAll('[data-reveal] h2').forEach((h) => {
      if (!h.hasAttribute('aria-label')) h.setAttribute('aria-label', h.textContent.trim());
      splitWords(h);
      h.querySelectorAll('.w > span').forEach((s, i) => { s.style.setProperty('--wi', i); s.setAttribute('aria-hidden', 'true'); });
    });
  }

  revealEls.forEach((el) => {
    // stagger siblings that reveal together (cards in a row, passes, contact cards)
    const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
    const i = sibs.indexOf(el);
    if (sibs.length > 1 && i > 0) el.style.setProperty('--rd', `${Math.min(i, 4) * 0.11}s`);
    // cascade the children of a heading block / requirement list
    if (el.dataset.reveal === 'head') [...el.children].forEach((c, k) => c.style.setProperty('--ci', k));
    el.querySelectorAll('.reqs__list > li').forEach((li, k) => li.style.setProperty('--ci', k));
  });

  const finishReveal = (el) => {
    // once the intro has played, drop the reveal hooks so hover effects behave normally
    const rd = parseFloat(el.style.getPropertyValue('--rd')) || 0;
    setTimeout(() => { el.removeAttribute('data-reveal'); el.classList.remove('is-in'); }, 2400 + rd * 1000);
  };
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      revealIO.unobserve(entry.target);
      finishReveal(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach((el) => revealIO.observe(el));

  /* ---------------- Hero flight path: honour reduced motion ---------------- */
  const flightSvg = document.querySelector('.hero__flight');
  if (flightSvg && reduceMotion && flightSvg.pauseAnimations) flightSvg.pauseAnimations();

  /* ---------------- CTA mosaic: build columns that always overfill the banner ---------------- */
  const mosaic = document.querySelector('[data-mosaic]');
  if (mosaic) {
    const tilt = mosaic.querySelector('.mosaic__tilt');
    const POOL = ['angkor', 'crew-reflection', 'guest-speaker', 'crew-stairs', 'phnom-penh', 'meet-cofounder',
      'event-wall', 'partnership', 'workshop', 'flatlay', 'team-group', 'team-sein'];
    const COLS = 5;
    let builtN = 0;
    const buildMosaic = () => {
      const gap = parseFloat(getComputedStyle(tilt).getPropertyValue('--gap')) || 12;
      const H = tilt.offsetHeight;
      const S = (tilt.offsetWidth - gap * (COLS - 1)) / COLS;
      if (!H || !S) return;
      // one group must be at least as tall as the box so the track never runs dry mid-loop
      const n = Math.ceil(H / (S + gap)) + 1;
      if (n === builtN) return;
      builtN = n;
      const frag = document.createDocumentFragment();
      for (let c = 0; c < COLS; c++) {
        const col = document.createElement('div');
        col.className = 'mosaic__col';
        const track = document.createElement('div');
        track.className = 'mosaic__track';
        let groupHTML = '';
        for (let i = 0; i < n; i++) {
          const name = POOL[(c * 5 + i) % POOL.length];
          groupHTML += `<img src="${ASSET_ROOT}assets/${name}.webp" alt="" width="400" height="400" loading="lazy" decoding="async">`;
        }
        track.innerHTML = `<div class="mosaic__group">${groupHTML}</div><div class="mosaic__group">${groupHTML}</div>`;
        col.appendChild(track);
        frag.appendChild(col);
      }
      tilt.replaceChildren(frag);
    };
    buildMosaic();
    let mosaicTimer;
    new ResizeObserver(() => { clearTimeout(mosaicTimer); mosaicTimer = setTimeout(buildMosaic, 120); }).observe(mosaic);
  }

  /* ---------------- Meet the team: crew spotlight tabs ---------------- */
  const crew = document.querySelector('[data-crew]');
  if (crew && crew.querySelector('[role="tab"]')) {
    const tablist = crew.querySelector('[role="tablist"]');
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const indexEl = crew.querySelector('[data-crew-index]');
    const pad2 = (n) => String(n).padStart(2, '0');
    let current = Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
    let countRaf = 0;

    const countUp = (el) => {
      const target = +el.dataset.count;
      cancelAnimationFrame(countRaf);
      if (reduceMotion) { el.textContent = target; return; }
      const start = performance.now();
      const DUR = 900;
      const step = (now) => {
        const t = Math.min(1, (now - start) / DUR);
        el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
        if (t < 1) countRaf = requestAnimationFrame(step);
      };
      countRaf = requestAnimationFrame(step);
    };

    const select = (i, { focus = false } = {}) => {
      i = (i + tabs.length) % tabs.length;
      if (focus) tabs[i].focus();
      if (i === current) return;
      const prev = current;
      current = i;
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      panels[prev].hidden = true;
      panels[prev].classList.remove('is-entering');
      const p = panels[i];
      p.hidden = false;
      p.classList.remove('is-entering');
      void p.offsetWidth; // restart the entrance animation
      p.classList.add('is-entering');
      const badge = p.querySelector('[data-count]');
      if (badge) countUp(badge);
      if (indexEl) indexEl.textContent = pad2(i + 1);
      // keep the active tab visible in the scrollable mobile strip
      if (tablist.scrollWidth > tablist.clientWidth) {
        tabs[i].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
      }
    };

    tabs.forEach((t, i) => t.addEventListener('click', () => select(i)));
    tablist.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      let next = null;
      if (e.key in keys) next = current + keys[e.key];
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next === null) return;
      e.preventDefault();
      select(next, { focus: true });
    });
    crew.querySelector('[data-crew-prev]')?.addEventListener('click', () => select(current - 1));
    crew.querySelector('[data-crew-next]')?.addEventListener('click', () => select(current + 1));

    // first badge counts up when the section scrolls in; warm the portrait cache for instant swaps
    const crewIO = new IntersectionObserver((entries) => {
      if (!entries.some((en) => en.isIntersecting)) return;
      crewIO.disconnect();
      panels.forEach((p) => { const img = p.querySelector('img'); if (img) img.loading = 'eager'; });
      const badge = panels[current].querySelector('[data-count]');
      if (badge) countUp(badge);
    }, { threshold: 0.25 });
    crewIO.observe(crew);
  }
});
