/* ============================================================
   listings-db.js — Seller Studio listings saved in Supabase.
   Loaded after api.js and supa.js, so these replace the demo versions
   of sellerListings / saveListing / deleteListing. Sellers only ever
   touch their own rows (database rules enforce this).
   ============================================================ */
(function () {
  const BUCKET = 'listing-photos';

  // database row -> the shape the screens already use
  const toApp = r => ({
    id: r.id, sellerId: r.seller_id, title: r.title, desc: r.description || '', size: r.size || '',
    price: r.price == null ? null : Number(r.price),
    minBid: r.min_bid == null ? null : Number(r.min_bid),
    originalPrice: r.original_price == null ? null : Number(r.original_price),
    mode: r.mode || 'fixed', status: r.status === 'live' ? 'active' : r.status,
    photos: r.photos || [], coverIdx: 0, video: null,
    gender: r.gender || 'men', category: r.category || '', condition: r.condition || 4, grail: !!r.grail,
    tags: r.tags || [], length: r.length || '', chest: r.chest || '', waist: r.waist || '', inseam: r.inseam || '', fit: r.fit || '',
    createdAt: Date.parse(r.created_at) || Date.now(), bidCount: 0, topBid: null, dropId: null, bids: []
  });

  // the shape the screens save -> database columns
  const toDb = (l, sellerUid, photos, id) => ({
    id, seller_id: sellerUid, title: l.title.trim(), description: l.desc || '', size: l.size || null,
    price: l.mode === 'bid' ? null : +l.price,
    min_bid: l.mode === 'bid' ? +l.minBid : null,
    original_price: l.originalPrice ? +l.originalPrice : null,
    mode: l.mode === 'bid' ? 'bid' : 'fixed',
    status: l.status === 'active' ? 'live' : (l.status || 'draft'),
    gender: l.gender, category: l.category || null, condition: l.condition || 4, grail: !!l.grail, tags: l.tags || [],
    length: l.length || null, chest: l.chest || null, waist: l.waist || null, inseam: l.inseam || null, fit: l.fit || null,
    photos, updated_at: new Date().toISOString()
  });

  async function me() {
    if (!Auth.client) throw new Error('Database is not connected.');
    await Auth.ready;
    const u = await Auth.currentUser();
    if (!u) throw new Error('Sign in first.');
    return u;
  }

  // new photos arrive as image data; upload them and keep the public web address
  async function uploadPhotos(photos, uid, listingId) {
    const out = [];
    for (let i = 0; i < photos.length; i++) {
      const p = photos[i];
      if (!p.startsWith('data:')) { out.push(p); continue; }
      const blob = await (await fetch(p)).blob();
      const path = `${uid}/${listingId}/${Date.now()}-${i}.jpg`;
      const store = Auth.client.storage.from(BUCKET);
      const { error } = await store.upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: false });
      if (error) throw new Error('Photo upload failed: ' + error.message);
      out.push(store.getPublicUrl(path).data.publicUrl);
    }
    return out;
  }

  API.sellerListings = async function () {
    const u = await me();
    const { data, error } = await Auth.client.from('listings').select('*')
      .eq('seller_id', u.id).neq('status', 'removed').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data.map(toApp);
  };

  API.saveListing = async function (input) {
    const u = await me();
    const l = { ...input };
    if (!l.title || !l.title.trim()) throw new Error('Title is required.');
    if (!l.gender || !l.category) throw new Error('Pick gender and category.');
    if (wordCount(l.desc || '') > CFG.maxWords) throw new Error(`Description is over ${CFG.maxWords} words.`);
    if (l.mode === 'bid') { if (!(+l.minBid > 0)) throw new Error('Enter a minimum bid.'); }
    else if (!(+l.price > 0)) throw new Error('Enter a price.');

    // the cover photo goes first
    const photos = (l.photos || []).slice();
    if (l.coverIdx > 0 && l.coverIdx < photos.length) { const [c] = photos.splice(l.coverIdx, 1); photos.unshift(c); }
    if (l.status === 'active' && photos.length < CFG.minPhotos) throw new Error(`Add at least ${CFG.minPhotos} photos to publish. Save as draft to finish later.`);

    const id = l.id || crypto.randomUUID();
    const urls = await uploadPhotos(photos, u.id, id);
    const { data, error } = await Auth.client.from('listings').upsert(toDb(l, u.id, urls, id)).select().single();
    if (error) throw new Error(error.message.includes('row-level security') ? 'Your seller account is not approved to list items yet.' : error.message);
    return toApp(data);
  };

  API.deleteListing = async function (id) {
    await me();
    const { error } = await Auth.client.from('listings').update({ status: 'removed' }).eq('id', id);
    if (error) throw new Error(error.message);
  };

  // ---------- buyer side: live listings from Supabase ----------
  const demo = { search: API.search, getListing: API.getListing, listingsByIds: API.listingsByIds, curation: API.curation, getSeller: API.getSeller, checkout: API.checkout };
  const live = () => !!Auth.client;
  const LIVE_COLS = '*';

  // seller profile for shop pages; keeps the demo fields the screens expect, with real name and handle
  async function sellerFor(sellerId) {
    const { data } = await Auth.client.from('profiles').select('id, full_name, email, shop_name, shop_handle, seller_status').eq('id', sellerId).maybeSingle();
    if (!data) return null;
    const base = (await API.demoUsers()).sellers[0] || {};
    return { ...base, id: data.id, name: data.shop_name || data.full_name || 'Seller', handle: data.shop_handle || (data.email || 'seller').split('@')[0], pfp: null };
  }

  API.search = async function (o = {}) {
    if (!live()) return demo.search(o);
    let q = Auth.client.from('listings').select(LIVE_COLS).eq('status', 'live');
    if (o.gender) q = q.eq('gender', o.gender);
    if (o.category) q = q.eq('category', o.category);
    if (o.size) q = q.eq('size', o.size);
    if (o.sellerId) q = q.eq('seller_id', o.sellerId);
    if (o.grail) q = q.eq('grail', true);
    if (o.mode) q = q.eq('mode', o.mode);
    if (o.tag) q = q.contains('tags', [o.tag]);
    const term = (o.q || '').trim().replace(/[,()%*]/g, ' ');
    if (term) q = q.or(`title.ilike.%${term}%,description.ilike.%${term}%,category.ilike.%${term}%`);
    if (o.sort === 'low') q = q.order('price', { ascending: true, nullsFirst: false });
    else if (o.sort === 'high') q = q.order('price', { ascending: false, nullsFirst: false });
    else q = q.order('created_at', { ascending: false });
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data.map(toApp);
  };

  API.getListing = async function (id) {
    if (!live()) return demo.getListing(id);
    const { data, error } = await Auth.client.from('listings').select(LIVE_COLS).eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const l = toApp(data);
    return { ...l, seller: await sellerFor(l.sellerId), available: l.status === 'active', bids: [] };
  };

  API.listingsByIds = async function (ids) {
    if (!live()) return demo.listingsByIds(ids);
    if (!ids || !ids.length) return [];
    const { data, error } = await Auth.client.from('listings').select(LIVE_COLS).in('id', ids);
    if (error) throw new Error(error.message);
    return data.map(toApp);
  };

  API.getSeller = async function (key) {
    if (!live()) return demo.getSeller(key);
    const isId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(key));
    const q = Auth.client.from('profiles').select('id');
    const { data } = await (isId ? q.eq('id', key) : q.eq('shop_handle', String(key))).maybeSingle();
    if (data) return sellerFor(data.id);
    return demo.getSeller(key);
  };

  API.curation = async function () {
    const c = await demo.curation.call(API);
    if (!live()) return c;
    const all = await API.search({});
    const pick = (fn, n) => all.filter(fn).slice(0, n);
    c.newGrails = pick(l => l.grail, 6);
    c.rare = pick(l => l.grail, 6);
    c.bidding = pick(l => l.mode === 'bid', 6);
    c.men = pick(l => l.gender === 'men', 10);
    c.women = pick(l => l.gender === 'women', 10);
    c.counts = { men: all.filter(l => l.gender === 'men').length, women: all.filter(l => l.gender === 'women').length };
    return c;
  };

  // checkout: the database checks every item, marks it sold and creates one order per seller, all in one step
  API.checkout = async function ({ ids, customer, method }) {
    if (!live()) return demo.checkout.call(API, { ids, customer, method });
    await me();
    const { data, error } = await Auth.client.rpc('place_order', { p_listing_ids: ids, p_customer: customer, p_method: method });
    if (error) throw new Error(String(error.message || 'Checkout failed.').replace(/^ERROR:\s*/, ''));
    return (data || []).map(o => ({ id: o.id, status: o.status, total: Number(o.total) }));
  };
})();
