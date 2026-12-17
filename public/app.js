(() => {
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const state = { products: [], category: 'all', query: '', token: sessionStorage.getItem('demoToken') || '', userName: sessionStorage.getItem('demoName') || '', cart: null, authMode: 'login', pendingProduct: null, toastTimer: null, searchTimer: null };
  const glyphs = { 'p-100': '🎒', 'p-101': '👜', 'p-200': '💡', 'p-201': '☕', 'p-300': '🥤' };
  const artClasses = { bags: 'art-bags', home: 'art-home', outdoors: 'art-outdoors' };

  function money(cents) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100); }
  function showToast(message) {
    const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
    clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }
  async function request(path, options = {}) {
    const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}), ...options.headers };
    const response = await fetch(path, { ...options, headers });
    if (response.status === 204) return null;
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error?.message || 'Something went wrong. Please try again.');
    return data;
  }
  function setSignedIn(name, token) {
    state.token = token; state.userName = name || 'Friend'; sessionStorage.setItem('demoToken', token); sessionStorage.setItem('demoName', state.userName);
    $('#accountButton .action-label').textContent = state.userName.split(' ')[0];
    $('#authForm').classList.add('hidden'); $('.auth-tabs').classList.add('hidden'); $('#signedInPanel').classList.remove('hidden'); $('#authError').textContent = '';
  }
  function clearSignedIn() {
    state.token = ''; state.userName = ''; state.cart = null; sessionStorage.removeItem('demoToken'); sessionStorage.removeItem('demoName');
    $('#accountButton .action-label').textContent = 'Account'; $('#authForm').classList.remove('hidden'); $('.auth-tabs').classList.remove('hidden'); $('#signedInPanel').classList.add('hidden'); updateCartCount(); renderCart();
  }
  function openAccount() {
    if (!state.token) setAuthMode('login'); else setSignedIn(state.userName, state.token);
    $('#accountDialog').showModal(); document.body.classList.add('dialog-open');
  }
  function closeDialog(dialog) { if (dialog?.open) dialog.close(); if (!$('dialog[open]')) document.body.classList.remove('dialog-open'); }
  function setAuthMode(mode) {
    state.authMode = mode; $('#nameField').classList.toggle('hidden', mode !== 'register');
    $$('.auth-tab').forEach(tab => { const active = tab.dataset.authMode === mode; tab.classList.toggle('active', active); tab.setAttribute('aria-selected', String(active)); });
    $('#authSubmit').innerHTML = mode === 'login' ? 'Sign in <span>→</span>' : 'Create my account <span>→</span>';
    const password = $('[name="password"]', $('#authForm')); password.autocomplete = mode === 'login' ? 'current-password' : 'new-password'; $('#authError').textContent = '';
  }
  async function loadProducts() {
    const label = $('#resultsLabel'); label.textContent = 'Finding lovely things…';
    try {
      const params = new URLSearchParams(); if (state.query.trim()) params.set('q', state.query.trim());
      const data = await request(`/api/products${params.size ? `?${params}` : ''}`); state.products = data.items; renderProducts();
    } catch (error) { label.textContent = error.message; $('#productGrid').replaceChildren(); $('#emptyState').classList.remove('hidden'); }
  }
  function renderProducts() {
    const products = state.products.filter(p => state.category === 'all' || p.category === state.category);
    $('#resultsLabel').textContent = `${products.length} ${products.length === 1 ? 'good find' : 'good finds'}`;
    $('#emptyState').classList.toggle('hidden', products.length > 0); const grid = $('#productGrid'); grid.replaceChildren();
    products.forEach(product => {
      const card = document.createElement('article'); card.className = 'product-card';
      const image = document.createElement('div'); image.className = `product-image ${artClasses[product.category] || 'art-home'}`;
      const tag = document.createElement('span'); tag.className = 'product-tag'; tag.textContent = product.category === 'bags' ? 'DAILY CARRY' : product.category === 'home' ? 'AT HOME' : 'OUTSIDE';
      const glyph = document.createElement('span'); glyph.className = 'product-glyph'; glyph.setAttribute('aria-hidden', 'true'); glyph.textContent = glyphs[product.id] || '✦';
      const add = document.createElement('button'); add.type = 'button'; add.className = 'quick-add'; add.textContent = '+'; add.setAttribute('aria-label', `Add ${product.name} to your bag`); add.addEventListener('click', () => addToCart(product));
      image.append(tag, glyph, add);
      const info = document.createElement('div'); info.className = 'product-info';
      const text = document.createElement('div'); const name = document.createElement('h3'); name.textContent = product.name; const description = document.createElement('p'); description.textContent = product.description; text.append(name, description);
      const price = document.createElement('span'); price.className = 'product-price'; price.textContent = money(product.priceCents); info.append(text, price); card.append(image, info); grid.append(card);
    });
  }
  function updateCartCount() {
    const count = state.cart?.itemCount || 0; $('#cartCount').textContent = count > 99 ? '99+' : String(count); $('#drawerItemCount').textContent = `(${count})`;
  }
  function renderCart() {
    const content = $('#cartContent'); content.replaceChildren(); const items = state.cart?.items || [];
    if (!items.length) {
      const empty = document.createElement('div'); empty.className = 'cart-empty'; empty.innerHTML = '<div class="empty-bag" aria-hidden="true">☁</div><h3>Your bag is taking a little nap.</h3><p>Add a few good things and they’ll show up here.</p>';
      content.append(empty); $('#cartFooter').classList.add('hidden'); updateCartCount(); return;
    }
    $('#cartFooter').classList.remove('hidden');
    items.forEach(item => {
      const row = document.createElement('article'); row.className = 'cart-item'; const art = document.createElement('div'); art.className = `cart-item-art ${artClasses[item.product.category] || 'art-home'}`; art.textContent = glyphs[item.product.id] || '✦';
      const body = document.createElement('div'); const title = document.createElement('h3'); title.textContent = item.product.name; const unit = document.createElement('p'); unit.textContent = money(item.product.priceCents);
      const qty = document.createElement('div'); qty.className = 'quantity-control';
      const minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', `Remove one ${item.product.name}`); minus.addEventListener('click', () => updateQuantity(item.product.id, item.quantity - 1));
      const number = document.createElement('span'); number.textContent = item.quantity;
      const plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', `Add one ${item.product.name}`); plus.disabled = item.quantity >= 10; plus.addEventListener('click', () => updateQuantity(item.product.id, item.quantity + 1)); qty.append(minus, number, plus); body.append(title, unit, qty);
      const end = document.createElement('div'); end.className = 'item-end'; const total = document.createElement('strong'); total.textContent = money(item.lineTotalCents); const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'remove-item'; remove.textContent = 'Remove'; remove.addEventListener('click', () => removeItem(item.product.id)); end.append(total, remove); row.append(art, body, end); content.append(row);
    });
    $('#cartSubtotal').textContent = money(state.cart.subtotalCents); updateCartCount();
  }
  async function loadCart() {
    if (!state.token) { state.cart = null; renderCart(); return; }
    try { state.cart = await request('/api/cart'); renderCart(); } catch { clearSignedIn(); }
  }
  function openCart() { $('#cartDrawer').classList.add('open'); $('#cartDrawer').setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('visible'); document.body.classList.add('dialog-open'); }
  function closeCart() { $('#cartDrawer').classList.remove('open'); $('#cartDrawer').setAttribute('aria-hidden', 'true'); $('#scrim').classList.remove('visible'); if (!$('dialog[open]')) document.body.classList.remove('dialog-open'); }
  async function addToCart(product) {
    if (!state.token) { state.pendingProduct = product; openAccount(); showToast('Sign in to start your bag.'); return; }
    try { state.cart = await request('/api/cart/items', { method: 'POST', body: JSON.stringify({ productId: product.id }) }); renderCart(); showToast(`${product.name} added to your bag.`); }
    catch (error) { showToast(error.message); }
  }
  async function updateQuantity(productId, quantity) {
    try {
      state.cart = quantity < 1 ? (await request(`/api/cart/items/${productId}`, { method: 'DELETE' }), await request('/api/cart')) : await request(`/api/cart/items/${productId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }); renderCart();
    } catch (error) { showToast(error.message); await loadCart(); }
  }
  async function removeItem(productId) { try { await request(`/api/cart/items/${productId}`, { method: 'DELETE' }); await loadCart(); } catch (error) { showToast(error.message); } }
  async function submitAuth(event) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const errorNode = $('#authError'); errorNode.textContent = '';
    const body = { email: String(form.get('email') || '').trim(), password: String(form.get('password') || '') };
    if (state.authMode === 'register') body.name = String(form.get('name') || '').trim();
    $('#authSubmit').disabled = true; $('#authSubmit').textContent = state.authMode === 'login' ? 'Signing in…' : 'Creating account…';
    try {
      if (state.authMode === 'register') await request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) });
      const session = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: body.email, password: body.password }) });
      setSignedIn(session.user.name, session.token); await loadCart(); showToast(`Welcome, ${session.user.name.split(' ')[0]}!`);
      const pending = state.pendingProduct; state.pendingProduct = null; if (pending) await addToCart(pending);
    } catch (error) { errorNode.textContent = error.message; }
    finally { $('#authSubmit').disabled = false; $('#authSubmit').innerHTML = state.authMode === 'login' ? 'Sign in <span>→</span>' : 'Create my account <span>→</span>'; }
  }
  async function logout() { try { await request('/api/auth/logout', { method: 'POST' }); } catch {} clearSignedIn(); closeDialog($('#accountDialog')); showToast('Signed out. Come back any time.'); }
  async function submitCheckout(event) {
    event.preventDefault(); const data = new FormData(event.currentTarget); const address = Object.fromEntries(['fullName','line1','city','postalCode','countryCode'].map(key => [key, String(data.get(key) || '').trim()])); address.countryCode = address.countryCode.toUpperCase();
    const submit = $('button[type="submit"]', event.currentTarget); submit.disabled = true; submit.textContent = 'Placing your demo order…'; $('#checkoutError').textContent = '';
    try {
      const result = await request('/api/checkout', { method: 'POST', body: JSON.stringify({ address, paymentMethod: data.get('paymentMethod') }) });
      closeDialog($('#checkoutDialog')); closeCart(); event.currentTarget.reset(); $('#orderMessage').textContent = `Thanks for giving the little things a try. Order ${result.order.id.slice(0, 8)} is simulated; no payment was processed.`; $('#orderDialog').showModal(); document.body.classList.add('dialog-open'); state.cart = null; renderCart();
    } catch (error) { $('#checkoutError').textContent = error.message; }
    finally { submit.disabled = false; submit.innerHTML = 'Place demo order <span>→</span>'; }
  }
  function bindEvents() {
    $('#accountButton').addEventListener('click', openAccount); $('#cartButton').addEventListener('click', () => { openCart(); loadCart(); }); $('#closeCart').addEventListener('click', closeCart); $('#scrim').addEventListener('click', closeCart);
    $('#checkoutButton').addEventListener('click', () => { if (!state.token) { closeCart(); openAccount(); showToast('Sign in before checking out.'); return; } closeCart(); $('#checkoutDialog').showModal(); document.body.classList.add('dialog-open'); });
    $('#authForm').addEventListener('submit', submitAuth); $('#checkoutForm').addEventListener('submit', submitCheckout); $('#logoutButton').addEventListener('click', logout);
    $$('.auth-tab').forEach(tab => tab.addEventListener('click', () => setAuthMode(tab.dataset.authMode)));
    $$('[data-close]').forEach(button => button.addEventListener('click', () => closeDialog($(`#${button.dataset.close}`))));
    $('#categories').addEventListener('click', event => { const button = event.target.closest('[data-category]'); if (!button) return; state.category = button.dataset.category; $$('.category-chip').forEach(chip => chip.classList.toggle('active', chip === button)); renderProducts(); });
    $('#searchInput').addEventListener('input', event => { state.query = event.target.value; clearTimeout(state.searchTimer); state.searchTimer = setTimeout(loadProducts, 220); });
    $('#clearSearch').addEventListener('click', () => { $('#searchInput').value = ''; state.query = ''; state.category = 'all'; $$('.category-chip').forEach(chip => chip.classList.toggle('active', chip.dataset.category === 'all')); loadProducts(); });
    $$('dialog').forEach(dialog => dialog.addEventListener('close', () => { if (!$('dialog[open]')) document.body.classList.remove('dialog-open'); }));
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && $('#cartDrawer').classList.contains('open')) closeCart(); });
  }
  bindEvents(); loadProducts(); if (state.token) { setSignedIn(state.userName, state.token); loadCart(); }
})();
