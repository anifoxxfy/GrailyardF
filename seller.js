/* ============================================================
   seller.js — Seller Studio (dashboard, listings, orders, payouts, drops, profile)
   ============================================================ */
const PAGES = [['dashboard', '🏠', 'Dashboard'], ['listings', '👕', 'Listings'], ['orders', '📦', 'Orders'], ['payouts', '💸', 'Payouts'], ['drops', '⚡', 'Drops'], ['profile', '⚙️', 'Profile']];

async function mountStudio(page) {
  document.body.className = 'studio-body';
  if (!S.seller) return mountSellerLogin();
  const orders = await API.sellerOrders(S.seller.id), pend = orders.filter(o => o.status === 'pending').length;
  $('#app').innerHTML = `<div class="studio"><nav class="side"><div class="brand">${esc(CFG.brand.name)}<span class="mono tiny" style="display:block;color:#999;font-size:10px">SELLER STUDIO</span></div>
    ${PAGES.map(([k, ic, n]) => `<a href="#/seller/${k}" class="${page === k ? 'on' : ''}">${ic} <span class="lbl">${n}</span>${k === 'orders' && pend ? `<span class="badge">${pend}</span>` : ''}</a>`).join('')}
    <div class="grow"></div><a href="#/store/${S.seller.handle}">🔗 <span class="lbl">My storefront</span></a><a href="#/">🛍 <span class="lbl">Shopper view</span></a><a data-act="seller-out">↩ <span class="lbl">Sign out</span></a></nav>
    <section class="main-pane view-in" id="pane"></section></div>`;
  const pane = $('#pane'), fn = { dashboard: sDashboard, listings: sListings, orders: sOrders, payouts: sPayouts, drops: sDrops, profile: sProfile }[page] || sDashboard;
  await fn(pane, orders);
}
async function mountSellerLogin() {
  const u = await API.demoUsers();
  $('#app').innerHTML = `<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px"><div class="win" style="width:min(460px,96vw)">${winBar('Seller sign-in', 'none')}<div class="pad col"><h1 style="font-size:44px">Seller Studio</h1><p class="muted">Pick a demo store to explore. In production this is your seller login.</p>${u.sellers.map(s => `<button class="btn" data-act="seller-in" data-id="${s.id}">${esc(s.name)} <span class="mono tiny muted">/${s.handle}</span></button>`).join('')}<a href="#/" class="btn ghost">← Back to shop</a></div></div></div>`;
}
ACT['seller-in'] = async el => { await API.signInSeller(el.dataset.id); await refreshSession(); route(); };
ACT['seller-out'] = async () => { await API.signOutSeller(); await refreshSession(); go('#/'); };
const head = (t, right = '') => `<div class="top"><h1>${t}</h1><div class="row">${right}</div></div>`;

/* ---------- DASHBOARD ---------- */
async function sDashboard(pane, orders) {
  const s = await API.getSeller(S.seller.id), ls = await API.sellerListings(s.id), ds = await API.sellerDrops(s.id), po = await API.payouts(s.id);
  const url = storeUrl(s.handle), active = ls.filter(l => l.status === 'active').length, bids = ls.filter(l => l.mode === 'bid' && l.status === 'active').length;
  pane.innerHTML = `${head('Dashboard', `<a class="btn" href="#/store/${s.handle}">Preview storefront ↗</a>`)}
  <div class="card idcard" style="background:var(--yellow);background-image:var(--halftone)">${avatar(s, 96)}<div class="grow col gap-s"><div class="row"><h2 class="nofun">${esc(s.name)}</h2><button class="btn sm" data-act="quick-edit">Edit</button></div><p style="margin:0">${esc(s.bio)}</p>
    <div class="linkbox"><span class="grow" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(url)}</span><button class="btn sm yellow" data-act="copy-store" data-handle="${s.handle}">Copy link</button></div><span class="mono tiny">Put this link in your Instagram bio.</span></div></div>
  <div class="stats"><div class="stat"><b>${active}</b><span>Active listings</span></div><div class="stat"><b>${orders.filter(o => o.status === 'pending').length}</b><span>Pending orders</span></div><div class="stat"><b>${ds.filter(d => d.live).length} / ${bids}</b><span>Live drops / live bids</span></div><div class="stat"><b>${money(po.pending)}</b><span>Pending payout</span></div></div>
  <div class="grid2"><div class="card pad"><h3>Latest orders</h3>${orders.slice(0, 4).map(o => `<div class="minirow"><div class="grow"><b class="mono">${o.id}</b> <span class="tiny muted">${esc(o.customer.name)}</span></div><span class="status ${o.status}">${o.status}</span></div>`).join('') || '<div class="empty">None yet</div>'}<a class="btn sm" style="margin-top:10px" href="#/seller/orders">All orders →</a></div>
  <div class="card pad"><h3>Quick actions</h3><div class="col" style="margin-top:10px"><a class="btn pink" href="#/seller/listings" data-act="new-listing">+ New listing</a><a class="btn yellow" href="#/seller/drops" data-act="new-drop">+ New drop</a></div></div></div>`;
}
ACT['quick-edit'] = () => go('#/seller/profile');

/* ---------- LISTINGS ---------- */
let LFILTER = 'all';
async function sListings(pane) {
  const ls = await API.sellerListings(S.seller.id), f = LFILTER, shown = ls.filter(l => f === 'all' || l.status === f);
  pane.innerHTML = `${head('Listings', `<button class="btn pink" data-act="new-listing">+ New listing</button>`)}
  <div class="chips" style="margin-bottom:16px">${['all', 'active', 'draft', 'sold'].map(k => `<button class="chip ${f === k ? 'on' : ''}" data-act="lfilter" data-k="${k}">${k} (${k === 'all' ? ls.length : ls.filter(l => l.status === k).length})</button>`).join('')}</div>
  <div class="card" style="overflow:auto"><table class="t"><thead><tr><th></th><th>Item</th><th>Status</th><th>Price / Bid</th><th>Photos</th><th></th></tr></thead><tbody>${shown.map(l => `<tr><td><img src="${coverOf(l)}" style="width:48px;height:60px;object-fit:cover;border:2px solid var(--ink);border-radius:4px"></td><td><b>${esc(l.title)}</b> ${l.grail ? tag('GRAIL', 'p') : ''}<div class="mono tiny muted">${l.gender} · ${esc(l.category)} · ${esc(l.size)} · ${stars(l.condition)}</div></td><td><span class="status ${l.status}">${l.status}</span></td><td>${l.mode === 'bid' ? `<b>Bid</b> min ${money(l.minBid)}<br><button class="btn sm cyan" data-act="manage-bids" data-id="${l.id}">${l.bidCount} bid${l.bidCount === 1 ? '' : 's'} · review</button>` : `${l.originalPrice ? `<s class="muted">${money(l.originalPrice)}</s> ` : ''}<b>${money(l.price)}</b>${l.originalPrice ? ' ' + tag('ON DISCOUNT', 'y') : ''}`}</td><td class="mono">${l.photos.length}${l.photos.length < CFG.minPhotos ? ' ⚠' : ''}</td><td><div class="row" style="gap:6px"><button class="btn sm" data-act="edit-listing" data-id="${l.id}">Edit</button>${l.status !== 'sold' ? `<button class="btn sm" data-act="toggle-status" data-id="${l.id}">${l.status === 'active' ? 'Unpublish' : 'Publish'}</button>` : ''}<button class="btn sm ghost" data-act="del-listing" data-id="${l.id}">🗑</button></div></td></tr>`).join('') || '<tr><td colspan="6"><div class="empty"><b>No listings</b>Create your first one.</div></td></tr>'}</tbody></table></div>`;
}
ACT.lfilter = el => { LFILTER = el.dataset.k; route(); };
ACT['toggle-status'] = async el => { const l = (await API.sellerListings(S.seller.id)).find(x => x.id === el.dataset.id); delete l.bidCount; await API.saveListing({ ...l, status: l.status === 'active' ? 'draft' : 'active' }); toast(l.status === 'active' ? 'Moved to drafts' : 'Published'); route(); };
ACT['del-listing'] = async el => { if (await confirmBox('Remove this listing for good?', 'Remove')) { await API.deleteListing(el.dataset.id); route(); } };
ACT['manage-bids'] = async el => {
  const l = await API.getListing(el.dataset.id);
  const m = openModal('Bids: ' + l.title, `<div class="pad col"><p class="muted tiny mono">This item stays unsold while bidding is open. Customers see the bid history. You decide if and when to sell.</p>${l.bids.length ? `<div class="bidlist" style="max-height:none">${l.bids.map((b, i) => `<div style="align-items:center"><span>@${esc(b.name)} · ${fmtDT(b.at)}</span><span>${money(b.amount)} ${l.status === 'active' ? `<button class="btn sm ${i ? '' : 'pink'}" data-act="accept-bid" data-l="${l.id}" data-b="${b.id}">Accept</button>` : ''}</span></div>`).join('')}</div>` : '<div class="empty"><b>No bids yet</b></div>'}</div>`, { cls: 'sm' });
};
ACT['accept-bid'] = async el => { if (!await confirmBox('Accept this bid and sell the item? An order will be created for this customer.', 'Accept & sell')) return; await API.acceptBid(el.dataset.l, el.dataset.b); closeLayer(el); toast('Sold! Order created in Processing.'); route(); };

/* ----- listing form ----- */
let LF = null, LFcb = null;
const blankListing = () => ({ title: '', grail: false, gender: 'men', category: '', condition: 4, size: '', length: '', chest: '', waist: '', inseam: '', fit: '', desc: '', mode: 'fixed', price: '', minBid: '', originalPrice: null, status: 'active', tags: [], photos: [], coverIdx: 0, video: null, sellerId: S.seller.id });
ACT['new-listing'] = (el, e) => { openListingForm(blankListing()); };
ACT['edit-listing'] = async el => { const l = (await API.sellerListings(S.seller.id)).find(x => x.id === el.dataset.id); delete l.bidCount; openListingForm(l); };
let lfModal = null;
function openListingForm(l, cb) {
  LF = JSON.parse(JSON.stringify(l)); LFcb = cb || null; LF._edit = !!l.id;
  lfModal = openModal(LF._edit ? 'Edit listing' : 'New listing', '<div id="lfroot"></div>', { cls: 'xl' }); paintLF();
}
function paintLF() {
  const root = $('#lfroot'); if (!root) return; const body = root.closest('.win-body'), st = body.scrollTop, l = LF, t = l.category ? catType(l.category) : 'top';
  const sizes = CFG.sizes[t] || [], wc = wordCount(l.desc), cats = catsFor(l.gender);
  const meas = { top: [['chest', 'Chest (in)'], ['length', 'Length (in)']], bottom: [['waist', 'Waist (in)'], ['inseam', 'Inseam (in)'], ['length', 'Length (in)']], shoe: [['length', 'Insole length (cm)']], belt: [['length', 'Length (in)']], cap: [], bag: [['length', 'Height (in)']], jewel: [['length', 'Length (in)']] }[t] || [];
  root.innerHTML = `<div class="pad col" style="gap:22px">
  <section><h3>1 · Photos &amp; video</h3><div class="row between" style="margin:8px 0"><span class="mono tiny">${l.photos.length} / min ${CFG.minPhotos} photos</span><div class="meter ${l.photos.length >= CFG.minPhotos ? 'ok' : ''}" style="width:240px"><i style="width:${Math.min(100, l.photos.length / CFG.minPhotos * 100)}%"></i></div></div>
    <label class="dropzone" id="dz" style="display:block">Drag &amp; drop photos here, or click to browse<input type="file" accept="image/*" multiple hidden data-change="lf-photos"></label>
    <div class="photogrid" id="pg" style="margin-top:12px">${l.photos.map((p, i) => `<div class="ph-item" draggable="true" data-i="${i}"><img src="${photoSrc(p)}" alt=""><span class="n">${i + 1}</span><button class="btn sm x" type="button" data-act="lf-rm" data-i="${i}" aria-label="Delete">✕</button>${i === l.coverIdx ? '<span class="pill y cv">COVER</span>' : `<button class="btn sm cv" type="button" data-act="lf-cover" data-i="${i}">Cover</button>`}</div>`).join('')}</div>
    <div class="row wrap" style="margin-top:10px"><button class="btn sm" type="button" data-act="lf-sample">+ Add 10 sample photos (demo)</button><span class="mono tiny muted">Drag to reorder. First photo is the cover unless you pick another.</span></div>
    <div class="row" style="margin-top:14px"><label class="btn sm cyan">🎬 ${l.video ? 'Replace video' : 'Add video'} (max ${CFG.maxVideoMB} MB)<input type="file" accept="video/*" hidden data-change="lf-video"></label>${l.video ? `<span class="pill">VIDEO ADDED</span><button class="btn sm ghost" type="button" data-act="lf-vrm">Remove</button>` : ''}<span class="err" id="verr"></span></div></section>
  <section class="col"><h3>2 · Details</h3>
    <label class="row" style="cursor:pointer"><input type="checkbox" ${l.grail ? 'checked' : ''} data-change="lf-chk" style="width:22px;height:22px;accent-color:var(--pink)"> <b>Rare Grail</b> <span class="muted tiny">(gets the glow + shows in Rare Grails)</span></label>
    <label class="f">Title<input type="text" data-input="lf" data-k="title" value="${esc(l.title)}" placeholder="e.g. Carhartt Detroit Jacket 90s"></label>
    <div class="grid3"><div class="col gap-s"><span class="mono tiny upper"><b>Gender</b></span><div class="toggle">${['men', 'women'].map(g => `<button type="button" class="${l.gender === g ? 'on' : ''}" data-act="lf-gender" data-v="${g}">${g}</button>`).join('')}</div></div>
      <label class="f">Category<select data-change="lf-cat"><option value="">Select...</option>${cats.map(c => `<option ${l.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <div class="col gap-s"><span class="mono tiny upper"><b>Condition</b></span><div class="starpick">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= l.condition ? 'on' : ''}" data-act="lf-star" data-n="${n}" aria-label="${n} star">★</button>`).join('')}</div><span class="mono tiny">${l.condition}★ ${esc(CFG.conditions[l.condition])}</span></div></div></section>
  <section class="col"><h3>3 · Size &amp; fit</h3>${l.category ? `<div class="chips">${sizes.map(s => `<button type="button" class="chip ${l.size === s ? 'on' : ''}" data-act="lf-size" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : '<p class="muted mono tiny">Pick a category first to see its size chart.</p>'}
    <div class="grid3">${meas.map(([k, n]) => `<label class="f">${n}<input type="number" step="0.5" min="0" data-input="lf" data-k="${k}" value="${esc(l[k])}"></label>`).join('')}<label class="f">Fit notes<input type="text" data-input="lf" data-k="fit" value="${esc(l.fit)}" placeholder="Boxy, cropped, oversized..."></label></div>
    <div class="chips">${CFG.fits.map(f => `<button type="button" class="chip ${l.fit === f ? 'on' : ''}" data-act="lf-fit" data-v="${f}">${f}</button>`).join('')}</div></section>
  <section class="col"><h3>4 · Description</h3><textarea id="lfdesc" data-input="lf" data-k="desc" style="min-height:190px" placeholder="Describe the item: fabric, condition, flaws, fit...">${esc(l.desc)}</textarea><div class="row between"><span class="mono tiny" id="wc" style="${wc > CFG.maxWords ? 'color:var(--red);font-weight:700' : ''}">${wc} / ${CFG.maxWords} words</span></div></section>
  <section class="col"><h3>5 · Price</h3><div class="toggle" style="align-self:flex-start"><button type="button" class="${l.mode === 'fixed' ? 'on' : ''}" data-act="lf-mode" data-v="fixed">Fixed price</button><button type="button" class="${l.mode === 'bid' ? 'on' : ''}" data-act="lf-mode" data-v="bid">Bid</button></div>
    ${l.mode === 'fixed' ? `<label class="f" style="max-width:260px">Price (${CFG.currency})<input type="number" min="1" data-input="lf" data-k="price" value="${esc(l.price)}"></label>${l.originalPrice ? `<div class="pill y" style="align-self:flex-start">Currently on discount from ${money(l.originalPrice)}</div>` : ''}<span class="mono tiny muted">${LF._edit ? 'Lower the price on a live item and shoppers automatically see the old price struck through with a discount badge.' : 'Set your selling price. Shipping is shown as free to shoppers.'}</span>` : `<label class="f" style="max-width:260px">Minimum bid (${CFG.currency})<input type="number" min="1" data-input="lf" data-k="minBid" value="${esc(l.minBid)}"></label><span class="mono tiny muted">Bid items are not sold automatically. Shoppers see the bid history and you choose whether to accept a bid.</span>`}</section>
  <section class="col"><h3>6 · Tags</h3><div class="chips">${[...new Set([...CFG.tags, ...l.tags])].map(t => `<button type="button" class="chip ${l.tags.includes(t) ? 'on' : ''}" data-act="lf-tag" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div><div class="row"><input type="text" id="newtag" placeholder="Custom tag..." style="max-width:220px"><button class="btn sm" type="button" data-act="lf-addtag">Add</button></div></section>
  <div class="err" id="lferr"></div>
  <div class="row end" style="position:sticky;bottom:-1px;background:#fff;padding:12px 0;border-top:var(--line)"><button class="btn" type="button" data-act="lf-save" data-s="draft">Save as draft</button><button class="btn pink" type="button" data-act="lf-save" data-s="active">${LF._edit && l.status === 'active' ? 'Save changes' : 'Publish listing'}</button></div></div>`;
  body.scrollTop = st; bindPhotoDnD();
}
function bindPhotoDnD() {
  const dz = $('#dz'); let from = null;
  ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, () => dz.classList.remove('over')));
  dz.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) addPhotos([...e.dataTransfer.files]); });
  $$('.ph-item').forEach(it => {
    it.addEventListener('dragstart', e => { from = +it.dataset.i; it.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(from)); } catch (x) { } });
    it.addEventListener('dragend', () => it.classList.remove('drag')); it.addEventListener('dragover', e => { e.preventDefault(); it.classList.add('over'); }); it.addEventListener('dragleave', () => it.classList.remove('over'));
    it.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); const to = +it.dataset.i; if (from === null || from === to) return; const cover = LF.photos[LF.coverIdx]; const [m] = LF.photos.splice(from, 1); LF.photos.splice(to, 0, m); LF.coverIdx = Math.max(0, LF.photos.indexOf(cover)); from = null; paintLF(); });
  });
}
async function addPhotos(files) {
  files = files.filter(f => f.type.startsWith('image/')); const room = CFG.maxPhotos - LF.photos.length; if (files.length > room) toast(`Max ${CFG.maxPhotos} photos. Extra ones skipped.`, 'err');
  for (const f of files.slice(0, room)) LF.photos.push(await Uploads.image(f)); paintLF();
}
INP.lf = el => { const k = el.dataset.k; LF[k] = el.value; if (k === 'desc') { const n = wordCount(el.value), w = $('#wc'); w.textContent = `${n} / ${CFG.maxWords} words`; w.style.cssText = n > CFG.maxWords ? 'color:var(--red);font-weight:700' : ''; } };
CHG['lf-photos'] = el => addPhotos([...el.files]);
CHG['lf-video'] = async el => { try { LF.video = await Uploads.video(el.files[0]); paintLF(); } catch (e) { el.value = ''; $('#verr').textContent = e.message; toast(e.message, 'err'); } };
CHG['lf-chk'] = el => { LF.grail = el.checked; };
CHG['lf-cat'] = el => { LF.category = el.value; const t = catType(el.value); if (!CFG.sizes[t].includes(LF.size)) LF.size = CFG.sizes[t].length === 1 ? CFG.sizes[t][0] : ''; paintLF(); };
ACT['lf-gender'] = el => { if (LF.gender !== el.dataset.v) { LF.gender = el.dataset.v; LF.category = ''; LF.size = ''; paintLF(); } };
ACT['lf-star'] = el => { LF.condition = +el.dataset.n; paintLF(); };
ACT['lf-size'] = el => { LF.size = el.dataset.v; paintLF(); };
ACT['lf-fit'] = el => { LF.fit = el.dataset.v; paintLF(); };
ACT['lf-mode'] = el => { LF.mode = el.dataset.v; paintLF(); };
ACT['lf-tag'] = el => { const t = el.dataset.v, i = LF.tags.indexOf(t); i < 0 ? LF.tags.push(t) : LF.tags.splice(i, 1); paintLF(); };
ACT['lf-addtag'] = () => { const v = $('#newtag').value.trim().toLowerCase(); if (v && !LF.tags.includes(v)) LF.tags.push(v); paintLF(); };
ACT['lf-rm'] = el => { const i = +el.dataset.i; LF.photos.splice(i, 1); if (LF.coverIdx >= LF.photos.length) LF.coverIdx = 0; else if (i < LF.coverIdx) LF.coverIdx--; paintLF(); };
ACT['lf-cover'] = el => { LF.coverIdx = +el.dataset.i; paintLF(); };
ACT['lf-vrm'] = () => { LF.video = null; paintLF(); };
ACT['lf-sample'] = () => { const t = catType(LF.category || 'Jackets'), seed = uid('s'); LF.photos.push(...genPhotos(seed, t, 10).slice(0, CFG.maxPhotos - LF.photos.length)); paintLF(); };
ACT['lf-save'] = async el => {
  const data = { ...LF }; delete data._edit; data.status = el.dataset.s;
  try {
    if (data.status === 'draft' && !data.title.trim()) throw new Error('Give it a title first.');
    if (data.status === 'draft') { if (data.mode === 'fixed' && !(+data.price > 0)) data.price = data.price || 1; if (data.mode === 'bid' && !(+data.minBid > 0)) data.minBid = data.minBid || 1; if (!data.category) data.category = catsFor(data.gender)[0]; }
    if (!data.size && data.status === 'active') throw new Error('Pick a size.');
    if (data.status === 'active' && !data.category) throw new Error('Pick a category.');
    const saved = await API.saveListing(data); closeLayer(el); toast(data.status === 'active' ? 'Listing live!' : 'Draft saved'); if (LFcb) LFcb(saved); else route();
  } catch (e) { $('#lferr').textContent = e.message; $('#lferr').scrollIntoView({ block: 'center' }); }
};

/* ---------- ORDERS ---------- */
let OTAB = 'pending';
async function sOrders(pane, orders) {
  const tabs = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'], shown = orders.filter(o => o.status === OTAB);
  pane.innerHTML = `${head('Orders')}<div class="tabs" style="border:var(--line);border-radius:10px;margin-bottom:20px;background:#fff">${tabs.map(t => `<button class="${OTAB === t ? 'on' : ''}" data-act="otab" data-t="${t}">${t} (${orders.filter(o => o.status === t).length})</button>`).join('')}</div>
  ${shown.map(o => { const n = o.items.reduce((s, i) => s + i.qty, 0); return `<div class="ordercard"><div class="col gap-s"><div class="row"><b class="mono">${o.id}</b><span class="status ${o.status}">${o.status}</span>${n > 1 ? `<span class="qtybadge">${n} ITEMS</span>` : ''}</div><div class="mono tiny muted">${fmtDT(o.createdAt)} · ${esc(o.payMethod)}</div>${o.items.map(i => `<div class="minirow" style="padding:6px 0"><img src="${photoSrc(i.photo)}" style="width:46px;height:58px"><div class="grow"><b>${esc(i.title)}</b><div class="mono tiny muted">Qty ${i.qty}</div></div><b>${money(i.price)}</b></div>`).join('')}<div class="row between"><span class="mono tiny upper">Order total</span><b style="font-size:20px">${money(o.total)}</b></div></div>
    <div class="col gap-s"><h4>Customer</h4><div><b>${esc(o.customer.name)}</b></div><div class="mono tiny">📞 ${esc(o.customer.phone) || '-'}</div><div class="mono tiny">✉ ${esc(o.customer.email) || '-'}</div><div class="tiny" style="white-space:pre-wrap">📍 ${esc(o.customer.address)}</div></div>
    <div class="col" style="min-width:210px">${orderActions(o)}</div></div>`; }).join('') || `<div class="empty"><b>No ${OTAB} orders</b></div>`}`;
}
function orderActions(o) {
  if (o.status === 'pending') return `<button class="btn pink" data-act="o-accept" data-id="${o.id}">Accept order</button><button class="btn ghost" data-act="o-refuse" data-id="${o.id}">Refuse</button>`;
  if (o.status === 'processing') return `<label class="f">Shipping service<select id="cr-${o.id}"><option value="">Select courier</option>${CFG.couriers.map(c => `<option>${c}</option>`).join('')}</select></label><label class="f">Tracking / AWB<input type="text" id="awb-${o.id}" placeholder="AWB number"></label><button class="btn cyan" data-act="o-ship" data-id="${o.id}">Mark as shipped</button>`;
  if (o.status === 'shipped') return `<div class="pill c">🚚 ${esc(o.courier)}</div><div class="mono">AWB ${esc(o.awb)}</div><button class="btn yellow" data-act="o-deliver" data-id="${o.id}">Mark as delivered</button>`;
  if (o.status === 'delivered') return `<div class="pill" style="background:#76FF03">✔ Delivered</div><div class="mono tiny">${esc(o.courier)} · ${esc(o.awb)}</div>`;
  return `<div class="pill r">Cancelled</div>`;
}
ACT.otab = el => { OTAB = el.dataset.t; route(); };
ACT['o-accept'] = async el => { await API.acceptOrder(el.dataset.id); toast('Accepted. Moved to Processing.'); OTAB = 'processing'; route(); };
ACT['o-refuse'] = async el => { if (await confirmBox('Refuse this order? The customer will be refunded and the item relisted.', 'Refuse')) { await API.refuseOrder(el.dataset.id); toast('Order cancelled'); route(); } };
ACT['o-ship'] = async el => { await API.shipOrder(el.dataset.id, $('#cr-' + el.dataset.id).value, $('#awb-' + el.dataset.id).value); toast('Shipped!'); OTAB = 'shipped'; route(); };
ACT['o-deliver'] = async el => { await API.markDelivered(el.dataset.id); toast('Marked delivered'); OTAB = 'delivered'; route(); };

/* ---------- PAYOUTS ---------- */
async function sPayouts(pane) {
  const p = await API.payouts(S.seller.id), s = await API.getSeller(S.seller.id), hasBank = s.bank.account && s.bank.ifsc;
  pane.innerHTML = `${head('Payouts', `<button class="btn sm" data-act="settle">Demo: settle delivered orders</button>`)}
  <div class="stats" style="grid-template-columns:1fr 1fr"><div class="stat"><b>${money(p.pending)}</b><span>Pending payout</span></div><div class="stat"><b>${money(p.total)}</b><span>Total paid (all time)</span></div></div>
  ${hasBank ? '' : `<div class="card pad row between" style="background:#EED9D9;margin-bottom:18px"><span>⚠ Add your bank details so payouts can reach you.</span><a class="btn sm" href="#/seller/profile">Add details</a></div>`}
  <div class="card" style="overflow:auto"><table class="t"><thead><tr><th>Order</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody>${p.history.map(h => `<tr><td class="mono">${h.id}</td><td>${fmtDate(h.date)}</td><td><b>${money(h.amount)}</b></td><td><span class="status ${h.status === 'Paid' ? 'delivered' : 'pending'}">${h.status}</span></td></tr>`).join('') || '<tr><td colspan="4"><div class="empty">No payouts yet</div></td></tr>'}</tbody></table></div>
  <p class="mono tiny muted">Money is released after delivery. Real settlement connects through the payment gateway (Razorpay Route / Cashfree Easy Split) in api.js.</p>`;
}
ACT.settle = async () => { const n = await API.settleDelivered(S.seller.id); toast(n ? `${n} order(s) settled` : 'Nothing to settle'); route(); };

/* ---------- DROPS ---------- */
let DR = null;
async function sDrops(pane) {
  const ds = await API.sellerDrops(S.seller.id), ls = await API.sellerListings(S.seller.id);
  pane.innerHTML = `${head('Drops', `<button class="btn pink" data-act="new-drop">+ New drop</button>`)}<p class="muted">Bundle items into a collection and release it now or on a schedule. You can run as many drops as you like.</p>
  <div class="grid3">${ds.map(d => `<div class="card pad col"><div class="row between"><span class="status ${d.live ? 'delivered' : 'pending'}">${d.live ? 'Live' : 'Scheduled'}</span><span class="mono tiny muted">${d.live ? fmtDate(d.releaseAt) : fmtDT(d.releaseAt)}</span></div><h3>${esc(d.title)}</h3><p class="tiny" style="margin:0">${esc(d.desc)}</p><div class="row" style="gap:4px">${d.itemIds.slice(0, 5).map(id => { const l = ls.find(x => x.id === id); return l ? `<img src="${coverOf(l)}" style="width:44px;height:55px;object-fit:cover;border:2px solid var(--ink);border-radius:4px">` : ''; }).join('')}<span class="mono tiny muted">${d.itemIds.length} items</span></div><div class="row"><button class="btn sm" data-act="edit-drop" data-id="${d.id}">Edit</button><button class="btn sm ghost" data-act="del-drop" data-id="${d.id}">Delete</button></div></div>`).join('') || '<div class="empty"><b>No drops yet</b></div>'}</div>`;
}
ACT['new-drop'] = () => openDropForm({ title: '', desc: '', itemIds: [], releaseAt: Date.now(), sellerId: S.seller.id, mode: 'now' });
ACT['edit-drop'] = async el => { const d = (await API.sellerDrops(S.seller.id)).find(x => x.id === el.dataset.id); openDropForm({ ...d, mode: d.live ? 'now' : 'schedule' }); };
ACT['del-drop'] = async el => { if (await confirmBox('Delete this drop? Items stay in your listings.', 'Delete')) { await API.deleteDrop(el.dataset.id); route(); } };
const toLocalInput = t => { const d = new Date(t - new Date().getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
async function openDropForm(d) { DR = d; DR.all = (await API.sellerListings(S.seller.id)).filter(l => l.status !== 'sold' || d.itemIds.includes(l.id)); openModal(d.id ? 'Edit drop' : 'New drop', '<div id="drroot"></div>', { cls: 'lg' }); paintDrop(); }
function paintDrop() {
  const r = $('#drroot'); if (!r) return; const body = r.closest('.win-body'), st = body.scrollTop;
  r.innerHTML = `<div class="pad col"><label class="f">Title<input type="text" data-input="dr" data-k="title" value="${esc(DR.title)}" placeholder="e.g. Winter Shell Drop"></label><label class="f">Description<textarea data-input="dr" data-k="desc" style="min-height:80px">${esc(DR.desc)}</textarea></label>
  <div class="row between"><h4>Items (${DR.itemIds.length} selected)</h4><button class="btn sm pink" data-act="dr-newitem">+ Add new item here</button></div>
  <div class="photogrid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">${DR.all.map(l => `<button type="button" class="ph-item" style="cursor:pointer;padding:0;${DR.itemIds.includes(l.id) ? 'box-shadow:0 0 0 4px var(--pink)' : ''}" data-act="dr-pick" data-id="${l.id}"><img src="${coverOf(l)}" alt="${esc(l.title)}">${DR.itemIds.includes(l.id) ? '<span class="pill p cv">✔ IN DROP</span>' : ''}<span class="pill n" style="font-size:9px;max-width:90%;overflow:hidden;text-overflow:ellipsis;left:4px;top:4px;position:absolute">${esc(l.title)}</span></button>`).join('') || '<div class="empty">No listings yet. Add a new item.</div>'}</div>
  <div class="col"><span class="mono tiny upper"><b>Release</b></span><div class="toggle" style="align-self:flex-start"><button type="button" class="${DR.mode === 'now' ? 'on' : ''}" data-act="dr-mode" data-v="now">Drop now</button><button type="button" class="${DR.mode === 'schedule' ? 'on' : ''}" data-act="dr-mode" data-v="schedule">Schedule</button></div>${DR.mode === 'schedule' ? `<label class="f" style="max-width:280px">Release date &amp; time<input type="datetime-local" data-input="dr" data-k="when" value="${toLocalInput(DR.releaseAt > Date.now() ? DR.releaseAt : Date.now() + 864e5)}"></label>` : ''}</div>
  <div class="err" id="drerr"></div><div class="row end"><button class="btn pink" data-act="dr-save">${DR.id ? 'Save drop' : DR.mode === 'now' ? 'Drop it now' : 'Schedule drop'}</button></div></div>`;
  body.scrollTop = st;
}
INP.dr = el => { if (el.dataset.k === 'when') DR.releaseAt = new Date(el.value).getTime(); else DR[el.dataset.k] = el.value; };
ACT['dr-pick'] = el => { const i = DR.itemIds.indexOf(el.dataset.id); i < 0 ? DR.itemIds.push(el.dataset.id) : DR.itemIds.splice(i, 1); paintDrop(); };
ACT['dr-mode'] = el => { DR.mode = el.dataset.v; if (DR.mode === 'schedule') DR.releaseAt = Math.max(DR.releaseAt, Date.now() + 864e5); paintDrop(); };
ACT['dr-newitem'] = () => { const keep = DR; openListingForm({ ...blankListing(), status: 'draft' }, async saved => { DR = keep; DR.all = (await API.sellerListings(S.seller.id)).filter(l => l.status !== 'sold' || DR.itemIds.includes(l.id)); DR.itemIds.push(saved.id); paintDrop(); toast('Item added to this drop'); }); };
ACT['dr-save'] = async el => { try { const when = DR.mode === 'now' ? Date.now() : DR.releaseAt; if (DR.mode === 'schedule' && !(when > Date.now())) throw new Error('Pick a future date and time.'); await API.saveDrop({ id: DR.id, sellerId: S.seller.id, title: DR.title, desc: DR.desc, itemIds: DR.itemIds, releaseAt: when }); closeLayer(el); toast(DR.mode === 'now' ? 'Drop is live!' : 'Drop scheduled'); route(); } catch (e) { $('#drerr').textContent = e.message; } };

/* ---------- PROFILE ---------- */
async function sProfile(pane) {
  const s = await API.getSeller(S.seller.id);
  pane.innerHTML = `${head('Profile')}<div class="grid2" style="align-items:start"><form class="card pad col" id="spf"><h3>Store</h3><div class="row">${avatar(s, 80)}<label class="btn sm">Change store photo<input type="file" accept="image/*" hidden data-change="s-pfp"></label></div><label class="f">Store name<input type="text" name="name" value="${esc(s.name)}"></label><label class="f">Bio<textarea name="bio" style="min-height:80px">${esc(s.bio)}</textarea></label><label class="f">Phone number<input type="tel" name="phone" value="${esc(s.phone)}" maxlength="10"></label><label class="f">Store link<div class="row" style="gap:6px"><span class="mono tiny">…#/store/</span><input type="text" name="handle" value="${esc(s.handle)}"></div></label><div class="err" id="sperr"></div><button class="btn ink" type="submit">Save store</button></form>
  <form class="card pad col" id="sbf"><h3>Payout account</h3><p class="muted tiny" style="margin:0">Where your earnings are sent. Same details Zthrift-style platforms ask for.</p><label class="f">Account holder name<input type="text" name="holder" value="${esc(s.bank.holder)}"></label><label class="f">Bank account number<input type="text" name="account" inputmode="numeric" value="${esc(s.bank.account)}" placeholder="9 to 18 digits"></label><label class="f">IFSC code<input type="text" name="ifsc" value="${esc(s.bank.ifsc)}" placeholder="HDFC0001234" style="text-transform:uppercase"></label><div class="err" id="sberr"></div><div class="row"><button class="btn ink" type="submit">Save bank details</button><button class="btn" type="button" data-act="verify-bank">Verify</button></div><p class="mono tiny muted">Verification is a placeholder: connect a penny-drop API in api.js (Gateway.verifyBank).</p></form></div>`;
  $('#spf').addEventListener('submit', async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { if (!f.name.trim()) throw new Error('Store name is required.'); await API.updateSeller(s.id, f); await refreshSession(); toast('Store saved'); route(); } catch (er) { $('#sperr').textContent = er.message; } });
  $('#sbf').addEventListener('submit', async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { if (!f.holder.trim()) throw new Error('Account holder name is required.'); await API.updateSeller(s.id, { bank: f }); toast('Bank details saved'); route(); } catch (er) { $('#sberr').textContent = er.message; } });
}
CHG['s-pfp'] = async el => { await API.updateSeller(S.seller.id, { pfp: await Uploads.image(el.files[0]) }); await refreshSession(); route(); };
ACT['verify-bank'] = async () => { const f = Object.fromEntries(new FormData($('#sbf'))); const r = await Gateway.verifyBank(f); toast(r.note); };
