/* ============================================================
   customer.js — everything a shopper sees
   ============================================================ */
const S = { customer: null, seller: null, admin: false, cart: [] };
try { S.cart = JSON.parse(localStorage.getItem('grailyard.cart') || '[]'); } catch (e) { S.cart = []; }
const saveCart = () => { try { localStorage.setItem('grailyard.cart', JSON.stringify(S.cart)); } catch (e) { } updateBadges(); };
async function refreshSession() { const s = await API.session(); S.customer = s.customer; S.seller = s.seller; S.admin = s.admin; }
const qs = () => Object.fromEntries(new URLSearchParams((location.hash.split('?')[1] || '')));
const go = h => { location.hash = h; };
const qstr = o => { const p = new URLSearchParams(); Object.entries(o).forEach(([k, v]) => { if (v) p.set(k, v); }); const s = p.toString(); return s ? '?' + s : ''; };
const isWished = id => !!S.customer?.wishlist?.includes(id);

/* ---------- price + cards ---------- */
function priceHTML(l, big = false) {
  if (l.mode === 'bid') return `<span class="${big ? 'bigprice' : 'price'}"><s>${l.topBid ? 'TOP BID' : 'MIN BID'}</s>${money(l.topBid || l.minBid)}</span>`;
  if (l.originalPrice && l.originalPrice > l.price) return `<span class="${big ? 'bigprice' : 'price sale'}"><s>${money(l.originalPrice)}</s><span class="now">${money(l.price)}</span></span>`;
  return `<span class="${big ? 'bigprice' : 'price'}">${money(l.price)}</span>`;
}
const discPct = l => l.originalPrice && l.price && l.originalPrice > l.price ? Math.round((1 - l.price / l.originalPrice) * 100) : 0;
function pcard(l) {
  const d = discPct(l);
  return `<a class="pcard ${l.grail ? 'glow' : ''}" href="#/item/${l.id}">
    <div class="ph"><img loading="lazy" src="${coverOf(l)}" alt="${esc(l.title)}">
      <div class="tl">${l.grail ? tag('RARE GRAIL', 'p') : ''}${d ? `<span class="sticker y" style="font-size:13px">${d}% OFF</span>` : ''}${l.mode === 'bid' ? tag('BID · ' + (l.bidCount || 0), 'c') : ''}</div>
      <div class="tr"><button class="heart ${isWished(l.id) ? 'on' : ''}" data-act="wish" data-id="${l.id}" aria-label="Save">♥</button></div></div>
    <div class="info"><div class="nm">${esc(l.title)}</div><div class="row between">${priceHTML(l)}<span class="pill">${esc(l.size)}</span></div><div class="mono tiny muted">${l.gender === 'men' ? 'MENS' : 'WOMENS'} · ${esc(l.category)} · <span class="stars">${stars(l.condition)}</span></div></div></a>`;
}

/* ---------- shell (top bar persists across customer routes) ---------- */
function mountShell() {
  document.body.className = 'customer';
  $('#app').innerHTML = `
  <header class="topbar"><div class="topbar-in">
    <button class="logo" id="logo" aria-label="Hold to open your account" title="Hold to open account"><svg viewBox="0 0 70 70"><circle class="track" cx="35" cy="35" r="31.5"/><circle class="ring" cx="35" cy="35" r="31.5"/></svg><span class="emblem">${esc(CFG.brand.name.slice(0, 2))}</span><span class="tip">Hold me for your account</span><span class="logo-cap">hold</span></button>
    <div class="brandname">${esc(CFG.brand.name)}<small>${esc(CFG.brand.tagline)}</small></div>
    <div class="searchwrap"><form class="searchbar" id="searchform" role="search" onsubmit="return false">
      <label class="q"><span aria-hidden="true">🔍</span><input id="hq" type="search" placeholder="Search jackets, band tees, grails..." data-input="hq" autocomplete="off"></label>
      <select id="hg" data-change="hdr" aria-label="Gender"></select><select id="hc" data-change="hdr" aria-label="Category"></select><select id="hs" data-change="hdr" aria-label="Size"></select>
    </form></div>
    <button class="iconbtn acct-btn" data-act="open-account" aria-label="Account">👤</button>
    <button class="iconbtn" data-act="open-bag" aria-label="Bag">👜<span class="count" id="bagcount">0</span></button>
  </div></header>
  <main id="page" class="page"></main>
  <footer class="footer"><div class="footer-in">
    <div><div style="font-family:var(--f-display);font-size:30px;color:var(--yellow)">${esc(CFG.brand.name)}</div><div class="mono tiny" style="opacity:.7">Sellers keep 100%. No commission. ${esc(CFG.brand.tagline)}</div></div>
    <div class="col gap-s"><b class="mono tiny upper" style="color:#999">Socials</b><a href="${esc(CFG.brand.instagram)}" target="_blank" rel="noopener">Instagram ↗</a></div>
    <div class="col gap-s"><b class="mono tiny upper" style="color:#999">Contact &amp; Help</b><a href="mailto:${esc(CFG.brand.email)}">${esc(CFG.brand.email)}</a><a href="#" data-act="open-account" data-tab="help">Help &amp; FAQ</a></div>
    <div class="col gap-s"><b class="mono tiny upper" style="color:#999">Sellers</b><a href="#/seller">Seller Studio →</a><a href="#/info/terms">Terms &amp; Policies</a></div>
  </div></footer>`;
  bindLogo(); fillHeaderSelects(); updateBadges();
}
function fillHeaderSelects() {
  const p = qs(), g = $('#hg'), c = $('#hc'), s = $('#hs'); if (!g) return;
  g.innerHTML = `<option value="">Gender</option><option value="men">Men</option><option value="women">Women</option>`; g.value = p.gender || '';
  const cats = catsFor(g.value); c.innerHTML = `<option value="">Category</option>` + cats.map(x => `<option>${esc(x)}</option>`).join(''); c.value = cats.includes(p.category) ? p.category : '';
  s.innerHTML = `<option value="">Size</option>` + allSizes.map(x => `<option>${esc(x)}</option>`).join(''); s.value = p.size || '';
  const q = $('#hq'); if (q && document.activeElement !== q) q.value = p.q || '';
}
function updateBadges() { const b = $('#bagcount'); if (b) { b.textContent = S.cart.length; b.style.display = S.cart.length ? '' : 'none'; } }
function pushSearch(extra = {}) {
  const g = $('#hg').value, cat = $('#hc').value, size = $('#hs').value, q = $('#hq').value.trim();
  if (!g && !cat && !size && !q && !Object.keys(extra).length) return go('#/');
  const base = { q, gender: g, category: cat, size, ...extra };
  history.replaceState(null, '', '#/browse' + qstr(base)); route();
}
CHG.hdr = el => { if (el.id === 'hg') { const cats = catsFor(el.value); $('#hc').innerHTML = `<option value="">Category</option>` + cats.map(x => `<option>${esc(x)}</option>`).join(''); } pushSearch(); };
INP.hq = debounce(() => pushSearch(), 300);

function bindLogo() {
  const b = $('#logo'); let t = null, done = false;
  const start = e => { if (e.button > 0) return; done = false; b.classList.add('holding'); clearTimeout(t); t = setTimeout(() => { done = true; b.classList.remove('holding'); b.classList.add('opened'); setTimeout(() => b.classList.remove('opened'), 520); openAccount(); }, 700); };
  const cancel = () => { clearTimeout(t); b.classList.remove('holding'); };
  b.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, cancel));
  b.addEventListener('click', () => { if (done) { done = false; return; } go('#/'); });
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAccount(); } }); // keyboard fallback
}

/* ---------- HOME ---------- */
async function viewHome(root) {
  const c = await API.curation(); const wk = c.week.replace('-', ' ');
  const mos = ls => `<div class="mosaic">${ls.slice(0, 3).map(l => `<img src="${coverOf(l)}" alt="">`).join('')}</div>`;
  const P = (cls, tape, visual, stk, title, text, cta, act, to = '') => `<button class="poster ${cls}" data-act="${act}" data-to="${to}">${visual}<span class="stk">${stk}</span><div class="cap"><span class="eyebrow">${tape}</span><h3>${title}</h3><p>${text}</p><span class="btn sm ink">${cta} <span aria-hidden="true">→</span></span></div></button>`;
  const posters = [
    P('c1', `${wk} · POP-UP`, mos(c.newGrails), '<span class="sticker">New!</span>', 'New Drops &amp; Grails', `${c.liveDrops.length} live drops right now. Fresh grails rotate in every single week.`, 'See the drops', 'nav', '#/drops'),
    P('c2', 'RARE ONLY', mos(c.rare), '<span class="sticker y">★ Grail</span>', 'Rare Grails', 'Pieces sellers flagged as rare. The list refreshes every week as new ones land.', 'Hunt grails', 'nav', '#/browse?grail=1'),
    P('c3', 'RANKED BY SALES', `<div class="sellers-strip">${c.top.map((s, i) => `<div><b>${i + 1}</b>${avatar(s, 30)}<span>${esc(s.name)}</span></div>`).join('')}</div>`, '<span class="sticker c">⚡ Top</span>', 'Top Sellers', 'No paid spots. Ranked only by sales and active listings. Tap to meet every seller.', 'All sellers', 'top-sellers'),
    P('c4', 'COMMUNITY LOOKBOOK', `<div class="mosaic">${c.spotlight.slice(0, 3).map(s => `<img src="${photoSrc(s.look)}" alt="">`).join('')}</div>`, '<span class="sticker r">📣 You?</span>', 'Top Customers', `Styled it, tagged us, got featured. ${c.spotlight.slice(0, 2).map(s => esc(s.handle)).join(' · ')}`, 'See the looks', 'spotlight'),
    P('c5', 'LIVE NOW', mos(c.bidding), '<span class="sticker">💬 Bids</span>', 'Live Bids', 'Watch the bids climb. Sellers pick the winner.', 'Place a bid', 'nav', '#/browse?mode=bid')
  ];
  root.innerHTML = `
  <div class="sec-head" style="margin-top:6px"><h2>This week</h2><span class="week-label">${wk}</span></div>
  <div class="carousel-wrap"><button class="btn cnav l" data-act="car" data-d="-1" aria-label="Previous card">←</button><div class="cview"><div class="ctrack" id="ctrack">${posters.map(p => `<div class="slide">${p}</div>`).join('')}</div></div><button class="btn cnav r" data-act="car" data-d="1" aria-label="Next card">→</button></div>
  <div class="cdots" id="cdots">${posters.map((_, i) => `<button data-act="car-dot" data-i="${i}" aria-label="Card ${i + 1}"></button>`).join('')}</div>
  <div class="sec-head"><h2>Daily browsing</h2><span class="mono tiny muted">Refreshed daily</span></div>
  <div class="genderblocks">
    ${['men', 'women'].map(g => `<section class="gblock"><div class="gh" data-act="nav" data-to="#/browse?gender=${g}"><h2>${g === 'men' ? 'Men' : 'Women'}</h2><span class="btn sm yellow">Open catalog →</span></div><div class="hscroll">${c[g].map(pcard).join('')}</div></section>`).join('')}
  </div>
  <div class="sec-head"><h2>Info &amp; policies</h2></div>
  <div class="infocards">
    <button class="infocard" data-act="nav" data-to="#/info/terms"><div><h3>Platform Terms &amp; Policies</h3><p class="muted tiny">How buying, returns and disputes work.</p></div></button>
    <button class="infocard" data-act="nav" data-to="#/info/shipping"><div><h3>Shipping &amp; Dispatching</h3><p class="muted tiny">Dispatch times, couriers and tracking.</p></div></button>
    <button class="infocard" data-act="nav" data-to="#/drops"><div><h3>Sales &amp; Drops</h3><p class="muted tiny">${c.liveDrops.length} live now. Upcoming drops from every seller.</p></div></button>
  </div>`;
  initCarousel();
}
/* Endless one-card carousel with tactile arrival motion and touch swipe. */
let CAR = null;
function initCarousel() {
  const track = $('#ctrack');
  if (!track) return;
  const originals = [...track.children];
  const n = originals.length;
  if (n < 2) return;
  track.insertBefore(originals[n - 1].cloneNode(true), originals[0]);
  track.appendChild(originals[0].cloneNode(true));

  let pos = 1, busy = false, swipeStart = null, suppressSwipeClick = false;
  const view = track.closest('.cview');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = reducedMotion ? 0 : 680;
  const slides = () => [...track.children];
  const dots = () => $$('#cdots button').forEach((b, i) => b.classList.toggle('on', i === (pos - 1 + n) % n));
  const currentSlide = () => {
    slides().forEach((slide, i) => slide.classList.toggle('is-current', i === pos));
  };
  const set = anim => {
    track.classList.toggle('is-moving', !!anim);
    track.style.transition = anim && duration ? `transform ${duration}ms cubic-bezier(.16,1,.3,1)` : 'none';
    track.style.transform = `translate3d(${-pos * 100}%,0,0)`;
    currentSlide();
    dots();
  };
  const arrival = () => {
    const slide = track.children[pos];
    if (!slide || reducedMotion) return;
    slide.classList.remove('carousel-arrive');
    void slide.offsetWidth;
    slide.classList.add('carousel-arrive');
    slide.addEventListener('animationend', () => slide.classList.remove('carousel-arrive'), { once: true });
  };
  const settle = () => {
    if (pos === n + 1) pos = 1;
    else if (pos === 0) pos = n;
    set(false);
    busy = false;
  };
  const step = d => {
    if (busy || !d) return;
    busy = true;
    pos += d > 0 ? 1 : -1;
    set(true);
    arrival();
    window.setTimeout(settle, duration + 35);
  };
  const to = i => {
    if (busy || i < 0 || i >= n) return;
    if (i === (pos - 1 + n) % n) return;
    busy = true;
    pos = i + 1;
    set(true);
    arrival();
    window.setTimeout(settle, duration + 35);
  };

  if (view) {
    view.addEventListener('click', e => {
      if (!suppressSwipeClick) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
    view.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      swipeStart = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    view.addEventListener('pointerup', e => {
      if (!swipeStart) return;
      const dx = e.clientX - swipeStart.x;
      const dy = e.clientY - swipeStart.y;
      swipeStart = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        suppressSwipeClick = true;
        step(dx < 0 ? 1 : -1);
        window.setTimeout(() => { suppressSwipeClick = false; }, 380);
      }
    }, { passive: true });
    view.addEventListener('pointercancel', () => { swipeStart = null; }, { passive: true });
  }

  CAR = { step, to };
  set(false);
}
ACT.car = el => CAR && CAR.step(+el.dataset.d);
ACT['car-dot'] = el => CAR && CAR.to(+el.dataset.i);
ACT.nav = el => go(el.dataset.to);

/* ---------- BROWSE (search + gender catalog) ---------- */
async function viewBrowse(root) {
  const p = qs(); fillHeaderSelects();
  const res = await API.search({ q: p.q, gender: p.gender, category: p.category, size: p.size, grail: !!p.grail, mode: p.mode, sellerId: p.seller, tag: p.tag, sort: p.sort || 'new', dropId: p.drop });
  const title = p.grail ? 'Rare Grails' : p.mode === 'bid' ? 'Live Bids' : p.gender ? (p.gender === 'men' ? 'Men' : 'Women') : p.q ? `Results for "${p.q}"` : 'Everything';
  const cats = p.gender ? catsFor(p.gender) : [];
  const keep = o => '#/browse' + qstr({ ...p, ...o });
  root.innerHTML = `
  <div class="toolbar"><div><h1>${esc(title)}</h1><div class="mono tiny muted">${res.length} item${res.length === 1 ? '' : 's'}${p.size ? ' · size ' + esc(p.size) : ''}${p.category ? ' · ' + esc(p.category) : ''}</div></div>
    <div class="row"><label class="row mono tiny upper">Sort <select data-change="sort" style="width:auto"><option value="new">Newest</option><option value="low" ${p.sort === 'low' ? 'selected' : ''}>Price: low</option><option value="high" ${p.sort === 'high' ? 'selected' : ''}>Price: high</option></select></label><button class="btn sm" data-act="clear-filters">Clear</button></div></div>
  ${p.gender ? `<div class="catbar"><button class="chip ${!p.category ? 'on' : ''}" data-act="nav" data-to="${keep({ category: '' })}">All</button>${cats.map(x => `<button class="chip ${p.category === x ? 'on' : ''}" data-act="nav" data-to="${keep({ category: x })}">${esc(x)}</button>`).join('')}</div>` : ''}
  ${res.length ? `<div class="pgrid">${res.map(pcard).join('')}</div>` : `<div class="empty"><b>Nothing here yet</b>Try removing a filter or searching something else.</div>`}`;
}
CHG.sort = el => { const p = qs(); p.sort = el.value; history.replaceState(null, '', '#/browse' + qstr(p)); route(); };
ACT['clear-filters'] = () => { go('#/browse'); };

/* ---------- DROPS ---------- */
async function viewDrops(root) {
  const ds = await API.allDrops(), c = await API.curation();
  const card = d => `<div class="card" style="overflow:hidden"><div style="position:relative;height:190px;background:var(--ink)">${d.cover ? `<img src="${photoSrc(d.cover)}" style="width:100%;height:100%;object-fit:cover;opacity:${d.live ? 1 : .55}">` : ''}<span class="tape" style="position:absolute;top:14px;left:-6px">${d.live ? 'DROPPED' : 'SCHEDULED'}</span></div><div class="pad col gap-s"><h3>${esc(d.title)}</h3><div class="mono tiny muted">by ${esc(d.seller)} · ${d.live ? 'live since ' + fmtDate(d.releaseAt) : 'drops ' + fmtDT(d.releaseAt)}</div><p style="margin:4px 0">${esc(d.desc)}</p>${d.live ? `<button class="btn sm yellow" data-act="nav" data-to="#/browse?drop=${d.id}">Shop ${d.itemIds.length} items →</button>` : `<span class="pill c">COUNTDOWN · ${Math.max(0, Math.ceil((d.releaseAt - Date.now()) / 864e5))} day(s)</span>`}</div></div>`;
  root.innerHTML = `<h1>Sales &amp; Drops</h1><p class="muted">Curated bundles from our sellers. Scheduled drops go live automatically.</p>
  <div class="sec-head"><h2>Live drops</h2></div><div class="grid3">${ds.filter(d => d.live).map(card).join('') || '<div class="empty">No live drops</div>'}</div>
  <div class="sec-head"><h2>Upcoming</h2></div><div class="grid3">${ds.filter(d => !d.live).map(card).join('') || '<div class="empty">Nothing scheduled</div>'}</div>
  <div class="sec-head"><h2>Fresh grails this week</h2></div><div class="pgrid">${c.newGrails.map(pcard).join('')}</div>`;
}

/* ---------- STORE (seller page, link for Instagram bio) ---------- */
async function viewStore(root, handle) {
  const s = await API.getSeller(handle); if (!s) return root.innerHTML = `<div class="empty"><b>Store not found</b></div>`;
  const [ls, ds] = await Promise.all([API.search({ sellerId: s.id }), API.sellerDrops(s.id)]);
  root.innerHTML = `<div class="card pad row" style="gap:24px;background:var(--yellow);background-image:var(--halftone)">${avatar(s, 96)}<div class="grow"><span class="tape">STORE</span><h1>${esc(s.name)}</h1><p style="margin:6px 0">${esc(s.bio)}</p><div class="row wrap"><span class="pill k">${s.active} listings</span><span class="pill">${s.sales} sold</span><button class="btn sm" data-act="copy-store" data-handle="${s.handle}">Copy store link</button></div></div></div>
  ${ds.filter(d => d.live).length ? `<div class="sec-head"><h2>Drops</h2></div><div class="row wrap">${ds.filter(d => d.live).map(d => `<a class="btn yellow" href="#/browse?drop=${d.id}">${esc(d.title)} (${d.itemIds.length})</a>`).join('')}</div>` : ''}
  <div class="sec-head"><h2>All items</h2></div>${ls.length ? `<div class="pgrid">${ls.map(pcard).join('')}</div>` : '<div class="empty"><b>No items live</b></div>'}`;
}
ACT['copy-store'] = async el => { await navigator.clipboard?.writeText(storeUrl(el.dataset.handle)).catch(() => { }); toast('Store link copied'); };
const storeUrl = h => location.origin + location.pathname + '#/store/' + h;

/* ---------- INFO / PDF slots ---------- */
async function viewInfo(root, slug) {
  const names = { terms: 'Platform Terms & Policies', shipping: 'Shipping & Dispatching' }; if (!names[slug]) return go('#/');
  const doc = await API.getDoc(slug);
  root.innerHTML = `<h1>${names[slug]}</h1><div class="sec-head"></div>${doc ? `<div class="row between" style="margin-bottom:10px"><span class="pill y">${esc(doc.name)}</span>${S.admin ? `<button class="btn sm red" data-act="doc-del" data-slug="${slug}">Remove PDF</button>` : ''}</div><iframe class="pdfframe" src="${doc.data}" title="${names[slug]}"></iframe>` : (S.admin ? `<label class="btn yellow">Upload PDF<input type="file" accept="application/pdf" hidden data-change="doc-up" data-slug="${slug}"></label>` : '')}`;
}
CHG['doc-up'] = async el => { await API.saveDoc(el.dataset.slug, el.files[0]); toast('PDF uploaded'); route(); };
ACT['doc-del'] = async el => { await API.saveDoc(el.dataset.slug, null); route(); };

/* ---------- ITEM ---------- */
let G = null; // gallery state
async function viewItem(root, id) {
  const l = await API.getListing(id); if (!l || l.status === 'removed') return root.innerHTML = `<div class="empty"><b>Item not found</b></div>`;
  const media = l.photos.map(p => ({ t: 'img', src: photoSrc(p) })); if (l.video) media.push({ t: 'vid', src: l.video });
  G = { media, i: l.coverIdx || 0 };
  const top = l.bids[0], inBag = S.cart.includes(l.id), gone = l.status === 'sold' || !l.available, d = discPct(l);
  const cta = gone ? `<button class="btn block" disabled>${l.status === 'sold' ? 'Sold' : 'Not available yet'}</button>`
    : l.mode === 'bid' ? `<div class="col"><div class="row"><input id="bidamt" type="number" min="${l.minBid}" placeholder="${money((top?.amount || l.minBid - 50) + 50)} or more" style="flex:1"><button class="btn pink" data-act="place-bid" data-id="${l.id}">Place Bid</button></div><div class="mono tiny muted">Bidding doesn't sell the item. The seller reviews bids and chooses whether to accept one.</div></div>`
      : inBag ? `<button class="btn block yellow" data-act="open-bag">In your bag · Open bag →</button>` : `<button class="btn block pink" data-act="add-bag" data-id="${l.id}">Add to Bag</button>`;
  root.innerHTML = `<div class="itemgrid view-in">
  <div class="gallery"><div class="main" id="gmain"></div><div class="thumbs" id="gthumbs"></div></div>
  <div class="buybox">
    <div class="row between" style="align-items:start"><h1 class="nofun">${esc(l.title)}</h1><div class="row" style="gap:8px"><button class="heart ${isWished(l.id) ? 'on' : ''}" data-act="wish" data-id="${l.id}" aria-label="Save">♥</button><button class="heart" data-act="share" data-id="${l.id}" aria-label="Share">↗</button></div></div>
    <div class="chips" style="gap:8px">${l.grail ? tag('RARE GRAIL', 'p') : ''}${tag(l.gender === 'men' ? 'MENS' : 'WOMENS')}${tag(l.category)}${tag('SIZE ' + l.size, 'y')}${tag(l.condition + '★ ' + CFG.conditions[l.condition].split(' ')[0].toUpperCase(), 'c')}<a href="#/store/${l.seller.handle}" class="pill k" style="text-decoration:none">${esc(l.seller.name)} ↗</a>${l.tags.map(t => tag(t)).join('')}</div>
    <div class="mono tiny"><span class="stars" style="font-size:16px">${stars(l.condition)}</span> &nbsp;${esc(CFG.conditions[l.condition])}</div>
    <div class="card pad col" style="background:#E7DED1">
      <div class="row between wrap">${l.mode === 'bid' ? `<div><div class="mono tiny upper">${top ? 'Current top bid' : 'Minimum bid'}</div><div class="bigprice">${money(top?.amount || l.minBid)}</div>${top ? `<div class="mono tiny">min bid ${money(l.minBid)}</div>` : ''}</div>` : `<div>${priceHTML(l, true)}</div>`}<div class="col gap-s" style="align-items:flex-end">${d ? `<span class="sticker">${d}% OFF</span>` : ''}<span class="pill k">🚚 FREE SHIPPING</span></div></div>
      ${l.mode === 'bid' ? `<div class="mono tiny upper">Bid history (${l.bids.length})</div><div class="bidlist">${l.bids.length ? l.bids.map(b => `<div><span>@${esc(b.name)}</span><span>${money(b.amount)} · ${fmtDT(b.at)}</span></div>`).join('') : '<div><span>No bids yet. Be the first.</span><span></span></div>'}</div>` : ''}
      ${cta}</div>
    <div class="row between"><div class="row wrap">${tag('FIT: ' + (l.fit || 'n/a').toUpperCase(), 'y')}</div><button class="btn sm" data-act="measure" data-id="${l.id}">📏 How to measure</button></div>
    <div class="mono tiny">${[l.chest && `CHEST ${l.chest}"`, l.length && `LENGTH ${l.length}${catType(l.category) === 'shoe' ? ' cm' : '"'}`, l.waist && `WAIST ${l.waist}"`, l.inseam && `INSEAM ${l.inseam}"`].filter(Boolean).join(' · ')}</div>
    <div><h4 style="margin-bottom:8px">Description</h4><div class="desc">${esc(l.desc)}</div></div>
  </div></div>`;
  drawGallery();
}
function drawGallery() {
  const m = $('#gmain'); if (!m || !G) return; const cur = G.media[G.i], full = m.classList.contains('full');
  m.innerHTML = `${cur.t === 'vid' ? `<video src="${cur.src}" controls playsinline></video>` : `<img src="${cur.src}" alt="">`}<button class="btn sm fs" data-act="g-fs" aria-label="Fullscreen">${full ? '✕' : '⛶'}</button><span class="pill k counter">${G.i + 1} / ${G.media.length}</span><button class="btn sm arrow l" data-act="g-step" data-d="-1" aria-label="Previous">←</button><button class="btn sm arrow r" data-act="g-step" data-d="1" aria-label="Next">→</button>`;
  $('#gthumbs').innerHTML = G.media.map((x, i) => `<button class="${i === G.i ? 'on' : ''}" data-act="g-go" data-i="${i}" aria-label="Media ${i + 1}">${x.t === 'vid' ? '<span class="vid">▶</span>' : `<img src="${x.src}" alt="">`}</button>`).join('');
  const t = $('#gthumbs .on'); t?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
}
ACT['g-step'] = (el, e) => { e.stopPropagation(); G.i = (G.i + +el.dataset.d + G.media.length) % G.media.length; drawGallery(); };
ACT['g-go'] = el => { G.i = +el.dataset.i; drawGallery(); };
ACT['g-fs'] = (el, e) => { e.stopPropagation(); $('#gmain').classList.toggle('full'); drawGallery(); };
document.addEventListener('keydown', e => { if (!G || !$('#gmain')) return; if (e.key === 'Escape') { $('#gmain').classList.remove('full'); drawGallery(); } if (e.target.matches('input,textarea,select')) return; if (e.key === 'ArrowRight') ACT['g-step']({ dataset: { d: 1 } }, e); if (e.key === 'ArrowLeft') ACT['g-step']({ dataset: { d: -1 } }, e); });
ACT.share = async el => { const u = location.origin + location.pathname + '#/item/' + el.dataset.id; await navigator.clipboard?.writeText(u).catch(() => { }); toast('Item link copied'); };
ACT.wish = async (el, e) => { e.stopPropagation(); if (!S.customer) { toast('Sign in to save items', 'err'); return openAccount(); } const on = await API.toggleWish(el.dataset.id); await refreshSession(); $$(`[data-act=wish][data-id="${el.dataset.id}"]`).forEach(b => b.classList.toggle('on', on)); toast(on ? 'Saved to wishlist' : 'Removed from wishlist'); };
ACT['place-bid'] = async el => { if (!S.customer) { toast('Sign in to bid', 'err'); return openAccount(); } await API.placeBid(el.dataset.id, $('#bidamt').value); toast('Bid placed!'); route(); };
ACT.measure = async el => {
  const l = await API.getListing(el.dataset.id), t = catType(l.category);
  const tee = `<svg class="measure-svg" viewBox="0 0 400 320"><path d="M110 40 L160 20 Q200 52 240 20 L290 40 L360 110 L318 148 L292 124 L292 290 L108 290 L108 124 L82 148 L40 110 Z" fill="#FAF1EA" stroke="#121412" stroke-width="3"/><g stroke="#C86D72" stroke-width="3.5" fill="#C86D72"><path d="M108 150 H292"/><path d="M108 140 v20 M292 140 v20"/><path d="M345 40 V290" stroke="#4A3331"/><path d="M335 40 h20 M335 290 h20" stroke="#4A3331"/></g><text x="200" y="140" text-anchor="middle" font-family="monospace" font-weight="700" font-size="15" fill="#C86D72">CHEST (pit to pit)</text><text x="352" y="170" font-family="monospace" font-weight="700" font-size="14" fill="#4A3331" transform="rotate(90 352 170)">LENGTH (collar to hem)</text></svg>`;
  const pants = `<svg class="measure-svg" viewBox="0 0 300 340"><path d="M70 20 H230 L250 320 H170 L150 120 L130 320 H50 Z" fill="#FAF1EA" stroke="#121412" stroke-width="3"/><g stroke-width="3.5"><path d="M70 40 H230" stroke="#C86D72"/><path d="M150 120 L130 320" stroke="#4A3331"/><path d="M270 20 V320" stroke="#9A0A1A"/></g><text x="150" y="36" text-anchor="middle" font-family="monospace" font-weight="700" font-size="14" fill="#C86D72">WAIST (flat x2)</text><text x="62" y="230" font-family="monospace" font-weight="700" font-size="14" fill="#4A3331" transform="rotate(-80 62 230)">INSEAM</text><text x="282" y="200" font-family="monospace" font-weight="700" font-size="14" fill="#9A0A1A" transform="rotate(90 282 200)">LENGTH</text></svg>`;
  openModal('How to measure', `<div class="pad grid2"><div>${t === 'bottom' ? pants : t === 'shoe' ? '<div class="empty"><b>Insole length</b>Measure inside the shoe from heel to toe, in cm.</div>' : tee}</div><div class="col"><h3>This piece</h3><table class="t"><tr><th>Measure</th><th>Value</th></tr>${[['Chest', l.chest && l.chest + '"'], ['Length', l.length && l.length + (t === 'shoe' ? ' cm' : '"')], ['Waist', l.waist && l.waist + '"'], ['Inseam', l.inseam && l.inseam + '"'], ['Fit', l.fit]].filter(r => r[1]).map(r => `<tr><td>${r[0]}</td><td><b>${esc(r[1])}</b></td></tr>`).join('')}</table><p class="muted tiny">Lay the item flat and measure with a soft tape. Thrifted pieces can differ from tag sizes, so trust the measurements.</p></div></div>`, { cls: 'lg' });
};

/* ---------- BAG & CHECKOUT ---------- */
ACT['add-bag'] = async el => { if (!S.cart.includes(el.dataset.id)) S.cart.push(el.dataset.id); saveCart(); toast('Added to bag'); route(); openBag(); };
ACT['open-bag'] = () => openBag();
async function openBag() {
  const ls = await API.listingsByIds(S.cart); const live = ls.filter(l => l.status === 'active' && l.mode === 'fixed'); S.cart = live.map(l => l.id); saveCart();
  const total = live.reduce((s, l) => s + l.price, 0);
  openDrawer(`Bag (${live.length})`, `<div class="pad col">${live.length ? live.map(l => `<div class="minirow"><img src="${coverOf(l)}" alt=""><div class="grow"><b>${esc(l.title)}</b><div class="mono tiny muted">${esc(l.category)} · ${esc(l.size)}</div>${priceHTML(l)}</div><button class="btn sm ghost" data-act="rm-bag" data-id="${l.id}">✕</button></div>`).join('') : '<div class="empty"><b>Bag is empty</b>Thrift pieces are one of one, so grab them fast.</div>'}
  ${live.length ? `<div class="row between" style="margin-top:10px"><span class="mono upper">Shipping</span><span class="pill k">FREE</span></div><div class="row between"><h3>Total</h3><span class="bigprice" style="font-size:34px">${money(total)}</span></div><button class="btn block pink" data-act="checkout">Checkout →</button><p class="tiny muted mono">Items from different sellers ship separately. Each seller confirms your order.</p>` : ''}</div>`, 'right');
}
ACT['rm-bag'] = async el => { S.cart = S.cart.filter(i => i !== el.dataset.id); saveCart(); route(); openBag(); };
ACT.checkout = async el => {
  if (!S.customer) { closeLayer(el); toast('Sign in to checkout', 'err'); return openAccount(); }
  const c = S.customer, ls = await API.listingsByIds(S.cart), total = ls.reduce((s, l) => s + l.price, 0); closeLayer(el);
  const m = openModal('Checkout', `<form class="pad col" id="coform"><div class="grid2"><label class="f">Full name<input type="text" name="name" value="${esc(c.name)}"></label><label class="f">Phone (10 digits)<input type="tel" name="phone" value="${esc(c.phone)}" maxlength="10"></label></div><label class="f">Email<input type="email" name="email" value="${esc(c.email)}"></label><label class="f">Shipping address<textarea name="address" style="min-height:70px">${esc(c.addresses[0]?.text || '')}</textarea></label>
  <div><div class="mono tiny upper" style="margin-bottom:6px">Payment</div><div class="toggle" id="pm">${['UPI', 'Card', 'Cash on delivery'].map((x, i) => `<button type="button" class="${i ? '' : 'on'}" data-act="pm" data-v="${x}">${x}</button>`).join('')}</div><div class="mono tiny muted" style="margin-top:6px">Demo mode: no real payment is taken. Wire Razorpay/Cashfree in api.js (Gateway.charge).</div></div>
  <div class="card pad">${ls.map(l => `<div class="row between tiny mono"><span>${esc(l.title)}</span><b>${money(l.price)}</b></div>`).join('')}<hr><div class="row between"><b>Total · free shipping</b><span class="bigprice" style="font-size:30px">${money(total)}</span></div></div><div class="err" id="coerr"></div><button class="btn block pink" type="submit" id="paybtn">Pay ${money(total)}</button></form>`, {});
  $('#coform', m).addEventListener('submit', async ev => {
    ev.preventDefault(); const f = new FormData(ev.target), btn = $('#paybtn', m); btn.disabled = true; btn.textContent = 'Processing...';
    try {
      const orders = await API.checkout({ ids: S.cart, customer: Object.fromEntries(f), method: $('#pm .on', m).dataset.v });
      S.cart = []; saveCart(); $('.win-body', m).innerHTML = `<div class="pad col" style="align-items:center;text-align:center"><span class="sticker y" style="font-size:28px">ORDER PLACED!</span><h2>Thanks, ${esc(f.get('name').split(' ')[0])}</h2><p>${orders.length} order${orders.length > 1 ? 's' : ''} sent to the seller${orders.length > 1 ? 's' : ''} for confirmation: <b class="mono">${orders.map(o => o.id).join(', ')}</b></p><div class="row"><button class="btn ink" data-act="open-account" data-tab="orders">Track orders</button><button class="btn" data-act="close-layer">Keep browsing</button></div></div>`; route();
    } catch (er) { $('#coerr', m).textContent = er.message; btn.disabled = false; btn.textContent = 'Try again'; }
  });
};
ACT.pm = el => { $$('#pm button').forEach(b => b.classList.toggle('on', b === el)); };

/* ---------- Sellers directory + spotlight ---------- */
ACT['top-sellers'] = async () => {
  const ss = await API.listSellers();
  openModal('All sellers', `<div class="pad col"><p class="muted tiny mono">Ranked objectively: sales × 3 + active listings. Refreshed weekly. Nobody can pay for a higher spot.</p>${ss.map((s, i) => `<a class="minirow" style="text-decoration:none" href="#/store/${s.handle}" data-act="close-layer"><b style="font-family:var(--f-display);font-size:26px;width:36px">${i + 1}</b>${avatar(s, 50)}<div class="grow"><b>${esc(s.name)}</b><div class="mono tiny muted">${esc(s.bio)}</div></div><span class="pill">${s.sales} sold</span><span class="pill y">${s.active} live</span></a>`).join('')}</div>`, { cls: 'lg' });
};
ACT.spotlight = async () => {
  const c = await API.curation();
  openModal('Community lookbook', `<div class="pad"><p class="muted">Styled your thrift haul? Tag <b>${esc(CFG.brand.instagram.replace('https://instagram.com/', '@'))}</b> or DM us to get featured.</p><div class="grid4">${c.spotlight.map((s, i) => `<div class="card" style="transform:rotate(${i % 2 ? 1.5 : -1.5}deg);overflow:hidden"><img src="${photoSrc(s.look)}" style="aspect-ratio:4/5;object-fit:cover;width:100%;border-bottom:var(--line)"><div class="pad col gap-s"><b>${esc(s.name)}</b><i class="tiny">"${esc(s.quote)}"</i><a class="pill p" style="text-decoration:none" href="https://instagram.com/${esc(s.handle.slice(1))}" target="_blank" rel="noopener">${esc(s.handle)} ↗</a></div></div>`).join('')}</div></div>`, { cls: 'xl' });
};

/* ---------- ACCOUNT DRAWER (opened by holding the logo) ---------- */
let acctTab = 'orders';
ACT['open-account'] = (el) => { closeLayer(el); openAccount(el.dataset.tab); };
async function openAccount(tab) { if (tab) acctTab = tab; await refreshSession(); const d = openDrawer('Account', '', 'left'); await paintAccount(d); }
async function paintAccount(d) {
  d = d || $('.drawer-layer'); const body = $('.win-body', d); const c = S.customer;
  if (!c) { const u = await API.demoUsers(); body.innerHTML = `<div class="accthead"><span class="av ph" style="width:56px;height:56px;font-size:24px">?</span><div><h3>Welcome</h3><div class="mono tiny">Sign in to track orders, save items and bid.</div></div></div><form class="pad col" id="siform"><label class="f">Name<input type="text" name="name" placeholder="Your name"></label><label class="f">Email<input type="email" name="email" placeholder="you@email.com"></label><div class="err" id="sierr"></div><button class="btn block ink" type="submit">Sign in / Sign up</button><div class="mono tiny upper muted" style="margin-top:10px">Demo accounts</div>${u.customers.map(x => `<button type="button" class="btn sm" data-act="demo-in" data-id="${x.id}">${esc(x.name)}</button>`).join('')}<div class="mono tiny muted">Production: replace with OTP / Google sign-in in api.js.</div></form>`; $('#siform', body).addEventListener('submit', async e => { e.preventDefault(); const f = new FormData(e.target); try { await API.signInCustomer(f.get('email'), f.get('name')); await refreshSession(); paintAccount(); route(); } catch (er) { $('#sierr', body).textContent = er.message; } }); return; }
  const tabs = [['orders', 'Orders'], ['profile', 'Profile'], ['addresses', 'Addresses'], ['wish', 'Saved'], ['help', 'Help']];
  let inner = '';
  if (acctTab === 'orders') {
    const os = await API.customerOrders(c.id);
    inner = os.length ? os.map(o => `<div class="card pad col gap-s" style="margin-bottom:14px;box-shadow:3px 3px 0 var(--ink)"><div class="row between"><b class="mono">${o.id}</b><span class="status ${o.status}">${o.status}</span></div><div class="mono tiny muted">${fmtDate(o.createdAt)} · ${esc(o.sellerName || '')}</div>${o.items.map(i => `<div class="minirow" style="padding:6px 0"><img src="${photoSrc(i.photo)}" style="width:40px;height:50px"><div class="grow tiny"><b>${esc(i.title)}</b></div><b>${money(i.price)}</b></div>`).join('')}${o.status === 'shipped' || o.status === 'delivered' ? `<div class="pill c" style="align-self:flex-start">🚚 ${esc(o.courier)} · ${esc(o.awb)}</div>` : ''}<div class="row between"><span class="tiny muted">${o.items.length} item(s)</span><b>${money(o.total)}</b></div></div>`).join('') : `<div class="empty"><b>No orders yet</b>Your orders show up here.</div>`;
  } else if (acctTab === 'profile') {
    inner = `<form class="col" id="pf"><div class="row">${avatar(c, 64)}<label class="btn sm">Change photo<input type="file" accept="image/*" hidden data-change="cust-pfp"></label></div><label class="f">Name<input type="text" name="name" value="${esc(c.name)}"></label><label class="f">Username<input type="text" name="username" value="${esc(c.username)}"></label><label class="f">Phone<input type="tel" name="phone" value="${esc(c.phone)}" maxlength="10"></label><label class="f">Email<input type="email" name="email" value="${esc(c.email)}"></label><label class="f">Default shipping address<textarea name="addr" style="min-height:70px">${esc(c.addresses[0]?.text || '')}</textarea></label><div class="grid2"><label class="f">Usual gender<select name="pg"><option value="">Any</option><option value="men" ${c.prefs.gender === 'men' ? 'selected' : ''}>Men</option><option value="women" ${c.prefs.gender === 'women' ? 'selected' : ''}>Women</option></select></label><label class="f">Usual size<select name="ps"><option value="">Any</option>${allSizes.map(x => `<option ${c.prefs.size === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div><div class="err" id="pferr"></div><button class="btn ink" type="submit">Save profile</button></form>`;
  } else if (acctTab === 'addresses') {
    inner = `<div class="col">${c.addresses.map(a => `<div class="card pad row between" style="box-shadow:3px 3px 0 var(--ink)"><div><b>${esc(a.label)}</b><div class="tiny">${esc(a.text)}</div></div><button class="btn sm ghost" data-act="addr-del" data-id="${a.id}">Remove</button></div>`).join('') || '<div class="empty">No saved addresses</div>'}<form id="af" class="col"><div class="grid2"><label class="f">Label<input type="text" name="label" placeholder="Home / Work"></label><label class="f grow">Address<input type="text" name="text" placeholder="Street, city, PIN"></label></div><button class="btn" type="submit">Add address</button></form></div>`;
  } else if (acctTab === 'wish') {
    const ls = await API.listingsByIds(c.wishlist); inner = ls.length ? ls.map(l => `<a class="minirow" style="text-decoration:none" href="#/item/${l.id}" data-act="close-layer"><img src="${coverOf(l)}"><div class="grow"><b>${esc(l.title)}</b><div>${priceHTML(l)}</div></div>${l.status === 'sold' ? '<span class="status sold">sold</span>' : ''}</a>`).join('') : `<div class="empty"><b>Nothing saved</b>Tap ♥ on any item.</div>`;
  } else {
    inner = `<div class="col"><h3>Help &amp; FAQ</h3>${[['Is shipping really free?', 'Yes. Sellers include shipping in the price.'], ['Why does the seller confirm my order?', 'Every piece is one of one. The seller confirms it is still in hand before packing.'], ['How do bids work?', 'You place a bid. The seller reviews all bids and chooses one. Nothing is charged until they accept.'], ['Can I return a thrifted item?', 'See Terms & Policies for the return window and what counts as a flaw.']].map(([q, a]) => `<details class="card pad" style="box-shadow:3px 3px 0 var(--ink)"><summary><b>${q}</b></summary><p>${a}</p></details>`).join('')}<a class="btn yellow" href="mailto:${esc(CFG.brand.email)}">Email support</a></div>`;
  }
  body.innerHTML = `<div class="accthead">${avatar(c, 64)}<div class="grow"><h3>${esc(c.name)}</h3><div class="mono tiny">@${esc(c.username)}</div></div><button class="btn sm" data-act="sign-out">Sign out</button></div><div class="tabs">${tabs.map(([k, v]) => `<button class="${acctTab === k ? 'on' : ''}" data-act="acct-tab" data-tab="${k}">${v}</button>`).join('')}</div><div class="pad">${inner}</div>`;
  const pf = $('#pf', body); if (pf) pf.addEventListener('submit', async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { if (f.phone && !/^\d{10}$/.test(f.phone)) throw new Error('Phone must be 10 digits.'); if (!f.name.trim()) throw new Error('Name is required.'); const addrs = [...c.addresses]; if (f.addr.trim()) { if (addrs[0]) addrs[0] = { ...addrs[0], text: f.addr }; else addrs.push({ id: uid('a'), label: 'Home', text: f.addr }); } await API.updateCustomer({ name: f.name, username: f.username, phone: f.phone, email: f.email, addresses: addrs, prefs: { gender: f.pg, size: f.ps } }); await refreshSession(); toast('Profile saved'); paintAccount(); } catch (er) { $('#pferr', body).textContent = er.message; } });
  const af = $('#af', body); if (af) af.addEventListener('submit', async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); if (!f.text.trim()) return toast('Enter an address', 'err'); await API.updateCustomer({ addresses: [...c.addresses, { id: uid('a'), label: f.label || 'Address', text: f.text }] }); await refreshSession(); paintAccount(); });
}
ACT['acct-tab'] = el => { acctTab = el.dataset.tab; paintAccount(); };
ACT['demo-in'] = async el => { await API.signInCustomer(el.dataset.id); await refreshSession(); paintAccount(); route(); };
ACT['sign-out'] = async () => { await API.signOutCustomer(); await refreshSession(); paintAccount(); route(); };
ACT['addr-del'] = async el => { await API.updateCustomer({ addresses: S.customer.addresses.filter(a => a.id !== el.dataset.id) }); await refreshSession(); paintAccount(); };
CHG['cust-pfp'] = async el => { const img = await Uploads.image(el.files[0]); await API.updateCustomer({ pfp: img }); await refreshSession(); paintAccount(); };
