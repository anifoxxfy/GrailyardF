/* main.js — router + demo bar */
async function route() {
  const h = location.hash || '#/', path = h.slice(1).split('?')[0], parts = path.split('/').filter(Boolean);
  await refreshSession();
  try {
    if (parts[0] === 'seller') { await mountStudio(parts[1] || 'dashboard'); funnify($('#app')); window.scrollTo(0, 0); return renderDev(); }
    if (!$('#page')) mountShell();
    fillHeaderSelects();
    const root = $('#page'); root.classList.remove('view-in'); void root.offsetWidth; root.classList.add('view-in');
    const [a, b] = parts;
    if (!a) await viewHome(root);
    else if (a === 'browse') await viewBrowse(root);
    else if (a === 'item') await viewItem(root, b);
    else if (a === 'store') await viewStore(root, b);
    else if (a === 'drops') await viewDrops(root);
    else if (a === 'info') await viewInfo(root, b);
    else await viewHome(root);
    funnify($('#page')); funnify($('.brandname')); updateBadges();
  } catch (e) { console.error(e); toast(e.message || 'Something broke', 'err'); }
  renderDev();
}
function renderDev() {
  if (typeof SHOW_DEMO_BAR !== 'undefined' && !SHOW_DEMO_BAR) { const old = $('#devbar'); if (old) old.remove(); return; }
  let d = $('#devbar'); if (!d) { d = document.createElement('div'); d.id = 'devbar'; document.body.appendChild(d); }
  const inStudio = (location.hash || '').startsWith('#/seller');
  if (innerWidth < 700 && !d.dataset.init) { d.dataset.init = 1; d.classList.add('min'); }
  d.innerHTML = `<span data-act="dev-min" style="cursor:pointer">DEMO ▾</span><button class="${!inStudio ? 'on' : ''}" data-act="nav" data-to="#/">Shopper</button><button class="${inStudio ? 'on' : ''}" data-act="nav" data-to="#/seller">Seller</button><button class="${S.admin ? 'on' : ''}" data-act="dev-admin" title="Lets you upload the policy PDFs">Admin</button><button data-act="dev-reset">Reset</button>`;
}
ACT['dev-min'] = () => $('#devbar').classList.toggle('min');
ACT['dev-admin'] = async () => { await API.setAdmin(!S.admin); route(); };
ACT['dev-reset'] = async () => { if (await confirmBox('Reset all demo data (listings, orders, bag)?', 'Reset')) { await API.resetDemo(); S.cart = []; saveCart(); go('#/'); location.reload(); } };
window.addEventListener('hashchange', () => { $$('.layer').forEach(l => l.remove()); window.scrollTo(0, 0); route(); });
window.addEventListener('storage-full', () => toast('Browser storage is full. Remove some photos or reset the demo.', 'err'));
window.addEventListener('DOMContentLoaded', route);
