/* ============================================================
   livepop.js — "what's going on" pop-up, bottom-left, once a minute.
   Replaces the click effects. Pulls real marketplace moments from the API.
   ============================================================ */
(() => {
  let idx = 0, el = null, hideT = null;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  async function items() {
    const c = await API.curation(), out = [];
    c.liveDrops.forEach(d => out.push({ t: `Drop is live: ${d.title}`, to: '#/browse?drop=' + d.id }));
    c.bidding.filter(l => l.topBid).slice(0, 3).forEach(l => out.push({ t: `${l.topBid ? '₹' + l.topBid.toLocaleString('en-IN') + ' top bid' : 'Bidding'} on ${l.title}`, to: '#/item/' + l.id }));
    c.rare.slice(0, 3).forEach(l => out.push({ t: `Rare grail listed: ${l.title}`, to: '#/item/' + l.id }));
    c.top.slice(0, 2).forEach(s => out.push({ t: `${s.name} is trending with ${s.sales} sales`, to: '#/store/' + s.handle }));
    out.push({ t: 'Free shipping on every order', to: '#/' });
    return out;
  }

  async function show() {
    if (document.hidden || !document.body.classList.contains('customer')) return;
    const list = await items(); if (!list.length) return;
    const it = list[idx++ % list.length];
    if (el) el.remove();
    el = document.createElement('div'); el.className = 'livepop';
    el.innerHTML = `<span class="lp-tag">LIVE</span><button class="lp-msg" aria-label="${it.t}">${it.t}</button><button class="lp-x" aria-label="Dismiss">✕</button>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el && el.classList.add('in')));
    el.querySelector('.lp-msg').onclick = () => { location.hash = it.to; hide(); };
    el.querySelector('.lp-x').onclick = hide;
    clearTimeout(hideT); hideT = setTimeout(hide, 8000);
  }
  function hide() {
    if (!el) return; const e = el; el = null; clearTimeout(hideT);
    e.classList.remove('in'); e.classList.add('out'); setTimeout(() => e.remove(), RM ? 0 : 380);
  }
  // first one shortly after load, then every 60 seconds
  setTimeout(show, 12000);
  setInterval(show, 60000);
})();
