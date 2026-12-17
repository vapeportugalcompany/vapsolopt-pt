(() => {
  'use strict';

  const AGE_KEY = 'vapsolopt_age_verified';
  const root = document.documentElement;

  // Footer year
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ── Age gate ──
  const gate = document.getElementById('age-gate');
  const confirmBtn = document.getElementById('age-confirm');
  const declineBtn = document.getElementById('age-decline');

  if (gate && !root.classList.contains('age-verified')) {
    const focusables = [confirmBtn, declineBtn].filter(Boolean);
    if (confirmBtn) confirmBtn.focus({ preventScroll: true });

    gate.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      try { window.localStorage.setItem(AGE_KEY, 'true'); } catch (err) { /* storage unavailable: allow this session only */ }
      root.classList.add('age-verified');
      const main = document.getElementById('conteudo');
      if (main) main.focus({ preventScroll: true });
    });
  }

  if (declineBtn) {
    declineBtn.addEventListener('click', () => { window.location.href = 'https://www.google.com'; });
  }

  // ── Mobile navigation ──
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');

  if (toggle && nav) {
    const setOpen = (open) => {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    };
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    // tapping anywhere outside the header closes the open menu
    document.addEventListener('click', (e) => { if (nav.classList.contains('open') && !e.target.closest('.site-header')) setOpen(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
    window.matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches) setOpen(false); });
  }

  // ── Images: resilient loading on flaky mobile connections ──
  // 1) A failed image is retried (cache-busted) a few times, and again when the connection returns or the tab comes back.
  // 2) Once the page has loaded, the remaining lazy images are fetched in the background so fast scrolling never lands on an
  //    empty tile (skipped when the visitor has Data Saver on or a very slow connection).
  const imgs = Array.from(document.images);
  const retryWith = (img, n) => {
    const bust = (u) => u + (u.includes('?') ? '&' : '?') + 'r=' + n;
    if (!img.dataset.src0) { img.dataset.src0 = img.getAttribute('src') || ''; img.dataset.set0 = img.getAttribute('srcset') || ''; }
    if (img.dataset.set0) {
      img.setAttribute('srcset', img.dataset.set0.split(',').map((p) => { const [u, ...d] = p.trim().split(/\s+/); return [bust(u), ...d].join(' '); }).join(', '));
    }
    img.setAttribute('src', bust(img.dataset.src0));
  };
  const isBroken = (img) => img.complete && img.naturalWidth === 0 && (img.currentSrc || img.src);
  imgs.forEach((img) => {
    let tries = 0;
    img.addEventListener('error', () => {
      if (tries >= 3) return;
      tries += 1;
      window.setTimeout(() => retryWith(img, tries), 800 * tries);
    });
  });
  const reviveBroken = () => imgs.forEach((img) => { if (isBroken(img)) retryWith(img, Date.now()); });
  window.addEventListener('online', reviveBroken);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reviveBroken(); });

  const conn = navigator.connection || {};
  const saveData = conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || '');
  if (!saveData) {
    const warm = () => imgs.forEach((img) => { if (img.loading === 'lazy' && !img.complete) img.loading = 'eager'; });
    const afterLoad = () => ('requestIdleCallback' in window ? window.requestIdleCallback(warm, { timeout: 2500 }) : window.setTimeout(warm, 1200));
    if (document.readyState === 'complete') afterLoad(); else window.addEventListener('load', afterLoad, { once: true });
  }

  // ── Scroll reveal ──
  const items = document.querySelectorAll('.reveal, .meter-row');
  if ('IntersectionObserver' in window) {
    const pending = new Set(items);
    const show = (el) => { el.classList.add('in'); pending.delete(el); io.unobserve(el); };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // also reveal blocks that were flung past (fast swipe / anchor jump) and never got a frame on screen
        if (entry.isIntersecting || entry.boundingClientRect.bottom <= 0) show(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => io.observe(el));
    // safety net: after any scroll, nothing above the viewport may stay invisible
    let ticking = false;
    const sweep = () => {
      ticking = false;
      pending.forEach((el) => { if (el.getBoundingClientRect().bottom <= 0) show(el); });
    };
    window.addEventListener('scroll', () => { if (!ticking && pending.size) { ticking = true; requestAnimationFrame(sweep); } }, { passive: true });
  } else {
    items.forEach((el) => el.classList.add('in'));
  }
})();
