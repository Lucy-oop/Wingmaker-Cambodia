/* WingMaker Cambodia — interactions */
(() => {
  document.documentElement.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Nav ---------------- */
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  const bubble = links.querySelector('.nav__bubble');
  const navLinks = [...links.querySelectorAll('.nav__link')];
  const mqMobile = window.matchMedia('(max-width: 960px)');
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
  const spyTargets = ['top', 'why', 'program', 'team', 'recruitment', 'consult', 'contact']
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
    const focusables = [toggle, ...links.querySelectorAll('a')];
    const i = focusables.indexOf(document.activeElement);
    e.preventDefault();
    focusables[(i + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length].focus();
  });
  mqMobile.addEventListener('change', () => { if (!mqMobile.matches && menuOpen) setMenu(false); syncInert(); moveBubble(activeLink); });
  syncInert();

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------------- Headline character roll ---------------- */
  let delay = 0.15;
  document.querySelectorAll('[data-roll]').forEach((line) => {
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
     Paste the client's Google Form links here. Either the full
     "https://docs.google.com/forms/d/e/…/viewform" link or a forms.gle short link works.
     While a link is empty, the popup offers Telegram / phone instead. */
  const ENROLL_FORMS = {
    online:  { title: 'Online Cabin Crew Preparation Program', url: '' },
    offline: { title: 'Offline Cabin Crew Preparation Program', url: '' },
  };

  const dialog = document.getElementById('enrollDialog');
  const dialogBody = document.getElementById('enrollBody');
  const dialogTitle = document.getElementById('enrollTitle');
  const toEmbed = (url) => {
    if (!/docs\.google\.com\/forms/.test(url)) return url;
    const u = new URL(url);
    u.searchParams.set('embedded', 'true');
    return u.toString();
  };
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const openEnroll = (key) => {
    const form = ENROLL_FORMS[key];
    if (!form) return false;
    if (!dialog || typeof dialog.showModal !== 'function') {
      if (form.url) { window.open(form.url, '_blank', 'noopener'); return true; }
      return false;
    }
    dialogTitle.textContent = form.title;
    if (form.url) {
      dialogBody.innerHTML =
        `<iframe class="enroll__frame" src="${esc(toEmbed(form.url))}" title="${esc(form.title)} enrollment form" loading="lazy">Loading…</iframe>` +
        `<div class="enroll__bar"><span>Form not loading?</span><a href="${esc(form.url)}" target="_blank" rel="noopener">Open the form in a new tab ↗</a></div>`;
    } else {
      dialogBody.innerHTML =
        '<div class="enroll__empty">' +
        '<h3>Online enrollment opens soon.</h3>' +
        '<p>Our enrollment form is being set up. In the meantime, message or call us and we\'ll reserve your seat for the next intake.</p>' +
        '<div class="enroll__actions">' +
        '<a class="btn btn--primary" href="https://t.me/wingmakerkh" target="_blank" rel="noopener">Message on Telegram</a>' +
        '<a class="btn btn--navy" href="tel:+855964416322">Call +855 96 441 6322</a>' +
        '</div></div>';
    }
    dialog.showModal();
    document.documentElement.classList.add('dialog-open');
    return true;
  };
  document.querySelectorAll('[data-enroll]').forEach((btn) => {
    const form = ENROLL_FORMS[btn.dataset.enroll];
    if (form && form.url) { btn.href = form.url; btn.target = '_blank'; btn.rel = 'noopener'; } // works without the popup too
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

  /* ---------------- Programs: format switcher ---------------- */
  const PROGRAMS = {
    online: {
      num: 'Program 01', label: 'Online program',
      title: 'Online Cabin Crew Preparation Program',
      tag: 'Learn Anywhere. Prepare with Confidence.',
      desc: 'A flexible online training program for aspiring cabin crew candidates who want to prepare for airline recruitment from home.',
      facts: {
        format: 'Online classes via Zoom / Google Meet',
        duration: '4–8 weeks (suggested)',
        type: 'Live online sessions and recorded lessons',
        materials: 'Digital notes, worksheets and practice exercises',
      },
      learn: [
        'Introduction to the aviation industry and cabin crew responsibilities',
        'English communication and speaking skills',
        'Cabin crew grooming and professional personality',
        'Customer service and passenger handling',
        'Airline CV and application preparation',
        'Airline interview questions and answers',
        'Group discussion and online mock interviews',
      ],
      benefits: ['Flexible learning schedule', 'Learn from any location', 'Instructor guidance and feedback', 'Recorded lessons for revision', 'Interview preparation and practice'],
      cta: 'Enroll in the online program',
    },
    offline: {
      num: 'Program 02', label: 'In-class program',
      title: 'Offline Cabin Crew Preparation Program',
      tag: 'Practice in Person. Perform with Confidence.',
      desc: 'An intensive classroom-based training program that focuses on practical skills, professional presentation and real-life airline recruitment simulations.',
      facts: {
        format: 'Face-to-face classroom training',
        duration: '4–8 weeks (suggested)',
        type: 'Instructor-led lessons and practical workshops',
        materials: 'Printed notes, worksheets and training activities',
      },
      learn: [
        'Aviation industry knowledge and cabin crew responsibilities',
        'English communication and speaking practice',
        'Professional grooming, posture and body language',
        'Customer service and passenger interaction role-play',
        'CV preparation and airline application guidance',
        'Face-to-face airline interview simulations',
        'Group discussions and assessment-day practice',
      ],
      benefits: ['Direct instructor support', 'Hands-on practical training', 'Professional grooming practice', 'Realistic interview simulations', 'Personal performance feedback', 'Confidence-building activities'],
      cta: 'Enroll in the in-class program',
    },
  };

  // slide a pill under the active button of a segmented control
  const placePill = (pill, el) => {
    if (!pill || !el) return;
    pill.style.setProperty('--px', `${el.offsetLeft}px`);
    pill.style.setProperty('--pw', `${el.offsetWidth}px`);
  };
  const setEnrollTarget = (btn, key) => {
    btn.dataset.enroll = key;
    const url = ENROLL_FORMS[key] && ENROLL_FORMS[key].url;
    btn.href = url || '#consult';
    if (url) { btn.target = '_blank'; btn.rel = 'noopener'; } else { btn.removeAttribute('target'); }
  };

  const enrollBar = document.querySelector('[data-enroll-bar]');
  const pgm = document.querySelector('[data-pgm]');
  if (pgm) {
    const tabs = [...pgm.querySelectorAll('[role="tab"]')];
    const pill = pgm.querySelector('.pgm__pill');
    const panel = pgm.querySelector('[role="tabpanel"]');
    const F = (k) => panel.querySelector(`[data-f="${k}"]`);
    let current = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');

    const fill = (key) => {
      const p = PROGRAMS[key];
      F('num').textContent = p.num;
      F('title').textContent = p.title;
      F('tag').textContent = p.tag;
      F('desc').textContent = p.desc;
      F('cta').textContent = p.cta;
      Object.entries(p.facts).forEach(([k, v]) => {
        const dd = F(k);
        if (dd.textContent === v) return;
        dd.textContent = v;
        const tile = dd.parentElement;
        tile.classList.remove('is-changed');
        void tile.offsetWidth;
        tile.classList.add('is-changed');
      });
      F('learn').innerHTML = p.learn.map((t, i) => `<li style="--ci:${i}"><span>${esc(t)}</span></li>`).join('');
      F('benefits').innerHTML = p.benefits.map((t) => `<li>${esc(t)}</li>`).join('');
      document.querySelectorAll('[data-pgm-enroll], [data-enroll-bar] [data-enroll]').forEach((b) => setEnrollTarget(b, key));
      const label = enrollBar && enrollBar.querySelector('[data-bar-label]');
      if (label) label.textContent = p.label;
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

    tabs.forEach((t, i) => t.addEventListener('click', () => select(i)));
    pgm.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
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
  if (enrollBar && pgm) {
    let inProgram = false;
    let ctaVisible = false;
    const sync = () => {
      const on = inProgram && !ctaVisible && !(dialog && dialog.open);
      enrollBar.classList.toggle('is-on', on);
      if (on) { enrollBar.removeAttribute('inert'); enrollBar.removeAttribute('aria-hidden'); }
      else { enrollBar.setAttribute('inert', ''); enrollBar.setAttribute('aria-hidden', 'true'); }
    };
    new IntersectionObserver(([en]) => { inProgram = en.isIntersecting; sync(); }, { rootMargin: '0px 0px -30% 0px' })
      .observe(document.getElementById('program'));
    new IntersectionObserver(([en]) => { ctaVisible = en.isIntersecting; sync(); })
      .observe(pgm.querySelector('[data-pgm-enroll]'));
    if (dialog) { dialog.addEventListener('close', sync); }
    document.querySelectorAll('[data-enroll]').forEach((b) => b.addEventListener('click', () => setTimeout(sync, 0)));
  }

  /* ---------------- Airline recruitment listings ----------------
     Edit this list to update the "Airline jobs" section.
     status: 'open' (recruiting now) | 'upcoming' (dates announced, not yet open) | 'watch' (no dates yet)
     dates:  'YYYY-MM-DD'. Past dates are struck through automatically, and an airline whose
             dates have all passed moves to the watchlist as "Closed".
     region: 'me' (Middle East) | 'asia' */
  const RECRUITMENT = [
    {
      name: 'Emirates', code: 'EK', region: 'me', status: 'open',
      base: 'Based in Dubai, UAE',
      role: 'Cabin Crew recruitment in Southeast Asia. <b>Invitation only:</b> apply online first and wait for an invitation before you attend.',
      url: 'https://www.emiratesgroupcareers.com/cabin-crew/', urlLabel: 'Apply on Emirates Group Careers',
      checked: 'Nov 2026',
      dates: [
        { date: '2026-12-07', city: 'Kuala Lumpur', country: 'Malaysia', note: 'Invitation only' },
        { date: '2026-12-09', city: 'Singapore', country: 'Singapore', note: 'Invitation only' },
        { date: '2026-12-21', city: 'Jakarta', country: 'Indonesia', note: 'Invitation only' },
      ],
      reqs: [
        ['age', '21+', 'Minimum age'], ['height', '160 cm', 'Minimum height'], ['edu', 'Diploma', 'High school, minimum'],
        ['lang', 'English', 'Fluent, spoken & written'], ['team', 'Teamwork', 'Strong communication skills'],
        ['tattoo', 'No tattoos', 'None visible'], ['visa', 'UAE visa', 'Must be eligible'],
      ],
    },
    { name: 'Qatar Airways', code: 'QR', region: 'me', status: 'watch', base: 'Based in Doha, Qatar', note: 'Open days are announced on the careers portal.', url: 'https://careers.qatarairways.com/' },
    { name: 'Etihad Airways', code: 'EY', region: 'me', status: 'watch', base: 'Based in Abu Dhabi, UAE', note: 'Recruitment events are posted on the careers site.', url: 'https://careers.etihad.com/' },
    { name: 'Singapore Airlines', code: 'SQ', region: 'asia', status: 'watch', base: 'Based in Singapore', note: 'Watch for recruitment drives in the region.', url: 'https://www.singaporeair.com/en_UK/sg/careers/' },
    { name: 'AirAsia', code: 'AK', region: 'asia', status: 'watch', base: 'Bases across Southeast Asia', note: 'Walk-in interviews are announced on the careers site.', url: 'https://careers.airasia.com/' },
    { name: 'Cathay Pacific', code: 'CX', region: 'asia', status: 'watch', base: 'Based in Hong Kong', note: 'Online applications open periodically.', url: 'https://careers.cathaypacific.com/' },
  ];

  const REQ_ICONS = {
    age: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    height: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',
    edu: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
    lang: '<path d="M4 5h16v11H9l-5 4z"/>',
    team: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M14 20a4.5 4.5 0 0 1 7.5-3.4"/>',
    tattoo: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    visa: '<rect x="4" y="3" width="18" height="18" rx="2"/><circle cx="13" cy="10" r="3"/><path d="M9 17h8"/>',
  };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // whole days between today and a date, both counted in Phnom Penh time (UTC+7)
  const ppDay = (ms) => Math.floor((ms + 7 * 36e5) / 864e5);
  const daysAway = (iso) => ppDay(Date.parse(`${iso}T12:00:00+07:00`)) - ppDay(Date.now());
  const relLabel = (d) => (d < 0 ? 'Passed' : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`);

  const jobsRoot = document.querySelector('[data-jobs-root]');
  if (jobsRoot) {
    const listings = RECRUITMENT.map((a) => {
      const dates = (a.dates || []).map((d) => ({ ...d, away: daysAway(d.date) }));
      const next = dates.filter((d) => d.away >= 0).sort((x, y) => x.away - y.away)[0];
      let status = a.status;
      if (dates.length && !next) status = 'closed';
      return { ...a, dates, next, status, live: status === 'open' || status === 'upcoming' };
    });
    const live = listings.filter((a) => a.live).sort((x, y) => (x.next ? x.next.away : 999) - (y.next ? y.next.away : 999));
    const rest = listings.filter((a) => !a.live);

    const logo = (a) => `<span class="job__logo" aria-hidden="true">${esc(a.code)}</span>`;
    const STATUS_TEXT = { open: 'Recruiting now', upcoming: 'Dates announced', closed: 'Closed', watch: 'No open day announced' };
    const statusChip = (a) => `<span class="status status--${a.status}"><i></i>${STATUS_TEXT[a.status]}</span>`;
    const vt = (a) => `view-transition-name: job-${a.code.toLowerCase()}`;
    const chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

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
          <p class="job__role">${a.role || ''}</p>
          ${a.dates.length ? `<h5 class="job__sub">Assessment days</h5><ul class="dates">${a.dates.map(dateRow).join('')}</ul>` : ''}
        </div>
        <div class="job-card__side">
          ${a.reqs ? `
            <h5 class="job__sub">What they look for</h5>
            <ul class="req-chips">${a.reqs.slice(0, 4).map((r) => `<li><b>${esc(r[1])}</b>${esc(r[2].split(',')[0])}</li>`).join('')}</ul>
            <details class="more">
              <summary>See all ${a.reqs.length} requirements ${chevron}</summary>
              <ul class="reqs__list">${a.reqs.map((r, i) => `<li style="--ci:${i}"><span class="reqs__ico"><svg viewBox="0 0 24 24">${REQ_ICONS[r[0]] || ''}</svg></span><div><b>${esc(r[1])}</b><span>${esc(r[2])}</span></div></li>`).join('')}</ul>
            </details>` : ''}
          <div class="job-card__actions">
            <a class="btn btn--primary btn--sm" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.urlLabel || 'Official careers site')} <span aria-hidden="true">↗</span></a>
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
        <a class="job__link" href="${esc(a.url)}" target="_blank" rel="noopener" aria-label="${esc(a.name)} official careers site">Careers site <span aria-hidden="true">↗</span></a>
      </li>`;
    };

    jobsRoot.innerHTML = `
      ${live.length ? `<section class="jobs-group" data-group aria-label="Recruiting now">
        <div class="jobs-group__head jobs-group__head--live"><h3>Recruiting now</h3><span data-group-count>${live.length}</span></div>
        <ul class="live">${live.map(liveCard).join('')}</ul>
      </section>` : ''}
      ${rest.length ? `<section class="jobs-group" data-group aria-label="Watchlist">
        <div class="jobs-group__head"><h3>Watchlist: no open days yet</h3><span data-group-count>${rest.length}</span></div>
        <ul class="watch">${rest.map(watchRow).join('')}</ul>
      </section>` : ''}
      <p class="jobs-empty" data-jobs-empty hidden>No airlines match this filter right now. <a href="https://t.me/wingmakerkh" target="_blank" rel="noopener">Get vacancy alerts on Telegram</a> and we'll let you know.</p>`;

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
      if (countEl) countEl.textContent = `${shown} airline${shown === 1 ? '' : 's'}`;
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
    const syncFilterPill = () => placePill(filterPill, buttons.find((b) => b.getAttribute('aria-pressed') === 'true'));
    syncFilterPill();
    window.addEventListener('resize', syncFilterPill);
    if (document.fonts) document.fonts.ready.then(syncFilterPill);
  }

  // Next intake (Phnom Penh is UTC+7)
  const START = new Date('2026-12-01T09:30:00+07:00');

  /* ---------------- Earlybird offer (date-aware) ---------------- */
  const offer = document.getElementById('offer');
  if (offer) {
    const now = Date.now();
    const ebStart = new Date('2026-11-11T00:00:00+07:00');
    const ebEnd = new Date('2026-11-21T00:00:00+07:00'); // through Nov 20
    if (now < ebStart) {
      offer.innerHTML = '<b>Earlybird: 10% off</b> for registrations from November 11 to 20.';
    } else if (now < ebEnd) {
      offer.innerHTML = '<b>Earlybird is on: 10% off</b> when you register by November 20.';
    } else if (now < START) {
      offer.innerHTML = '<b>Earlybird has closed</b>, but seats are still open for the December 1 intake.';
    }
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
          groupHTML += `<img src="assets/${name}.webp" alt="" width="400" height="400" loading="lazy" decoding="async">`;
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
  if (crew) {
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
})();
