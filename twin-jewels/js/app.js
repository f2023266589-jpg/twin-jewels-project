// TEMPORARY DEBUG: shows any hidden page error on screen (remove these 2 lines later)
window.addEventListener('error', e => alert('Page error: ' + e.message));
window.addEventListener('unhandledrejection', e => alert('Page error: ' + (e.reason && e.reason.message ? e.reason.message : e.reason)));

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => 'Rs. ' + Number(n).toLocaleString('en-PK');
const qs = new URLSearchParams(location.search);
let me = null, profile = null, wished = new Set(), CATS = [];

function toast(m) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 2800); }
function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="box"><button class="x" onclick="closeModal()">×</button>${html}</div>`; m.classList.add('show'); }
function closeModal() { $('#modal').classList.remove('show'); }
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

async function loadMe() {
  const { data: { session } } = await sb.auth.getSession(); me = session?.user || null;
  if (me) {
    profile = (await sb.from('profiles').select('*').eq('id', me.id).single()).data;
    wished = new Set(((await sb.from('wishlist').select('product_id')).data || []).map(r => r.product_id));
  }
}

function layout(page) {
  const a = (h, t, k) => `<a href="${h}" class="${page === k ? 'on' : ''}">${t}</a>`;
  document.body.insertAdjacentHTML('afterbegin', `<header><div class="bar">
    <a class="logo" href="index.html">Twin <span>Jewels</span></a>
    <nav>${a('index.html','Home','home')}${a('category.html?aud=women','Women','women')}${a('category.html?aud=men','Men','men')}${a('category.html?aud=unisex','Unisex','unisex')}${a('about.html','About','about')}${a('support.html','Help','support')}</nav>
    <form class="search" id="sf"><select id="sc"><option value="">All types</option><option value="karas">Karas</option><option value="rings">Rings</option><option value="bracelets">Bracelets</option><option value="necklace">Necklace</option></select>
    <input id="sq" placeholder="Search jewellery…"><button class="btn">Go</button></form>
    <div class="icons"><button class="btn ghost" id="cartBtn">🛒<span class="badge" id="cc">0</span></button>
    <span id="authArea"></span> <a class="btn ghost" href="admin.html">${profile?.role === 'admin' ? 'Admin Dashboard' : 'Login as Admin'}</a></div></div></header>
    <div class="modal" id="modal"></div><div id="toast"></div>`);
  document.body.insertAdjacentHTML('beforeend', `<footer><div class="strip"><img src="images/hearts-cute.jpg" alt=""><img src="images/story-beads.jpg" alt=""><img src="images/womens-day.jpg" alt=""><img src="images/walking-pair.jpg" alt=""></div>
    <div class="cols"><div><h4>Twin Jewels</h4><p>Jewellery made with love by two best friends, for every story you want to wear.</p></div>
    <div><h4>Shop</h4><a href="category.html?aud=women">Women</a><a href="category.html?aud=men">Men</a><a href="category.html?aud=unisex">Unisex</a></div>
    <div><h4>Help</h4><a href="about.html">About us</a><a href="support.html">Help &amp; support</a><a href="auth.html">Login / Sign up</a><a href="admin.html">Admin</a></div>
    <div><h4>Follow us</h4><a href="${INSTAGRAM_URL}" target="_blank">Instagram</a></div></div>
    <div class="copy">© ${new Date().getFullYear()} Twin Jewels · Course project</div></footer>`);
  $('#sc').onchange = () => { if ($('#sc').value) location.href = `type.html?cat=${$('#sc').value}`; };
  $('#sf').onsubmit = e => { e.preventDefault(); const c = $('#sc').value, q = $('#sq').value.trim();
    location.href = q ? `category.html?aud=all&cat=${c}&q=${encodeURIComponent(q)}` : c ? `type.html?cat=${c}` : 'category.html?aud=all'; };
  $('#cartBtn').onclick = openCart; $('#modal').onclick = e => e.target.id === 'modal' && closeModal();
  $('#authArea').innerHTML = me
    ? `<span style="font-size:.85rem">Hi, ${esc((profile?.full_name || 'friend').split(' ')[0])}</span> <button class="btn ghost" onclick="openOrders()">My orders</button> <button class="btn" onclick="logout()">Logout</button>`
    : `<a class="btn" href="auth.html?next=${encodeURIComponent(location.pathname.split('/').pop() + location.search)}">Login</a>`;
  refreshCart();
}
async function logout() { await sb.auth.signOut(); location.href = 'index.html'; }
function needLogin() { if (me) return false; toast('Please log in first'); setTimeout(() => location.href = 'auth.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search), 900); return true; }

// ---------- products ----------
let PROD = {};
function card(p) {
  PROD[p.id] = p; const out = p.stock <= 0;
  return `<div class="card"><button class="heart" data-wish="${p.id}">${wished.has(p.id) ? '❤️' : '🤍'}</button>
  <img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy"><div class="in"><h4>${esc(p.name)}</h4>
  <div class="price">${money(p.price)}</div><span class="tag ${out ? 'out' : 'in'}">${out ? 'Out of stock' : 'In stock'}</span>
  <div class="row"><button class="btn" data-shop="${p.id}" ${out ? 'disabled' : ''}>Shop</button><button class="btn ghost" data-cart="${p.id}" ${out ? 'disabled' : ''}>+ Cart</button></div></div></div>`;
}
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-shop],[data-cart],[data-wish]'); if (!t) return;
  if (t.dataset.shop) return checkout([{ p: PROD[t.dataset.shop], qty: 1 }]);
  if (needLogin()) return;
  if (t.dataset.cart) {
    const id = +t.dataset.cart, { data } = await sb.from('cart_items').select('quantity').eq('product_id', id).maybeSingle();
    const { error } = await sb.from('cart_items').upsert({ user_id: me.id, product_id: id, quantity: (data?.quantity || 0) + 1 });
    toast(error ? error.message : 'Added to cart'); refreshCart();
  }
  if (t.dataset.wish) {
    const id = +t.dataset.wish;
    if (wished.has(id)) { await sb.from('wishlist').delete().eq('product_id', id); wished.delete(id); t.textContent = '🤍'; }
    else { await sb.from('wishlist').insert({ product_id: id }); wished.add(id); t.textContent = '❤️'; }
  }
});

// ---------- cart ----------
async function getCart() { return me ? (await sb.from('cart_items').select('quantity, products(*)')).data || [] : []; }
async function refreshCart() { $('#cc').textContent = (await getCart()).reduce((s, i) => s + i.quantity, 0); }
async function openCart() {
  if (needLogin()) return; const items = await getCart();
  if (!items.length) return modal('<h3>Your cart</h3><p>Your cart is empty.</p>');
  const tot = items.reduce((s, i) => s + i.quantity * i.products.price, 0);
  modal(`<h3>Your cart</h3>${items.map(i => `<div class="line"><span>${esc(i.products.name)} × ${i.quantity}</span><span>${money(i.quantity * i.products.price)} <button class="x" style="font-size:1rem" onclick="rmCart(${i.products.id})">🗑</button></span></div>`).join('')}
  <div class="line"><b>Total</b><b>${money(tot)}</b></div><br><button class="btn" id="cco">Checkout</button>`);
  $('#cco').onclick = () => checkout(items.map(i => ({ p: i.products, qty: i.quantity })));
}
async function rmCart(id) { await sb.from('cart_items').delete().eq('product_id', id); refreshCart(); openCart(); }

// ---------- checkout + payment popup (v2 with visible status) ----------
function checkout(items) {
  if (needLogin()) return;
  const tot = items.reduce((s, i) => s + i.p.price * i.qty, 0);
  modal(`<h3>Checkout (v2)</h3>${items.map(i => `<div class="line"><span>${esc(i.p.name)} × ${i.qty}</span><span>${money(i.p.price * i.qty)}</span></div>`).join('')}
  <div class="line"><b>Total</b><b>${money(tot)}</b></div><br>
  <form class="f" id="cf"><input id="cn" placeholder="Full name" required value="${esc(profile?.full_name)}">
  <input id="cp" placeholder="Phone (03xx-xxxxxxx)" required value="${esc(profile?.phone)}"><input id="cci" placeholder="City" required>
  <textarea id="ca" placeholder="Delivery address" required rows="2">${esc(profile?.address)}</textarea>
  <select id="pm"><option>Cash on Delivery</option><option>JazzCash</option><option>Easypaisa</option><option>Card</option></select>
  <input id="pr" placeholder="" style="display:none"><small id="ph" style="color:#7a6a70"></small>
  <button class="btn" id="pay" type="button">Place order</button>
  <p id="st" style="margin-top:8px;font-weight:600;color:#7a1f3d"></p></form>`);

  const st = t => { const el = $('#st'); if (el) el.textContent = t; };
  const upd = () => {
    const m = $('#pm').value, r = $('#pr');
    r.style.display = m === 'Cash on Delivery' ? 'none' : 'block';
    r.required = m !== 'Cash on Delivery';
    r.placeholder = m === 'Card' ? 'Card number (demo – only last 4 digits are saved)' : m + ' account number';
    $('#ph').textContent = m === 'Cash on Delivery' ? 'Pay when your parcel arrives.' : 'Demo payment: no real money is charged.';
  };
  $('#pm').onchange = upd; upd();

  // pressing Enter in a box should do the same as clicking the button
  $('#cf').onsubmit = e => { e.preventDefault(); $('#pay').click(); };

  $('#pay').onclick = async () => {
    try {
      if (!$('#cf').reportValidity()) { st('Please fill in all the boxes.'); return; }
      $('#pay').disabled = true; st('Sending your order…');
      const m = $('#pm').value; let ref = $('#pr').value.trim();
      if (m === 'Card') ref = '**** ' + ref.replace(/\D/g, '').slice(-4); else if (m === 'Cash on Delivery') ref = null;

      const call = sb.rpc('place_order', {
        p_items: items.map(i => ({ product_id: i.p.id, qty: i.qty })),
        p_name: $('#cn').value, p_phone: $('#cp').value, p_address: $('#ca').value,
        p_city: $('#cci').value, p_method: m, p_ref: ref
      });
      const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('No answer from the server after 15 seconds')), 15000));
      const { data, error } = await Promise.race([call, timeout]);

      if (error) { console.error('place_order failed:', error); st('Order failed: ' + error.message); $('#pay').disabled = false; return; }
      modal(`<h3>🎉 Order placed!</h3><p>Your order number is <b>#${data}</b>. Total: ${money(tot)} (${esc(m)}). Thank you for shopping with Twin Jewels.</p><br><button class="btn" onclick="location.reload()">Continue shopping</button>`);
      refreshCart();
    } catch (err) {
      console.error(err);
      st('Problem: ' + (err.message || err));
      const b = $('#pay'); if (b) b.disabled = false;
    }
  };
}
async function openOrders() {
  const { data } = await sb.from('orders').select('*, order_items(product_name,quantity), payments(method,status)').order('created_at', { ascending: false });
  modal(`<h3>My orders</h3>${(data || []).map(o => `<div class="line"><span><b>#${o.id}</b> ${new Date(o.created_at).toLocaleDateString()}<br><small>${o.order_items.map(i => esc(i.product_name) + ' ×' + i.quantity).join(', ')}<br>${o.payments?.[0]?.method || ''} · ${o.payments?.[0]?.status || ''}</small></span><span>${money(o.total)}<br><small>${o.status}</small></span></div>`).join('') || '<p>No orders yet.</p>'}`);
}

// ---------- pages ----------
async function reviewsBlock() {
  // show only reviews that the admin has approved
  const { data } = await sb.from('reviews').select('*').eq('approved', true).order('created_at', { ascending: false }).limit(6);
  $('#revs').innerHTML = (data || []).map(r => `<div class="rev"><div class="stars">${stars(r.rating)}</div><p>${esc(r.comment)}</p><small>— ${esc(r.reviewer_name)}</small></div>`).join('') || '<p class="empty">Be the first to review us!</p>';
  $('#rf').onsubmit = async e => {
    e.preventDefault(); if (needLogin()) return;
    const { error } = await sb.from('reviews').insert({ reviewer_name: profile?.full_name || 'Customer', rating: +$('#rr').value, comment: $('#rc').value });
    if (error) return toast(error.message); $('#rf').reset(); toast('Thanks! Your review will show after admin approval.'); reviewsBlock();
  };
}

async function home() {
    const { data } = await sb
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(8);

    // New Arrivals: show first 4 products
    $('#feat').innerHTML = (data || [])
        .slice(0, 4)
        .map(card)
        .join('');

    // Instagram: show only pictures 2, 6, 7 and 8
    const instaPictures = (data || []).filter((p, index) =>
        [1, 5, 6, 7, ].includes(index)
    );

    $('#insta').innerHTML = instaPictures
        .map(p => `
            <a class="ig"
               href="${esc(p.instagram_url || INSTAGRAM_URL)}"
               target="_blank"
               rel="noopener"
               title="View on Instagram">
                <img src="${esc(p.image_url)}" alt="${esc(p.name)}">
            </a>
        `)
        .join('');

    // Load customer reviews
    reviewsBlock();
}

async function category() {
  const aud = qs.get('aud') || 'all', cat = qs.get('cat') || '';
  $('#ptitle').textContent = aud === 'all' ? 'Search results' : { women: "Women's", men: "Men's", unisex: 'Unisex' }[aud] + ' Jewellery';
  $('#fc').innerHTML = '<option value="">All types</option><option value="karas">Karas</option><option value="rings">Rings</option><option value="bracelets">Bracelets</option><option value="necklace">Necklace</option>'; $('#fc').value = cat; $('#fq').value = qs.get('q') || '';
  const run = async () => {
    let q = sb.from('products').select('*, categories(slug)');
    if (aud !== 'all') q = q.eq('audience', aud);
    if ($('#fp').value) q = q.lte('price', +$('#fp').value);
    if ($('#fs').value === 'in') q = q.gt('stock', 0); if ($('#fs').value === 'out') q = q.eq('stock', 0);
    if ($('#fq').value) q = q.ilike('name', `%${$('#fq').value}%`);
    let { data } = await q.order($('#fo').value === 'desc' ? 'price' : 'price', { ascending: $('#fo').value !== 'desc' });
    if ($('#fc').value) data = data.filter(p => p.categories?.slug === $('#fc').value);
    $('#plist').innerHTML = data.map(card).join('') || '<p class="empty">No jewellery found for these filters.</p>';
  };
  $$('.filters select,.filters input').forEach(el => el.onchange = run); run();
}
function supportPage() {
  $('#mf').onsubmit = async e => { e.preventDefault(); const { error } = await sb.from('support_messages').insert({ name: $('#mn').value, email: $('#me').value, message: $('#mm').value });
    if (error) return toast(error.message); $('#mf').reset(); toast('Message sent! We will reply soon.'); };
}
function authPage() {
  const next = qs.get('next') || 'index.html'; let mode = 'login';
  const set = m => { mode = m; $$('.su').forEach(e => e.style.display = m === 'signup' ? 'block' : 'none'); $('#at').textContent = m === 'signup' ? 'Create account' : 'Welcome back'; $('#ab').textContent = m === 'signup' ? 'Sign up' : 'Login'; $('#sw').textContent = m === 'signup' ? 'Have an account? Login' : 'New here? Sign up'; };
  $('#sw').onclick = () => set(mode === 'login' ? 'signup' : 'login'); set(qs.get('mode') === 'signup' ? 'signup' : 'login');
  $('#af').onsubmit = async e => {
    e.preventDefault(); const email = $('#ae').value, password = $('#ap').value;
    const r = mode === 'signup' ? await sb.auth.signUp({ email, password, options: { data: { full_name: $('#an').value, phone: $('#aph').value } } }) : await sb.auth.signInWithPassword({ email, password });
    if (r.error) return toast(r.error.message); location.href = next;
  };
}

const TYPES = {
  karas: ['Karas', 'Bold steel and gold karas for everyday style.', 'images/kara-gold-id.jpg'],
  rings: ['Rings', 'Dainty rings and stackable sets, perfect for gifting.', 'images/necklace-heart.jpg'],
  bracelets: ['Bracelets', 'Leather, crystal and chain bracelets for every mood.', 'images/bracelet-bridal.jpg'],
  necklace: ['Necklace', 'Pendants and layered chains that shine.', 'images/necklace-medallion.jpg']
};
async function typePage() {
  const cat = qs.get('cat'), t = TYPES[cat];
  if (!t) { $('#plist').innerHTML = '<p class="empty">Unknown category.</p>'; return; }
  document.title = t[0] + ' · Twin Jewels'; $('#ptitle').textContent = t[0]; $('#pdesc').textContent = t[1]; $('#tbanner').src = t[2];
  const run = async () => {
    let q = sb.from('products').select('*, categories!inner(slug)').eq('categories.slug', cat);
    if ($('#fa').value) q = q.eq('audience', $('#fa').value);
    if ($('#fp').value) q = q.lte('price', +$('#fp').value);
    if ($('#fs').value === 'in') q = q.gt('stock', 0); if ($('#fs').value === 'out') q = q.eq('stock', 0);
    const { data } = await q.order('price', { ascending: $('#fo').value !== 'desc' });
    $('#plist').innerHTML = (data || []).map(card).join('') || '<p class="empty">New designs coming soon!</p>';
  };
  $$('.filters select,.filters input').forEach(el => el.onchange = run); run();
}
