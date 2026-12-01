/* ============================================================
   core.js — config, helpers, generated placeholder photos
   Edit CFG to rebrand. Everything else reads from here.
   ============================================================ */
const CFG = {
  brand: { name: 'GRAILYARD', tagline: 'thrift · street · grails', instagram: 'https://instagram.com/yourplatform', email: 'hello@yourplatform.com' },
  currency: '₹',
  feePercent: 0,            // platform commission. 0 = sellers keep everything.
  minPhotos: 1, maxPhotos: 20, maxVideoMB: 5, maxWords: 800,
  men: ['T-Shirts','Shirts','Jackets','Hoodies','Sweatshirts','Sweaters','Jerseys','Jeans','Shorts','Trousers','Shoes','Sandals & Slippers','Bags','Jewellery','Belts','Caps'],
  women: ['Tshirt','Shirt','Tops','Jersey','Bodysuit','Corset','Tank Top','Blouse','Polo','Vest','Dress','Jacket','Sweatshirt','Hoodie','Coat','Windbreaker','Sweater','Cardigan','Short','Boxer','Skirt','Skorts','Culottes','Leggings','Pajama','Jeans','Cargo','Pant','Track Pant','Jogger','Shoes','Belt','Hat'],
  tags: ['vintage','street culture','y2k','archive','workwear','grunge','skate','designer','one-of-one','bootleg','band tee','sportswear','denim','oversized'],
  couriers: ['Delhivery','Blue Dart','DTDC','India Post','Ecom Express','Xpressbees','Shadowfax','Shiprocket','Other'],
  fits: ['True to size','Oversized','Boxy','Cropped','Slim','Relaxed','Baggy','Straight','Wide leg'],
  conditions: { 1: 'Heavily worn / flawed', 2: 'Worn, visible flaws', 3: 'Good, light wear', 4: 'Great, barely worn', 5: 'Deadstock / Mint' },
  sizes: {
    top: ['XS','S','M','L','XL','XXL','3XL'],
    bottom: ['26','28','30','32','34','36','38','40','S','M','L','XL'],
    shoe: ['UK 5','UK 6','UK 7','UK 8','UK 9','UK 10','UK 11','UK 12'],
    belt: ['S (28-30)','M (32-34)','L (36-38)','XL (40-42)'],
    cap: ['One size','S/M','L/XL'],
    bag: ['One size'],
    jewel: ['One size']
  }
};
const BOTTOMS = ['Jeans','Shorts','Trousers','Short','Boxer','Skirt','Skorts','Culottes','Leggings','Pajama','Cargo','Pant','Track Pant','Jogger'];
function catType(cat) {
  if (BOTTOMS.includes(cat)) return 'bottom';
  if (['Shoes','Sandals & Slippers'].includes(cat)) return 'shoe';
  if (['Belts','Belt'].includes(cat)) return 'belt';
  if (['Caps','Hat'].includes(cat)) return 'cap';
  if (cat === 'Bags') return 'bag';
  if (cat === 'Jewellery') return 'jewel';
  return 'top';
}
const allSizes = [...new Set(Object.values(CFG.sizes).flat())];
const catsFor = g => g === 'men' ? CFG.men : g === 'women' ? CFG.women : [...new Set([...CFG.men, ...CFG.women])];

/* ---------- tiny helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => CFG.currency + Number(n || 0).toLocaleString('en-IN');
const uid = p => p + Math.random().toString(36).slice(2, 8);
const wordCount = t => (t.trim().match(/\S+/g) || []).length;
const fmtDate = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtDT = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function rng(seed) { let a = hash(seed); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function seededShuffle(arr, seed) { const r = rng(seed), a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function weekKey(d = new Date()) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-W' + Math.ceil(((t - y) / 864e5 + 1) / 7); }
const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);

/* ---------- generated placeholder photos (swap for real uploads) ---------- */
const BG = ['#FAF1EA', '#F2F2F2', '#6B6D76', '#383838'];
const FG = ['#121412', '#4A3331', '#383838', '#6B6D76'];
const SHAPES = {
  top: 'M30 20 L42 14 Q50 22 58 14 L70 20 L86 38 L75 47 L68 40 L68 86 L32 86 L32 40 L25 47 L14 38 Z',
  bottom: 'M32 12 H68 L73 90 H54 L50 42 L46 90 H27 Z',
  shoe: 'M12 64 Q12 42 30 42 L44 50 Q56 56 70 56 Q92 56 92 70 V78 H12 Z',
  bag: 'M24 42 H76 L80 86 H20 Z',
  cap: 'M20 60 Q20 28 50 28 Q80 28 80 60 Z M58 60 H94 Q94 70 70 68 Z',
  jewel: 'M50 28 a22 22 0 1 0 0.1 0 Z',
  belt: 'M8 44 H92 V58 H8 Z'
};
const photoCache = {};
function genPhoto(spec) {
  if (photoCache[spec]) return photoCache[spec];
  const [, seed, type, idxS] = spec.split(':'); const idx = +idxS;
  const r = rng(seed); const bg = BG[Math.floor(r() * BG.length)], fg = FG[Math.floor(r() * FG.length)];
  const bg2 = BG[(BG.indexOf(bg) + 1 + idx) % BG.length];
  const bgc = idx % 3 === 2 ? '#FAF1EA' : bg;
  const zoom = idx === 2 ? 2.4 : 1, rot = idx > 3 ? (idx * 17 % 30) - 15 : 0, flip = idx === 1 ? -1 : 1;
  const sc = 3.2 * zoom, ox = 200 - 50 * sc * flip, oy = idx === 2 ? 40 : 90;
  let extra = '';
  if (type === 'top') extra = `<path d="M50 14 V86" stroke="#FAF1EA" stroke-width="1.2" opacity=".35"/><rect x="38" y="52" width="10" height="10" fill="${bg2}" stroke="#121412" stroke-width="1"/>`;
  if (type === 'bottom') extra = `<path d="M32 22 H68 M50 42 V30" stroke="#FAF1EA" stroke-width="1" opacity=".45"/><rect x="36" y="26" width="9" height="9" fill="none" stroke="#FAF1EA" stroke-width="1" opacity=".5"/>`;
  if (type === 'shoe') extra = `<rect x="12" y="74" width="80" height="6" fill="#FAF1EA" stroke="#121412" stroke-width="1.5"/><path d="M34 46 L38 56 M44 50 L48 58 M54 53 L58 60" stroke="#FAF1EA" stroke-width="2"/>`;
  if (type === 'bag') extra = `<path d="M38 42 Q38 20 50 20 Q62 20 62 42" fill="none" stroke="#121412" stroke-width="3"/>`;
  if (type === 'jewel') extra = `<path d="M50 50 L50 66 M44 66 H56" stroke="#121412" stroke-width="3"/><circle cx="50" cy="72" r="6" fill="${bg2}" stroke="#121412" stroke-width="2"/>`;
  const fillAttr = type === 'jewel' ? `fill="none" stroke="${fg}" stroke-width="4"` : `fill="${fg}" stroke="#121412" stroke-width="1.6"`;
  const label = ['FRONT', 'BACK', 'DETAIL', 'TAG', 'FLAT LAY', 'WORN', 'FLAW CHECK', 'STITCH', 'LABEL', 'SIDE', 'EXTRA', 'EXTRA'][idx] || 'PHOTO';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="${bgc}"/><g transform="translate(${ox} ${oy}) rotate(${rot} ${50 * sc} ${50 * sc}) scale(${sc * flip} ${sc})"><path d="${SHAPES[type] || SHAPES.top}" ${fillAttr}/>${extra}</g><rect x="16" y="452" width="${label.length * 11 + 22}" height="30" fill="#76FF03" stroke="#121412" stroke-width="1.5"/><text x="27" y="473" font-family="Arial, sans-serif" font-weight="700" font-size="16" fill="#121412">${label}</text></svg>`;
  return photoCache[spec] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const photoSrc = p => (typeof p === 'string' && p.startsWith('g:')) ? genPhoto(p) : p;
function genPhotos(seed, type, n = 10) { return Array.from({ length: n }, (_, i) => `g:${seed}:${type}:${i}`); }
const coverOf = l => photoSrc(l.photos[l.coverIdx || 0] || l.photos[0]);

/* ---------- UI primitives ---------- */
const ACT = {};   // click actions: <button data-act="name" data-id="..">
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const fn = ACT[t.dataset.act]; if (fn) { if (!(t.tagName === 'A' && t.getAttribute('href'))) e.preventDefault(); Promise.resolve(fn(t, e)).catch(err => { console.error(err); toast(err.message || 'Something went wrong', 'err'); }); }
});
function toast(msg, kind = 'ok') {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; box.appendChild(t);
  requestAnimationFrame(() => t.classList.add('in')); setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, 2800);
}
function winBar(title, closeAct = 'close-layer') { return `<div class="win-bar"><button class="win-back" type="button" data-act="${closeAct}">← Back</button><span class="dots"><i class="d r" data-act="${closeAct}"></i><i class="d y"></i><i class="d g"></i></span><span class="win-title">${esc(title)}</span></div>`; }
function openModal(title, html, opts = {}) {
  const w = document.createElement('div'); w.className = 'layer modal-layer'; w.innerHTML = `<div class="scrim" data-act="close-layer"></div><div class="win modal ${opts.cls || ''}" role="dialog" aria-label="${esc(title)}">${winBar(title)}<div class="win-body">${html}</div></div>`;
  document.body.appendChild(w); requestAnimationFrame(() => w.classList.add('in')); try { history.pushState({ grailLayer: true }, ''); } catch (e) {} return w;
}
function openDrawer(title, html, side = 'left', cls = '') {
  $$('.drawer-layer').forEach(x => x.remove());
  const w = document.createElement('div'); w.className = 'layer drawer-layer'; w.innerHTML = `<div class="scrim" data-act="close-layer"></div><aside class="win drawer ${side} ${cls}">${winBar(title)}<div class="win-body">${html}</div></aside>`;
  document.body.appendChild(w); requestAnimationFrame(() => w.classList.add('in')); try { history.pushState({ grailLayer: true }, ''); } catch (e) {} return w;
}
function closeLayer(el) {
  const l = el ? el.closest('.layer') : $('.layer:last-of-type'); if (!l) return;
  l.classList.remove('in'); setTimeout(() => l.remove(), 260);
  if (el && history.state && history.state.grailLayer) history.back(); // keep browser history in step with the open layer
}
// phone/browser back closes the open drawer or popup instead of leaving the site
window.addEventListener('popstate', () => { const ls = $$('.layer'); if (ls.length) { const l = ls[ls.length - 1]; l.classList.remove('in'); setTimeout(() => l.remove(), 260); } });
ACT['close-layer'] = el => closeLayer(el);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const ls = $$('.layer'); if (ls.length) closeLayer(ls[ls.length - 1]); } });
function confirmBox(msg, okLabel = 'Confirm') { return new Promise(res => { const m = openModal('Confirm', `<p class="pad">${esc(msg)}</p><div class="row end pad"><button class="btn ghost" data-c="0">Cancel</button><button class="btn ink" data-c="1">${esc(okLabel)}</button></div>`, { cls: 'sm' }); m.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { closeLayer(m); res(b.dataset.c === '1'); } }); }); }
const stickerBadge = (txt, cls = '') => `<span class="sticker ${cls}">${esc(txt)}</span>`;
const tag = (txt, cls = '') => `<span class="pill ${cls}">[${esc(txt)}]</span>`;
const avatar = (o, size = 40) => o && o.pfp ? `<img class="av" style="width:${size}px;height:${size}px" src="${photoSrc(o.pfp)}" alt="">` : `<span class="av ph" style="width:${size}px;height:${size}px;font-size:${size * .42}px">${esc((o?.name || '?')[0].toUpperCase())}</span>`;
function readImage(file, max = 900, q = .72) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej; fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', q)); }; im.src = fr.result; }; fr.readAsDataURL(file); });
}

const CHG = {}, INP = {};   // change / input handlers: <input data-change="name">
document.addEventListener('change', e => { const t = e.target.closest('[data-change]'); if (t && CHG[t.dataset.change]) Promise.resolve(CHG[t.dataset.change](t, e)).catch(err => { console.error(err); toast(err.message || 'Something went wrong', 'err'); }); });
document.addEventListener('input', e => { const t = e.target.closest('[data-input]'); if (t && INP[t.dataset.input]) INP[t.dataset.input](t, e); });
const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

/* ---------- typography: keep headings as normal text (no per-letter effects) ---------- */
function funnify(root) {
  if (!root) return;
  root.querySelectorAll('h1, h2').forEach(h => {
    h.removeAttribute('aria-label');
    delete h.dataset.fun;
  });
}

// line icons drawn in code (replace emoji so the top bar looks consistent)
const ICON_USER = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>';
const ICON_BAG = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>';
