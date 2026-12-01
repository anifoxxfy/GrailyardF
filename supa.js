/* ============================================================
   supa.js — Supabase sign-in (Google). Public values only: the publishable
   key is designed to be public; the database rules protect the data.
   New sign-ins start as customers. Seller and admin roles are assigned
   by hand in Supabase (profiles table). Only those roles see the
   Seller Studio link.
   ============================================================ */
const SUPABASE_URL = 'https://jbxtevnwuhovcsoulhvu.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Czt-Grjiuv_86iQxCnA-HA_e-DVfVmF';
const SIGNED_IN_KEY = 'grailyard.signedInEmail';
const SHOW_DEMO_BAR = false; // the DEMO switcher is for development only; keep false for the live site
const SELLER_ROLES = ['seller', 'admin'];

const Auth = {
  client: (window.supabase && window.supabase.createClient) ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null,
  role: null,
  async googleSignIn() {
    if (!this.client) throw new Error('Sign-in is not connected yet.');
    const { error } = await this.client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
    if (error) throw error;
  },
  async currentUser() {
    if (!this.client) return null;
    const { data } = await this.client.auth.getUser();
    return data && data.user ? data.user : null;
  },
  // reads the role from the database for the signed-in account (customer if no row)
  async loadRole() {
    const u = await this.currentUser();
    if (!u) { this.role = null; return null; }
    // looked up by the Google email through a database function (see the role SQL), so the row's id doesn't have to match
    const { data, error } = await this.client.rpc('my_role');
    if (error) throw error;
    this.role = data || 'buyer';
    return this.role;
  },
  isSeller() { return SELLER_ROLES.includes(this.role); },
  async signOut() {
    try { localStorage.removeItem(SIGNED_IN_KEY); } catch (e) {}
    this.role = null;
    if (this.client) await this.client.auth.signOut();
  }
};

// runs on every page load: link the site's customer session to the Google account, then read the role
Auth.ready = (async () => {
  try {
    const u = await Auth.currentUser();
    Auth.user = u;
    if (!u || !u.email) { if (API.signOutCustomer) await API.signOutCustomer(); return; }
    let stored = null;
    try { stored = localStorage.getItem(SIGNED_IN_KEY); } catch (e) {}
    if (stored !== u.email) {
      await API.signInCustomer(u.email, (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || '');
      try { localStorage.setItem(SIGNED_IN_KEY, u.email); } catch (e) {}
      location.reload();
      return;
    }
    await Auth.loadRole();
  } catch (e) { console.warn('Grailyard sign-in check:', e && e.message ? e.message : e); /* the site keeps working as a guest */ }
})();

// seller and admin accounts get a Seller Studio link in the top bar; everyone else sees nothing new
function ensureSellerLink() {
  if (!Auth.isSeller()) return;
  document.querySelectorAll('.drawer-layer .accthead').forEach(h => {
    const body = h.parentElement;
    if (body.querySelector('.studio-row')) return;
    const a = document.createElement('a');
    a.className = 'seller-link studio-row'; a.href = '#/seller'; a.textContent = 'Open Seller Studio →';
    h.insertAdjacentElement('afterend', a);
  });
  document.querySelectorAll('.topbar-in').forEach(t => {
    if (t.querySelector('.seller-link')) return;
    const a = document.createElement('a');
    a.className = 'seller-link';
    a.href = '#/seller';
    a.textContent = 'Seller Studio';
    const acct = t.querySelector('.acct-btn');
    t.insertBefore(a, acct || null); // sits before the account and bag buttons, so it shows on phones too
  });
}
new MutationObserver(ensureSellerLink).observe(document.body, { childList: true, subtree: true });
window.addEventListener('hashchange', ensureSellerLink);
// Account box: shows only to signed-in accounts. Sellers and admins get a Seller Studio button here.
function renderAccountBox() { const box = document.getElementById('acct-box'); if (box) box.remove(); } // floating box retired; Seller Studio lives in the Account drawer
Auth.ready.then(() => { ensureSellerLink(); renderAccountBox(); });
window.addEventListener('hashchange', renderAccountBox);
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.studio-row')) document.querySelectorAll('.layer').forEach(l => l.remove()); });

