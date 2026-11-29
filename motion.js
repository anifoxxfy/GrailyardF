/* Grailyard motion system: low-cost transform/opacity motion, swipe carousel is in customer.js. */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) return;
  const selector = '.sec-head, .poster, .gblock, .infocard, .pcard, .itemgrid, .toolbar, .catbar, .stat, .ordercard';
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('motion-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

  const observeTree = (root) => {
    if (!root || root.nodeType !== 1) return;
    if (root.matches(selector) && !root.classList.contains('motion-ready')) {
      root.classList.add('motion-ready');
      observer.observe(root);
    }
    root.querySelectorAll?.(selector).forEach((node) => {
      if (node.classList.contains('motion-ready')) return;
      node.classList.add('motion-ready');
      observer.observe(node);
    });
  };

  const start = () => {
    observeTree(document.body);
    const app = document.getElementById('app');
    if (!app || !('MutationObserver' in window)) return;
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node.nodeType === 1) observeTree(node);
      }));
    });
    mutations.observe(app, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

/* ===== v5 additions: active-card motion + pointer parallax on posters ===== */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // mark the visible carousel slide each time the track moves (the track is translated per step)
  const markActive = () => {
    const track = document.getElementById('ctrack'); if (!track) return;
    const m = /translate(?:3d|X)\((-?[\d.]+)%/.exec(track.style.transform || ''); if (!m) return;
    const i = Math.round(-parseFloat(m[1]) / 100);
    [...track.children].forEach((s, k) => s.classList.toggle('is-active', k === i));
  };
  const mo = new MutationObserver(() => { markActive(); });
  const attach = () => { const t = document.getElementById('ctrack'); if (!t) return setTimeout(attach, 200); mo.observe(t, { attributes: true, attributeFilter: ['style'] }); markActive(); };
  attach();
  // poster parallax (mouse only, one rAF per frame)
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let raf = 0, ev = null;
  document.addEventListener('pointermove', e => {
    const p = e.target.closest?.('.poster'); if (!p) return;
    ev = { p, x: e.clientX, y: e.clientY }; if (!raf) raf = requestAnimationFrame(() => { raf = 0; const r = ev.p.getBoundingClientRect(); ev.p.style.setProperty('--px', ((ev.x - r.left) / r.width - .5).toFixed(3)); ev.p.style.setProperty('--py', ((ev.y - r.top) / r.height - .5).toFixed(3)); });
  }, { passive: true });
})();

