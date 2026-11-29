/* ============================================================
   api.js — the ONLY place that touches data.
   Every method is async and returns plain objects, so you can later
   replace each body with fetch('/api/...') against a real backend
   (Node/Express + Postgres, Supabase, Firebase...) without changing UI code.

   Integration points (search for "INTEGRATE"):
     Gateway.charge        -> Razorpay / Cashfree (split settlement to sellers)
     Gateway.verifyBank    -> penny-drop / IFSC verification
     Uploads.save*         -> S3 / Cloudinary / Supabase Storage
     Auth                  -> real sign-in (OTP / email / Google)
   ============================================================ */
const Gateway = {
  /* INTEGRATE: Razorpay Route / Cashfree Easy Split. Money goes to each seller directly. */
  async charge({ amount, method }) { await new Promise(r => setTimeout(r, 700)); return { ok: true, ref: 'pay_' + uid(''), method, amount }; },
  /* INTEGRATE: bank account verification API */
  async verifyBank({ account, ifsc }) { return { ok: true, verified: false, note: 'Mock: live verification not connected yet' }; }
};
const Uploads = {
  /* INTEGRATE: replace with signed upload to object storage; return a public URL. */
  async image(file) { return readImage(file); },
  async video(file) { if (file.size > CFG.maxVideoMB * 1048576) throw new Error(`Video is ${(file.size / 1048576).toFixed(1)} MB. Max allowed is ${CFG.maxVideoMB} MB.`); return URL.createObjectURL(file); },
  async pdf(file) { if (file.size > 2 * 1048576) throw new Error('PDF too large for demo storage (2 MB max).'); return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(file); }); }
};

const API = (() => {
  const KEY = 'grailyard.v1', VER = 3; let db;
  const DAY = 864e5;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn('storage full', e); window.dispatchEvent(new Event('storage-full')); } }
  function load() { try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; } if (!db || db.v !== VER) { db = buildSeed(); save(); } }
  /* if storage is blocked, the app still runs in memory for the session */
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
  const dropLive = d => d && d.releaseAt <= Date.now();
  const visible = l => l.status === 'active' && (!l.dropId || dropLive(db.drops.find(d => d.id === l.dropId)));
  const ext = l => ({ ...clone(l), bidCount: db.bids.filter(b => b.listingId === l.id).length, topBid: Math.max(0, ...db.bids.filter(b => b.listingId === l.id).map(b => b.amount)) || null });
  const net = o => Math.round(o.total * (1 - CFG.feePercent / 100));

  /* ---------------- seed ---------------- */
  function buildSeed() {
    const now = Date.now();
    const sellers = [
      ['s1', 'thriftbro', 'THRIFT BRO', 'Delhi-based. Archive jackets, band tees, one-of-ones. DM to hold.', '9810011122'],
      ['s2', 'vintagevault', 'Vintage Vault', 'Hand-picked 90s sportswear + denim. Every piece measured twice.', '9820022233'],
      ['s3', 'lowkeygrails', 'LowKey Grails', 'Rare finds only. Bids open on the heavy hitters.', '9830033344'],
      ['s4', 'dripdepot', 'Drip Depot', 'Streetwear for the culture. New drops every Friday.', '9840044455'],
      ['s5', 'y2kattic', 'Y2K Attic', 'Baby tees, corsets, low-rise forever.', '9850055566'],
      ['s6', 'denimdad', 'Denim Dad', 'Selvedge, workwear and boots. Dad core.', '9860066677']
    ].map(([id, handle, name, bio, phone]) => ({ id, handle, name, bio, phone, pfp: null, bank: { holder: name, account: '', ifsc: '' }, joined: now - 200 * DAY }));
    const customers = [
      { id: 'c1', name: 'Aarav Mehta', username: 'aarav.wears', email: 'aarav@example.com', phone: '9876543210', pfp: null, addresses: [{ id: 'a1', label: 'Home', text: '14 Hauz Khas Village, New Delhi 110016' }], prefs: { gender: 'men', size: 'M' }, wishlist: [] },
      { id: 'c2', name: 'Isha Kapoor', username: 'isha.k', email: 'isha@example.com', phone: '9123456780', pfp: null, addresses: [{ id: 'a2', label: 'Home', text: '22 Bandra West, Mumbai 400050' }], prefs: { gender: 'women', size: 'S' }, wishlist: [] },
      { id: 'c3', name: 'Rohan Das', username: 'rohan.d', email: 'rohan@example.com', phone: '9988776655', pfp: null, addresses: [{ id: 'a3', label: 'Home', text: '7 Salt Lake, Kolkata 700091' }], prefs: { gender: 'men', size: 'L' }, wishlist: [] }
    ];
    const T = (g, c, t, p, cond, grail = false, tags = [], mode = 'fixed') => ({ g, c, t, p, cond, grail, tags, mode });
    const rows = [
      T('men','Jackets','Carhartt Detroit Jacket 90s',4200,4,true,['workwear','vintage','archive']),
      T('men','T-Shirts','Nirvana In Utero Tour Tee Bootleg',2600,3,true,['band tee','grunge','vintage'],'bid'),
      T('men','Hoodies','Champion Reverse Weave Navy',1800,4,false,['sportswear','vintage']),
      T('men','Jeans','Levi 501 Selvedge Faded',2200,4,false,['denim','vintage']),
      T('men','Shoes','Nike Air Max 95 UK9',5200,3,true,['street culture','sportswear'],'bid'),
      T('men','Sweaters','Ralph Lauren Cable Knit Cream',1500,5,false,['designer']),
      T('men','Jerseys','Adidas Retro Football Jersey 98',1900,4,false,['sportswear','vintage']),
      T('men','Shirts','Stussy Crazy Print Shirt',1400,4,false,['street culture','y2k']),
      T('men','Caps','Supreme Box Logo Cap',2400,5,true,['street culture','designer']),
      T('men','Trousers','Dickies 874 Work Pants',1100,4,false,['workwear']),
      T('men','Bags','Eastpak Messenger Black',900,4,false,['street culture']),
      T('men','Belts','Western Leather Belt Brass Buckle',700,3,false,['vintage','workwear']),
      T('men','Shorts','Nike ACG Cargo Shorts',1300,4,false,['sportswear','skate']),
      T('men','Sweatshirts','Harley Davidson Crewneck 2001',2100,3,false,['vintage','archive']),
      T('men','Jewellery','Chrome Hearts Style Cross Pendant',1600,5,false,['designer','grunge']),
      T('men','Sandals & Slippers','Birkenstock Arizona Tan',2000,4,false,['designer']),
      T('men','Jackets','North Face Nuptse 700 Black',6800,4,true,['street culture','vintage'],'bid'),
      T('men','Hoodies','Stone Island Zip Hoodie',4800,4,true,['designer','archive']),
      T('women','Tops','Baby Tee Butterfly Print',600,4,false,['y2k']),
      T('women','Corset','Satin Lace-up Corset Black',1300,5,false,['y2k','grunge']),
      T('women','Dress','90s Slip Dress Olive',1500,4,false,['vintage','archive']),
      T('women','Jeans','Low Rise Flared Jeans Y2K',1800,4,false,['y2k','denim']),
      T('women','Jacket','Leather Moto Jacket Oversized',4500,4,true,['vintage','grunge','one-of-one'],'bid'),
      T('women','Skirt','Pleated Mini Skirt Tartan',800,4,false,['grunge','y2k']),
      T('women','Cardigan','Mohair Cardigan Lilac',1700,5,false,['vintage','designer']),
      T('women','Tshirt','Rolling Stones Tongue Tee',1900,3,true,['band tee','vintage']),
      T('women','Cargo','Baggy Parachute Cargos',1600,4,false,['street culture','y2k']),
      T('women','Shoes','Platform Docs Cherry Red UK5',4200,4,true,['grunge','designer']),
      T('women','Hat','Bucket Hat Reversible Denim',500,4,false,['y2k','denim']),
      T('women','Track Pant','Adidas Firebird Track Pants',1900,4,false,['sportswear','vintage']),
      T('women','Windbreaker','Retro Windbreaker Colour Block',2100,4,false,['sportswear','vintage']),
      T('women','Blouse','Silk Print Blouse Floral',1100,5,false,['vintage']),
      T('women','Belt','Chain Belt Silver',650,4,false,['y2k','grunge']),
      T('women','Hoodie','Tie-Dye Zip Hoodie',1250,4,false,['y2k','skate']),
      T('women','Coat','Wool Trench Camel 80s',3600,4,false,['vintage','designer','one-of-one']),
      T('women','Leggings','Gym Shark Seamless Leggings',700,5,false,['sportswear'])
    ];
    const sizeFor = (c, i) => { const t = catType(c), a = CFG.sizes[t]; return a[(i * 3 + 1) % a.length]; };
    const listings = rows.map((r, i) => {
      const sid = 's' + ((i % 6) + 1), t = catType(r.c);
      const l = {
        id: 'l' + (i + 1), sellerId: sid, title: r.t, grail: r.grail, gender: r.g, category: r.c, condition: r.cond,
        size: sizeFor(r.c, i), length: t === 'shoe' ? 28 : 66 + (i % 6), chest: t === 'top' ? 54 + (i % 5) : '', waist: t === 'bottom' ? 36 + (i % 4) : '', inseam: t === 'bottom' ? 30 + (i % 3) : '',
        fit: CFG.fits[i % CFG.fits.length], mode: r.mode, price: r.mode === 'fixed' ? r.p : null, originalPrice: null, minBid: r.mode === 'bid' ? Math.round(r.p * .6 / 100) * 100 : null,
        status: 'active', tags: r.tags, photos: genPhotos('l' + (i + 1), t, 10), coverIdx: 0, video: null, dropId: null, createdAt: now - (i * 0.6 + 0.1) * DAY, desc: ''
      };
      l.desc = `${r.t}. Sourced from a curated stock lot and checked piece by piece.\n\nFabric and construction: the piece feels ${r.cond >= 4 ? 'crisp and well kept' : 'broken in with honest wear'}, with clean stitching throughout. Labels are intact and readable. Measurements are taken flat, so check them against your favourite fit before ordering.\n\nCondition notes: rated ${r.cond}/5. Any flaws are visible in the FLAW CHECK photo. We never hide wear on thrifted pieces.\n\nStyling: wear it ${r.g === 'men' ? 'loose with wide denim and chunky shoes' : 'layered over a baby tee with cargos or a mini skirt'}. Great for street looks, skate sessions or weekend runs.`;
      if (i % 7 === 3 && r.mode === 'fixed') { l.originalPrice = Math.round(r.p * 1.25 / 100) * 100; }
      return l;
    });
    const orders = [], mk = (sid, cust, items, status, ago, extra = {}) => ({ id: 'ORD-' + (1000 + orders.length + 1), sellerId: sid, customerId: cust.id, customer: { name: cust.name, phone: cust.phone, email: cust.email, address: cust.addresses[0].text }, items: items.map(it => ({ listingId: it.id, title: it.title, price: it.price ?? it.minBid, qty: 1, photo: it.photos[0] })), total: items.reduce((s, it) => s + (it.price ?? it.minBid), 0), status, courier: null, awb: null, createdAt: now - ago * DAY, settled: false, payMethod: 'UPI', ...extra });
    const s1 = listings.filter(l => l.sellerId === 's1');
    const take = (i) => { const l = s1[i]; l.status = 'sold'; return l; };
    orders.push(mk('s1', customers[0], [take(0)], 'pending', .1));
    orders.push(mk('s1', customers[1], [take(1), take(2)], 'pending', .3));
    orders.push(mk('s1', customers[2], [{ id: 'x6', title: 'Ralph Lauren Polo Bear Sweater', price: 2700, photos: genPhotos('x6', 'top', 1) }], 'processing', 1));
    orders.push(mk('s1', customers[0], [{ id: 'x1', title: 'Vintage Harley Tee', price: 2400, photos: genPhotos('x1', 'top', 1) }], 'shipped', 3, { courier: 'Delhivery', awb: 'DL998877665' }));
    orders.push(mk('s1', customers[1], [{ id: 'x2', title: 'Levi Trucker Jacket', price: 3100, photos: genPhotos('x2', 'top', 1) }], 'delivered', 9, { courier: 'Blue Dart', awb: 'BD22334455', settled: true }));
    orders.push(mk('s1', customers[2], [{ id: 'x3', title: 'Reebok Pump Cap', price: 900, photos: genPhotos('x3', 'cap', 1) }, { id: 'x4', title: 'Nike Windrunner', price: 2800, photos: genPhotos('x4', 'top', 1) }], 'delivered', 14, { courier: 'DTDC', awb: 'DT5566778', settled: true }));
    orders.push(mk('s1', customers[0], [{ id: 'x5', title: 'Wrangler Denim Shorts', price: 1100, photos: genPhotos('x5', 'bottom', 1) }], 'cancelled', 5));
    orders.forEach(o => o.items.forEach(it => { if (!it.photo) it.photo = 'g:' + it.listingId + ':top:0'; }));
    // bids
    const bids = [];
    const bidderNames = [customers[1], customers[2], customers[0]];
    listings.filter(l => l.mode === 'bid').forEach((l, k) => { for (let j = 0; j < 3; j++) bids.push({ id: uid('b'), listingId: l.id, customerId: bidderNames[(j + k) % 3].id, name: bidderNames[(j + k) % 3].username, amount: l.minBid + (j + 1) * 150, at: now - (3 - j) * 3600e3 * (k + 1) }); });
    // drops
    const d1 = { id: 'd1', sellerId: 's1', title: 'Thrift Bro Weekly Pull', desc: 'This week\'s best pulls, one of each. First come, first served.', itemIds: [], releaseAt: now - 2 * DAY };
    const d2 = { id: 'd2', sellerId: 's1', title: 'Weekend Capsule', desc: 'A small capsule dropping this weekend.', itemIds: [], releaseAt: now + 3 * DAY };
    const d3 = { id: 'd3', sellerId: 's4', title: 'Friday Streetwear Dump', desc: 'Fresh pulls from our latest haul.', itemIds: [], releaseAt: now - 1 * DAY };
    const assign = (d, ids) => ids.forEach(id => { const l = listings.find(x => x.id === id); if (l && l.status === 'active') { l.dropId = d.id; d.itemIds.push(id); } });
    assign(d1, ['l7', 'l13', 'l19', 'l25']); assign(d2, ['l31', 'l37']); assign(d3, ['l4', 'l10', 'l16', 'l22']);
    const spotlight = [
      { id: 'sp1', name: 'Aarav M.', handle: '@aarav.wears', look: 'g:sp1:top:5', quote: 'Full fit from one thrift haul.' },
      { id: 'sp2', name: 'Isha K.', handle: '@isha.k', look: 'g:sp2:bottom:5', quote: 'Baggy cargos and a baby tee. Done.' },
      { id: 'sp3', name: 'Rohan D.', handle: '@rohan.d', look: 'g:sp3:top:6', quote: 'Grail jacket, zero regrets.' },
      { id: 'sp4', name: 'Meera S.', handle: '@meera.styles', look: 'g:sp4:shoe:5', quote: 'Docs that outlived three phones.' }
    ];
    return { v: VER, sellers, customers, listings, orders, bids, drops: [d1, d2, d3], spotlight, docs: { terms: null, shipping: null }, session: { customerId: 'c1', sellerId: null, admin: false } };
  }

  load();
  const sellerStats = s => { const o = db.orders.filter(x => x.sellerId === s.id && x.status !== 'cancelled' && x.status !== 'pending'); const sales = o.reduce((n, x) => n + x.items.reduce((m, i) => m + i.qty, 0), 0); const active = db.listings.filter(l => l.sellerId === s.id && visible(l)).length; return { sales, active, score: sales * 3 + active }; };
  const requireCustomer = () => { const c = db.customers.find(x => x.id === db.session.customerId); if (!c) throw new Error('Please sign in first.'); return c; };
  const orderOf = id => { const o = db.orders.find(x => x.id === id); if (!o) throw new Error('Order not found'); return o; };

  return {
    /* ----- session / auth (INTEGRATE real auth) ----- */
    async session() { return { customer: clone(db.customers.find(c => c.id === db.session.customerId)), seller: clone(db.sellers.find(s => s.id === db.session.sellerId)), admin: db.session.admin }; },
    async demoUsers() { return { customers: clone(db.customers), sellers: clone(db.sellers) }; },
    async signInCustomer(idOrEmail, name) { let c = db.customers.find(x => x.id === idOrEmail || x.email === idOrEmail); if (!c) { if (!/^\S+@\S+\.\S+$/.test(idOrEmail)) throw new Error('Enter a valid email.'); c = { id: uid('c'), name: name || idOrEmail.split('@')[0], username: (name || idOrEmail.split('@')[0]).toLowerCase().replace(/\W+/g, '.'), email: idOrEmail, phone: '', pfp: null, addresses: [], prefs: { gender: '', size: '' }, wishlist: [] }; db.customers.push(c); } db.session.customerId = c.id; save(); return clone(c); },
    async signOutCustomer() { db.session.customerId = null; save(); },
    async signInSeller(id) { db.session.sellerId = id; save(); },
    async signOutSeller() { db.session.sellerId = null; save(); },
    async setAdmin(v) { db.session.admin = v; save(); },
    async resetDemo() { try { localStorage.removeItem(KEY); } catch (e) { } db = null; load(); },
    async updateCustomer(patch) { const c = requireCustomer(); Object.assign(c, patch); save(); return clone(c); },
    async toggleWish(listingId) { const c = requireCustomer(); const i = c.wishlist.indexOf(listingId); i < 0 ? c.wishlist.push(listingId) : c.wishlist.splice(i, 1); save(); return i < 0; },

    /* ----- sellers ----- */
    async listSellers() { return db.sellers.map(s => ({ ...clone(s), ...sellerStats(s) })).sort((a, b) => b.score - a.score); },
    async getSeller(k) { const s = db.sellers.find(x => x.id === k || x.handle === k); return s ? { ...clone(s), ...sellerStats(s) } : null; },
    async updateSeller(id, patch) {
      const s = db.sellers.find(x => x.id === id); if (!s) throw new Error('Seller not found');
      if (patch.handle !== undefined) { const h = String(patch.handle).toLowerCase().replace(/[^a-z0-9_.]/g, ''); if (h.length < 3) throw new Error('Store link needs at least 3 characters.'); if (db.sellers.some(x => x.id !== id && x.handle === h)) throw new Error('That store link is taken.'); patch.handle = h; }
      if (patch.bank) { const b = patch.bank; if (b.account && !/^\d{9,18}$/.test(b.account)) throw new Error('Account number must be 9 to 18 digits.'); if (b.ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(b.ifsc.toUpperCase())) throw new Error('IFSC looks wrong (example: HDFC0001234).'); if (b.ifsc) b.ifsc = b.ifsc.toUpperCase(); }
      if (patch.phone && !/^\d{10}$/.test(patch.phone)) throw new Error('Phone number must be 10 digits.');
      Object.assign(s, patch); save(); return clone(s);
    },

    /* ----- listings ----- */
    async search({ q = '', gender = '', category = '', size = '', sellerId = '', tag = '', grail = false, mode = '', sort = 'new', dropId = '' } = {}) {
      q = q.trim().toLowerCase();
      let r = db.listings.filter(visible).filter(l => (!gender || l.gender === gender) && (!category || l.category === category) && (!size || l.size === size) && (!sellerId || l.sellerId === sellerId) && (!tag || l.tags.includes(tag)) && (!grail || l.grail) && (!mode || l.mode === mode) && (!dropId || l.dropId === dropId) && (!q || (l.title + ' ' + l.category + ' ' + l.tags.join(' ') + ' ' + l.gender).toLowerCase().includes(q)));
      const price = l => l.price ?? l.minBid;
      if (sort === 'low') r.sort((a, b) => price(a) - price(b)); else if (sort === 'high') r.sort((a, b) => price(b) - price(a)); else r.sort((a, b) => b.createdAt - a.createdAt);
      return r.map(ext);
    },
    async getListing(id) { const l = db.listings.find(x => x.id === id); if (!l) return null; const s = db.sellers.find(x => x.id === l.sellerId); return { ...clone(l), seller: clone(s), available: visible(l), bids: db.bids.filter(b => b.listingId === id).sort((a, b) => b.amount - a.amount) }; },
    async listingsByIds(ids) { return clone(ids.map(i => db.listings.find(l => l.id === i)).filter(Boolean)); },
    async sellerListings(sellerId) { return clone(db.listings.filter(l => l.sellerId === sellerId && l.status !== 'removed').sort((a, b) => b.createdAt - a.createdAt)).map(l => ({ ...l, bidCount: db.bids.filter(b => b.listingId === l.id).length })); },
    async saveListing(data) {
      const l = { ...data };
      if (!l.title?.trim()) throw new Error('Title is required.');
      if (!l.gender || !l.category) throw new Error('Pick gender and category.');
      if (wordCount(l.desc || '') > CFG.maxWords) throw new Error(`Description is over ${CFG.maxWords} words.`);
      if (l.mode === 'fixed') { if (!(+l.price > 0)) throw new Error('Enter a price.'); l.price = +l.price; l.minBid = null; } else { if (!(+l.minBid > 0)) throw new Error('Enter a minimum bid.'); l.minBid = +l.minBid; l.price = null; l.originalPrice = null; }
      if (l.status === 'active' && l.photos.length < CFG.minPhotos) throw new Error(`Add at least ${CFG.minPhotos} photos to publish. Save as draft to finish later.`);
      const old = l.id && db.listings.find(x => x.id === l.id);
      if (old) {
        if (old.mode === 'bid' && l.mode === 'fixed' && db.bids.some(b => b.listingId === l.id)) throw new Error('This listing already has bids. Close or accept a bid first.');
        // auto discount: lowering a fixed price keeps the old price as the original price
        if (l.mode === 'fixed' && old.mode === 'fixed') { if (l.price < old.price) l.originalPrice = Math.max(old.originalPrice || 0, old.price); else if (old.originalPrice && l.price < old.originalPrice) l.originalPrice = old.originalPrice; else l.originalPrice = null; }
        Object.assign(old, l); save(); return clone(old);
      }
      l.id = uid('l'); l.createdAt = Date.now(); l.originalPrice = null; db.listings.push(l); save(); return clone(l);
    },
    async deleteListing(id) { const l = db.listings.find(x => x.id === id); if (l) { l.status = 'removed'; db.drops.forEach(d => d.itemIds = d.itemIds.filter(i => i !== id)); save(); } },

    /* ----- bids ----- */
    async placeBid(listingId, amount) {
      const c = requireCustomer(), l = db.listings.find(x => x.id === listingId);
      if (!l || l.mode !== 'bid' || !visible(l)) throw new Error('Bidding is closed for this item.');
      const top = Math.max(l.minBid - 1, ...db.bids.filter(b => b.listingId === listingId).map(b => b.amount));
      amount = +amount; if (!(amount >= l.minBid)) throw new Error(`Minimum bid is ${money(l.minBid)}.`); if (amount <= top && db.bids.some(b => b.listingId === listingId)) throw new Error(`Bid must beat the current top bid of ${money(top)}.`);
      db.bids.push({ id: uid('b'), listingId, customerId: c.id, name: c.username || c.name, amount, at: Date.now() }); save();
    },
    /* seller explicitly accepts one bid -> sale happens only now */
    async acceptBid(listingId, bidId) {
      const l = db.listings.find(x => x.id === listingId), b = db.bids.find(x => x.id === bidId), c = db.customers.find(x => x.id === b?.customerId);
      if (!l || !b) throw new Error('Bid not found.');
      db.orders.unshift({ id: 'ORD-' + (1000 + db.orders.length + 1), sellerId: l.sellerId, customerId: c?.id || null, customer: { name: c?.name || b.name, phone: c?.phone || '', email: c?.email || '', address: c?.addresses?.[0]?.text || '(customer to confirm address)' }, items: [{ listingId: l.id, title: l.title, price: b.amount, qty: 1, photo: l.photos[0] }], total: b.amount, status: 'processing', courier: null, awb: null, createdAt: Date.now(), settled: false, payMethod: 'Bid accepted', fromBid: true });
      l.status = 'sold'; l.price = b.amount; save();
    },

    /* ----- checkout & orders ----- */
    async checkout({ ids, customer, method }) {
      const c = requireCustomer();
      for (const k of ['name', 'phone', 'email', 'address']) if (!String(customer[k] || '').trim()) throw new Error('Please fill in your ' + k + '.');
      if (!/^\d{10}$/.test(customer.phone)) throw new Error('Phone number must be 10 digits.');
      const ls = ids.map(i => db.listings.find(l => l.id === i));
      if (!ls.length) throw new Error('Your bag is empty.');
      for (const l of ls) if (!l || l.mode !== 'fixed' || !visible(l)) throw new Error(`"${l?.title || 'An item'}" is no longer available.`);
      const total = ls.reduce((s, l) => s + l.price, 0);
      const pay = await Gateway.charge({ amount: total, method });
      if (!pay.ok) throw new Error('Payment failed.');
      const bySeller = {}; ls.forEach(l => (bySeller[l.sellerId] ||= []).push(l));
      const made = Object.entries(bySeller).map(([sid, items]) => {
        const o = { id: 'ORD-' + (1000 + db.orders.length + 1), sellerId: sid, customerId: c.id, customer: { ...customer }, items: items.map(l => ({ listingId: l.id, title: l.title, price: l.price, qty: 1, photo: l.photos[l.coverIdx || 0] })), total: items.reduce((s, l) => s + l.price, 0), status: 'pending', courier: null, awb: null, createdAt: Date.now(), settled: false, payMethod: method, payRef: pay.ref };
        db.orders.unshift(o); items.forEach(l => l.status = 'sold'); return o;
      });
      save(); return clone(made);
    },
    async customerOrders(cid) { return clone(db.orders.filter(o => o.customerId === cid)).map(o => ({ ...o, sellerName: db.sellers.find(s => s.id === o.sellerId)?.name })); },
    async sellerOrders(sid) { return clone(db.orders.filter(o => o.sellerId === sid).sort((a, b) => b.createdAt - a.createdAt)); },
    async acceptOrder(id) { const o = orderOf(id); if (o.status !== 'pending') throw new Error('Order is not pending.'); o.status = 'processing'; save(); },
    async refuseOrder(id) { const o = orderOf(id); if (o.status !== 'pending') throw new Error('Order is not pending.'); o.status = 'cancelled'; o.items.forEach(i => { const l = db.listings.find(x => x.id === i.listingId); if (l && l.status === 'sold') l.status = 'active'; }); save(); /* INTEGRATE: refund via gateway */ },
    async shipOrder(id, courier, awb) { const o = orderOf(id); if (!courier) throw new Error('Choose a shipping service.'); if (!String(awb || '').trim()) throw new Error('Enter the tracking / AWB number.'); o.courier = courier; o.awb = awb.trim(); o.status = 'shipped'; save(); },
    async markDelivered(id) { const o = orderOf(id); o.status = 'delivered'; o.deliveredAt = Date.now(); save(); },

    /* ----- payouts ----- */
    async payouts(sid) {
      const os = db.orders.filter(o => o.sellerId === sid && ['processing', 'shipped', 'delivered'].includes(o.status));
      const pending = os.filter(o => !o.settled).reduce((s, o) => s + net(o), 0), total = os.filter(o => o.settled).reduce((s, o) => s + net(o), 0);
      return { pending, total, history: clone(os.sort((a, b) => b.createdAt - a.createdAt)).map(o => ({ id: o.id, amount: net(o), date: o.createdAt, status: o.settled ? 'Paid' : o.status === 'delivered' ? 'Ready to settle' : 'Held until delivery' })) };
    },
    async settleDelivered(sid) { let n = 0; db.orders.forEach(o => { if (o.sellerId === sid && o.status === 'delivered' && !o.settled) { o.settled = true; n++; } }); save(); return n; },

    /* ----- drops ----- */
    async sellerDrops(sid) { return clone(db.drops.filter(d => d.sellerId === sid).sort((a, b) => b.releaseAt - a.releaseAt)).map(d => ({ ...d, live: dropLive(d) })); },
    async allDrops() { return clone(db.drops).sort((a, b) => b.releaseAt - a.releaseAt).map(d => ({ ...d, live: dropLive(d), seller: db.sellers.find(s => s.id === d.sellerId)?.name, handle: db.sellers.find(s => s.id === d.sellerId)?.handle, cover: (db.listings.find(l => l.id === d.itemIds[0]) || {}).photos?.[0] })); },
    async saveDrop(d) {
      if (!d.title?.trim()) throw new Error('Drop needs a title.'); if (!d.itemIds.length) throw new Error('Add at least one item to the drop.');
      let drop = d.id && db.drops.find(x => x.id === d.id);
      if (!drop) { drop = { id: uid('d'), sellerId: d.sellerId, itemIds: [] }; db.drops.push(drop); }
      db.listings.forEach(l => { if (l.dropId === drop.id && !d.itemIds.includes(l.id)) l.dropId = null; });
      Object.assign(drop, { title: d.title.trim(), desc: d.desc || '', releaseAt: d.releaseAt, itemIds: d.itemIds });
      d.itemIds.forEach(id => { const l = db.listings.find(x => x.id === id); if (l) { l.dropId = drop.id; if (l.status === 'draft' && l.photos.length >= CFG.minPhotos) l.status = 'active'; } });
      save(); return clone(drop);
    },
    async deleteDrop(id) { db.listings.forEach(l => { if (l.dropId === id) l.dropId = null; }); db.drops = db.drops.filter(d => d.id !== id); save(); },

    /* ----- home-page curation (objective, no manual priority) ----- */
    async curation() {
      const wk = weekKey(), dk = dayKey(), vis = db.listings.filter(visible);
      const liveDrops = db.drops.filter(dropLive).sort((a, b) => b.releaseAt - a.releaseAt);
      const newGrails = seededShuffle(vis.filter(l => l.grail || l.dropId), 'ng' + wk).slice(0, 6);
      const rare = seededShuffle(vis.filter(l => l.grail), 'rg' + wk).slice(0, 6);
      const top = (await this.listSellers()).slice(0, 5);
      const bidding = vis.filter(l => l.mode === 'bid').sort((a, b) => db.bids.filter(x => x.listingId === b.id).length - db.bids.filter(x => x.listingId === a.id).length).slice(0, 6);
      const E = a => a.map(ext); return clone({ week: wk, liveDrops: liveDrops.map(d => ({ ...d, cover: db.listings.find(l => l.id === d.itemIds[0])?.photos[0] })), newGrails: E(newGrails), rare: E(rare), top, bidding: E(bidding), spotlight: db.spotlight, men: E(seededShuffle(vis.filter(l => l.gender === 'men'), 'm' + dk).slice(0, 10)), women: E(seededShuffle(vis.filter(l => l.gender === 'women'), 'w' + dk).slice(0, 10)), counts: { men: vis.filter(l => l.gender === 'men').length, women: vis.filter(l => l.gender === 'women').length } });
    },
    /* ----- policy PDFs ----- */
    async getDoc(slug) { return clone(db.docs[slug]); },
    async saveDoc(slug, file) { db.docs[slug] = file ? { name: file.name, data: await Uploads.pdf(file) } : null; save(); }
  };
})();
