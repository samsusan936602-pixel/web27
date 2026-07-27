/* SoapCraft Studio — account center */
(function () { (async () => {
  const root = document.getElementById('acctRoot');
  const me = SCS.auth.me();
  if (!me) { location.href = 'login.html'; return; }

  document.getElementById('acctTitle').textContent = `Hello, ${me.name.split(' ')[0]}`;
  document.getElementById('acctSub').textContent = me.email;

  const tab = new URLSearchParams(location.search).get('tab') || 'overview';
  const NAV = [
    ['overview', 'Overview', 'home'],
    ['orders', 'Orders', 'pkg'],
    ['addresses', 'Addresses', 'pin'],
    ['profile', 'Profile', 'user'],
  ];
  const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${{
    home: '<path d="m4 11 8-7 8 7v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20z"/>',
    pkg: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5"/>',
    pin: '<path d="M12 21s-7-5.3-7-11a7 7 0 0 1 14 0c0 5.7-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"/>',
    logout: '<path d="M9 21H5.5A1.5 1.5 0 0 1 4 19.5v-15A1.5 1.5 0 0 1 5.5 3H9"/><path d="m15 16 4-4-4-4M19 12H9"/>',
  }[n]}</svg>`;

  const fmtDate = iso => new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  async function panel() {
    if (tab === 'orders') {
      const { orders } = await SCS.orders.list();
      return `<div class="panel"><h2 class="h-2">Order History</h2><p class="lead" style="font-size:.95rem;margin-bottom:14px">Every batch of supplies, accounted for.</p>
        ${orders.length ? orders.map(o => `
          <div class="order-row">
            <div><span class="oid">${o.id}</span><br><small style="color:var(--bark-soft)">${fmtDate(o.created)} · ${o.lines.reduce((s, l) => s + l.qty, 0)} items</small></div>
            <span class="pill ${o.status === 'Processing' ? 'amber' : 'green'}">${o.status}</span>
            <b>${SCS.money(o.totals.total)}</b>
          </div>`).join('') :
        `<div class="empty-state"><div class="ico">${icon('pkg')}</div><h3 class="h-3">No orders yet</h3><p class="lead" style="margin:8px auto 20px">Your first supply run starts here.</p><a class="btn btn-primary" href="shop.html">Shop supplies</a></div>`}
      </div>`;
    }
    if (tab === 'addresses') {
      const addrs = me.addresses || [];
      return `<div class="panel"><h2 class="h-2">Saved Addresses</h2><p class="lead" style="font-size:.95rem;margin-bottom:20px">Where the good boxes go.</p>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">
          ${addrs.map((a, i) => `<div class="addr-card"><b>${SCS.esc(a.name)}</b>${i === 0 ? '<span class="pill green def">Default</span>' : ''}<p style="margin-top:8px;color:var(--bark-soft);font-size:.92rem">${SCS.esc(a.street)}<br>${SCS.esc(a.city)}, ${SCS.esc(a.state)} ${SCS.esc(a.zip)}<br>${SCS.esc(a.country)}</p></div>`).join('')}
          <button class="addr-card" id="addAddr" style="display:flex;align-items:center;justify-content:center;min-height:150px;border-style:dashed;font-weight:800;color:var(--olive);cursor:pointer">+ Add Address</button>
        </div></div>`;
    }
    if (tab === 'profile') {
      return `<div class="panel"><h2 class="h-2">Profile</h2><p class="lead" style="font-size:.95rem;margin-bottom:20px">How makers know you.</p>
        <form id="profForm" style="max-width:460px">
          <div class="field"><label>Full name</label><input id="pName" value="${SCS.esc(me.name)}"></div>
          <div class="field"><label>Email</label><input value="${SCS.esc(me.email)}" disabled style="opacity:.6"></div>
          <div class="field"><label>Maker type</label>
            <select id="pType">
              ${['Hobbyist / DIY lover', 'Etsy seller', 'Small batch brand', 'Homestead maker'].map(t => `<option ${me.makerType === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select></div>
          <button class="btn btn-primary" type="submit">Save Changes</button>
        </form></div>`;
    }
    /* overview */
    const { orders } = await SCS.orders.list();
    const last = orders[0];
    return `
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-bottom:24px" data-stagger>
        <div class="panel" style="text-align:center"><div style="font-family:var(--font-display);font-size:2.4rem;color:var(--olive)">${orders.length}</div><div style="font-size:.88rem;color:var(--bark-soft)">Orders placed</div></div>
        <div class="panel" style="text-align:center"><div style="font-family:var(--font-display);font-size:2.4rem;color:var(--olive)">${SCS.cart.count()}</div><div style="font-size:.88rem;color:var(--bark-soft)">Items in cart</div></div>
        <div class="panel" style="text-align:center"><div style="font-family:var(--font-display);font-size:2.4rem;color:var(--olive)">${(me.addresses || []).length}</div><div style="font-size:.88rem;color:var(--bark-soft)">Saved addresses</div></div>
      </div>
      <div class="panel">
        <h2 class="h-3">Latest Order</h2>
        ${last ? `<div class="order-row"><div><span class="oid">${last.id}</span><br><small style="color:var(--bark-soft)">${fmtDate(last.created)}</small></div><span class="pill amber">${last.status}</span><b>${SCS.money(last.totals.total)}</b></div>`
        : `<p style="color:var(--bark-soft);padding:14px 0">No orders yet — your workbench awaits.</p><a class="btn btn-primary btn-sm" href="shop.html?cat=kits" style="margin-top:8px">Browse starter kits</a>`}
      </div>`;
  }

  root.innerHTML = `
    <div class="account-layout">
      <nav class="account-nav">
        ${NAV.map(([k, t, i]) => `<a href="account.html?tab=${k}" class="${tab === k ? 'on' : ''}">${icon(i)}${t}</a>`).join('')}
        <a href="#" id="logoutBtn">${icon('logout')}Sign Out</a>
      </nav>
      <div id="acctPanel"><div class="veil-loading"><div class="spinner"></div></div></div>
    </div>`;

  document.getElementById('logoutBtn').addEventListener('click', async e => {
    e.preventDefault();
    await SCS.auth.logout();
    SCS.toast('Signed out — see you soon');
    setTimeout(() => location.href = 'index.html', 600);
  });

  document.getElementById('acctPanel').innerHTML = await panel();
  window.SCS_OBSERVE && window.SCS_OBSERVE();

  document.getElementById('addAddr')?.addEventListener('click', async () => {
    const a = { name: me.name, street: '456 Workshop Ave', city: 'Boulder', state: 'CO', zip: '80301', country: 'United States' };
    await SCS.auth.update({ addresses: [...(me.addresses || []), a] });
    SCS.toast('Address saved');
    location.reload();
  });
  document.getElementById('profForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    await SCS.auth.update({ name: document.getElementById('pName').value.trim(), makerType: document.getElementById('pType').value });
    SCS.toast('Profile updated');
  });
  })().catch(err => { console.error(err); root.innerHTML = '<div class="empty-state"><h3 class="h-3">Something went wrong</h3></div>'; });
})();
