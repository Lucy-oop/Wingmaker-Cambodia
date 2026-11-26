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
  const spyTargets = ['top', 'why', 'program', 'team', 'opportunities', 'consult', 'contact']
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

  /* ---------------- Split-flap engine ---------------- */
  const ALPHABET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const FLIP_MS = reduceMotion ? 0 : 110;

  function makeCell(ch) {
    const el = document.createElement('span');
    el.className = 'flap';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<span class="flap__half flap__top"><span></span></span>' +
      '<span class="flap__half flap__bottom"><span></span></span>' +
      '<span class="flap__leaf flap__leaf--top"><span></span></span>' +
      '<span class="flap__leaf flap__leaf--bottom"><span></span></span>';
    const [top, bottom, leafTop, leafBottom] = el.querySelectorAll(':scope > span > span');
    const cell = { el, top, bottom, leafTop, leafBottom, ch: ' ', token: 0 };
    setStatic(cell, ch);
    return cell;
  }
  function setStatic(cell, ch) {
    cell.top.textContent = cell.bottom.textContent = ch;
    cell.ch = ch;
  }
  function flipOnce(cell, next) {
    if (!FLIP_MS) { setStatic(cell, next); return Promise.resolve(); }
    const cur = cell.ch;
    cell.top.textContent = next;          // revealed behind the falling leaf
    cell.bottom.textContent = cur;        // stays until lower leaf lands
    cell.leafTop.textContent = cur;
    cell.leafBottom.textContent = next;
    const lt = cell.leafTop.parentElement;
    const lb = cell.leafBottom.parentElement;
    lt.style.visibility = 'visible';
    lb.style.visibility = 'visible';
    const half = FLIP_MS / 2;
    const a = lt.animate(
      [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }],
      { duration: half, easing: 'ease-in', fill: 'forwards' }
    );
    const b = lb.animate(
      [{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }],
      { duration: half, delay: half, easing: 'ease-out', fill: 'forwards' }
    );
    return Promise.all([a.finished, b.finished]).then(() => {
      cell.bottom.textContent = next;
      cell.ch = next;
      lt.style.visibility = lb.style.visibility = 'hidden';
      a.cancel(); b.cancel();
    });
  }
  async function rollCell(cell, target, startDelay) {
    const token = ++cell.token;
    if (cell.ch === target) return;
    await new Promise((r) => setTimeout(r, reduceMotion ? 0 : startDelay));
    if (reduceMotion) { setStatic(cell, target); return; }
    // a few random intermediate characters, then the target
    const steps = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < steps; i++) {
      if (token !== cell.token) return;
      await flipOnce(cell, ALPHABET[1 + Math.floor(Math.random() * (ALPHABET.length - 1))]);
    }
    if (token !== cell.token) return;
    await flipOnce(cell, target);
  }

  class FlapDisplay {
    constructor(el, len) {
      this.el = el;
      this.len = len;
      this.cells = Array.from({ length: len }, () => makeCell(' '));
      this.cells.forEach((c) => el.appendChild(c.el));
    }
    set(text, { stagger = 45, pad = 'end', instant = false } = {}) {
      let t = String(text).toUpperCase().slice(0, this.len);
      t = pad === 'start' ? t.padStart(this.len, ' ') : t.padEnd(this.len, ' ');
      const jobs = this.cells.map((cell, i) => {
        if (instant) { cell.token++; setStatic(cell, t[i]); return Promise.resolve(); }
        return rollCell(cell, t[i], i * stagger);
      });
      if (!this.el.hasAttribute('aria-label')) this.el.setAttribute('aria-label', text);
      return Promise.all(jobs);
    }
    setDigits(text) { // flip only the digits that changed, no random roll
      [...String(text)].forEach((ch, i) => {
        const cell = this.cells[i];
        if (cell && cell.ch !== ch) { cell.token++; flipOnce(cell, ch); }
      });
    }
  }

  // Static boards that roll in on load
  document.querySelectorAll('[data-flap]').forEach((el, i) => {
    const d = new FlapDisplay(el, +el.dataset.len);
    setTimeout(() => d.set(el.dataset.flap), 500 + i * 250);
  });

  // Rotating destination + status
  const destEl = document.getElementById('flapDest');
  const statusEl = document.getElementById('flapStatus');
  const dest = new FlapDisplay(destEl, +destEl.dataset.len);
  const status = new FlapDisplay(statusEl, +statusEl.dataset.len);
  destEl.setAttribute('aria-label', 'The World');
  statusEl.setAttribute('aria-label', 'Boarding');
  const destinations = ['THE WORLD', 'DOHA', 'DUBAI', 'SINGAPORE', 'LONDON', 'SYDNEY', 'TOKYO', 'PARIS'];
  const statuses = ['BOARDING', 'LIMITED', 'ON TIME'];
  let di = 0;
  setTimeout(() => { dest.set(destinations[0]); status.set(statuses[0]); }, 750);
  if (!reduceMotion) {
    setInterval(() => {
      if (document.hidden) return;
      di = (di + 1) % destinations.length;
      dest.set(destinations[di]);
      status.set(statuses[di % statuses.length]);
    }, 3800);
  }

  // Emirates board flips when scrolled into view
  const lazyFlaps = [...document.querySelectorAll('[data-flap-lazy]')].map((el) => ({
    el, display: new FlapDisplay(el, +el.dataset.len),
  }));
  const boardIO = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      lazyFlaps.forEach(({ el, display }, i) => {
        setTimeout(() => display.set(el.dataset.flapLazy, { stagger: 35 }), i * 140);
      });
      boardIO.disconnect();
    });
  }, { threshold: 0.35 });
  const dboard = document.querySelector('.passes');
  if (dboard) boardIO.observe(dboard);

  /* ---------------- Countdown to program start ---------------- */
  // Phnom Penh is UTC+7
  const START = new Date('2026-12-01T09:30:00+07:00');
  const cd = {};
  document.querySelectorAll('[data-cd]').forEach((el) => { cd[el.dataset.cd] = new FlapDisplay(el, 2); });
  const stubLabel = document.querySelector('.ticket__stub-label');
  const two = (n) => String(Math.max(0, n)).padStart(2, '0');
  let firstTick = true;
  function tick() {
    let diff = Math.max(0, START - Date.now());
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    const vals = { d: two(Math.min(d, 99)), h: two(h), m: two(m), s: two(s) };
    Object.entries(vals).forEach(([k, v]) => {
      if (!cd[k]) return;
      if (firstTick) cd[k].set(v, { stagger: 60 }); else cd[k].setDigits(v);
    });
    firstTick = false;
    if (START - Date.now() <= 0 && stubLabel) stubLabel.textContent = 'Now in session · ask about the next intake';
  }
  if (Object.keys(cd).length) {
    tick();
    setInterval(tick, 1000);
  }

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
      'event-wall', 'partnership', 'workshop', 'flatlay', 'team-group', 'boarding-pass'];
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
