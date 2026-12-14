/* WingMaker Cambodia — blog pages: the nav pill and the phone menu (the home page uses main.js instead) */
(() => {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  // remember the language a visitor picks, so the home page opens in it too (see the redirect in index.html)
  document.querySelectorAll('.lang a[data-lang]').forEach((a) => a.addEventListener('click', () => {
    try { localStorage.setItem('wm-lang', a.dataset.lang); } catch (e) { /* private mode */ }
  }));
  if (!nav || !toggle || !links) return;

  const mqMobile = window.matchMedia('(max-width: 1120px)');
  let open = false;

  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('is-scrolled', window.scrollY > 12);
    nav.style.setProperty('--progress', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // phone menu: the sheet is inert while closed; Escape closes it; Tab stays inside it
  const syncInert = () => { if (mqMobile.matches && !open) links.setAttribute('inert', ''); else links.removeAttribute('inert'); };
  const setMenu = (next) => {
    open = next;
    links.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    syncInert();
    if (open) { const first = links.querySelector('a'); if (first) first.focus({ preventScroll: true }); } else toggle.focus();
  };
  toggle.addEventListener('click', () => setMenu(!open));
  links.addEventListener('click', (e) => { if (open && e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') { setMenu(false); return; }
    if (e.key !== 'Tab') return;
    const items = [toggle, ...links.querySelectorAll('a'), ...document.querySelectorAll('.lang a')];
    const i = items.indexOf(document.activeElement);
    e.preventDefault();
    items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
  });
  mqMobile.addEventListener('change', () => { if (!mqMobile.matches && open) setMenu(false); syncInert(); });
  syncInert();
})();
