/* ============================================================
   streetbg.js — full-screen collage background (your design) with
   noise, print, VHS layers, sakura tree and falling petals.
   Also adds a sakura branch + petals inside the top bar (behind its
   content, so search and buttons stay clear). Petals are plain
   CSS-animated elements (transform only).
   ============================================================ */
(() => {
  const r = (a, b) => a + Math.random() * (b - a);
  const colours = ['#F3B9C0', '#E9A0AA', '#FFD6DC', '#C86D72'];
  const petals = (n, top) => {
    let html = '';
    for (let i = 0; i < n; i++) {
      html += `<span class="sb-petal" style="--x:${r(0, 96).toFixed(1)}%;--dur:${top ? r(6, 10).toFixed(1) : r(16, 26).toFixed(1)}s;--delay:${(-r(0, top ? 10 : 26)).toFixed(1)}s">` +
        `<i style="--s:${r(8, 14).toFixed(0)}px;--c:${colours[i % colours.length]};--fdur:${r(3, 5).toFixed(1)}s;--delay:${(-r(0, 5)).toFixed(1)}s"></i></span>`;
    }
    return html;
  };

  // full-page background layer
  let L = document.getElementById('sb-layer');
  if (!L) { L = document.createElement('div'); L.id = 'sb-layer'; L.setAttribute('aria-hidden', 'true'); document.body.prepend(L); }
  const small = window.matchMedia('(max-width: 700px)').matches;
  L.innerHTML = `
    <div class="sb-img sb-base"></div>
    <div class="sb-img sb-print"></div>
    <div class="sb-img sb-ghost-r"></div>
    <div class="sb-img sb-ghost-c"></div>
    <div class="sb-dots"></div>
    <div class="sb-scan"></div>
    <div class="sb-roll"></div>
    <div class="sb-track"></div>
    <div id="sb-noise"></div>
    <div class="sb-petals">${petals(small ? 8 : 14, false)}</div>`;

  // top bar: branch from the right (near SIZE) reaching to the top-left, petals falling in front of the bare paper
  const topArt = () => `<div class="top-art" aria-hidden="true"><div class="top-tree"></div><div class="top-petals">${petals(small ? 6 : 8, true)}</div></div>`;
  const ensureTop = () => {
    document.querySelectorAll('.topbar').forEach(t => {
      if (!t.querySelector('.top-art')) t.insertAdjacentHTML('afterbegin', topArt());
    });
  };
  ensureTop();
  new MutationObserver(ensureTop).observe(document.body, { childList: true, subtree: true });
})();
