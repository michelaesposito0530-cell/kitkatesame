// Mikatak Studio — concept/esame. Vanilla JS, nessuna dipendenza esterna.

const FLAVORS = [
  { id:'classic',   name:'Classic',          color:'#e2231a' },
  { id:'raspberry', name:'Raspberry Dream',  color:'#e6327f' },
  { id:'caramel',   name:'Salted Caramel',   color:'#e8954a' },
  { id:'matcha',    name:'Matcha',           color:'#6fae3e' },
  { id:'cookies',   name:'Cookies & Cream',  color:'#ede6d9', dark:true },
];

const BOX_STYLES = [
  { id:'classic-red', name:'Classic Red',  color:'#c81457' },
  { id:'pastel-pink', name:'Pastel Pink',  color:'#f4b6c2' },
  { id:'kraft-eco',   name:'Kraft Eco',    color:'#c9a876' },
];

const MAX_PIECES = 12;
const BOX_PRICE = 18.90;
const money = n => n.toLocaleString('it-IT', { style:'currency', currency:'EUR' });

/* ---------- persisted app state ---------- */
const STORAGE_KEY = 'kks_cart_v1';
function loadCart(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch(e){ return []; }
}
let cart = loadCart();

const builder = {
  favorites: new Set(),
  pieces: {},        // flavorId -> count
  style: BOX_STYLES[0].id,
  message: '',
};

function persistCart(){
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch(e){}
  window.claude?.hot?.snapshot?.(() => ({ cart }));
}
if (window.claude?.hot){
  window.claude.hot.ready(data => {
    if (data && Array.isArray(data.cart)) cart = data.cart;
    renderCartBadge();
    if (!views.cart.hidden) renderCart();
  });
}

/* ---------- views ---------- */
const views = {
  home: document.getElementById('view-home'),
  builder: document.getElementById('view-builder'),
  cart: document.getElementById('view-cart'),
  checkout: document.getElementById('view-checkout'),
  thanks: document.getElementById('view-thanks'),
};
const backBtn = document.getElementById('backBtn');

function showView(name){
  Object.entries(views).forEach(([key, el]) => { el.hidden = key !== name; });
  backBtn.hidden = name === 'home';
  window.scrollTo({ top: 0 });
}

document.getElementById('logoLink').addEventListener('click', e => {
  e.preventDefault();
  showView('home');
});
backBtn.addEventListener('click', () => {
  if (!views.builder.hidden) {
    const current = getCurrentStep();
    if (current > 1) { goToStep(current - 1); return; }
  }
  showView('home');
});
document.getElementById('cartBtn').addEventListener('click', () => {
  renderCart();
  showView('cart');
});

/* ---------- floating confetti ---------- */
(function initFloaters(){
  const host = document.getElementById('floaters');
  const n = 10;
  for (let i=0;i<n;i++){
    const el = document.createElement('span');
    const size = 10 + Math.random()*18;
    el.style.width = size+'px';
    el.style.height = size+'px';
    el.style.left = Math.random()*100+'%';
    el.style.top = Math.random()*100+'%';
    el.style.transform = `rotate(${Math.random()*40-20}deg)`;
    host.appendChild(el);
  }
})();

/* ---------- home hero carousel ---------- */
const slides = Array.from(document.querySelectorAll('.hero-slide'));
const heroDots = Array.from(document.querySelectorAll('.hero-dot'));
const heroCur = document.getElementById('heroCur');
let heroIndex = 0;

function setHeroSlide(i){
  heroIndex = (i + slides.length) % slides.length;
  slides.forEach((s,idx) => s.classList.toggle('active', idx === heroIndex));
  heroDots.forEach((d,idx) => d.classList.toggle('active', idx === heroIndex));
  heroCur.textContent = String(heroIndex+1).padStart(2,'0');
}
setHeroSlide(0);
heroDots.forEach((d,idx) => d.addEventListener('click', () => setHeroSlide(idx)));
document.getElementById('scrollCue').addEventListener('click', () => setHeroSlide(heroIndex+1));
document.querySelectorAll('[data-go="flavors"]').forEach(btn => {
  btn.addEventListener('click', () => { resetBuilder(); goToStep(1); showView('builder'); });
});
let heroTimer = setInterval(() => setHeroSlide(heroIndex+1), 6000);
document.getElementById('heroTrack').addEventListener('mouseenter', () => clearInterval(heroTimer));

/* ---------- builder: step 1 — choose flavors ---------- */
const flavorRow = document.getElementById('flavorRow');
function renderFlavorRow(){
  flavorRow.innerHTML = FLAVORS.map(f => `
    <button type="button" class="flavor-chip ${builder.favorites.has(f.id)?'selected':''}" data-id="${f.id}">
      <span class="flavor-pack" style="background:${f.color}">
        <span class="flavor-pack-brand">Mikatak</span>
        <span class="flavor-pack-name" style="${f.dark?'color:#5c3b42':''}">${f.name}</span>
      </span>
      <span class="flavor-label">${f.name}</span>
    </button>
  `).join('');
  flavorRow.querySelectorAll('.flavor-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const id = chip.dataset.id;
      builder.favorites.has(id) ? builder.favorites.delete(id) : builder.favorites.add(id);
      renderFlavorRow();
      document.getElementById('toStep2').disabled = builder.favorites.size === 0;
    });
  });
}
document.getElementById('toStep2').addEventListener('click', () => goToStep(2));

/* ---------- builder: step 2 — build your box ---------- */
const packGrid = document.getElementById('packGrid');
function totalPieces(){
  return Object.values(builder.pieces).reduce((s,n) => s+n, 0);
}
function renderPackGrid(){
  packGrid.innerHTML = FLAVORS.map(f => {
    const count = builder.pieces[f.id] || 0;
    return `
      <div class="pack-card" data-id="${f.id}">
        <div class="pack-tile" style="background:${f.color}">
          <span class="pack-tile-brand">Mikatak</span>
          ${count>0?`<span class="pack-tile-count">${count}</span>`:''}
          <span class="pack-tile-name" style="${f.dark?'color:#5c3b42':''}">${f.name}</span>
        </div>
        <div class="pack-tile-controls">
          <button type="button" class="qty-btn" data-act="dec" ${count===0?'disabled':''} aria-label="Togli ${f.name}">&minus;</button>
          <span class="qty-val">${count}</span>
          <button type="button" class="qty-btn" data-act="inc" ${totalPieces()>=MAX_PIECES?'disabled':''} aria-label="Aggiungi ${f.name}">+</button>
        </div>
      </div>
    `;
  }).join('');

  packGrid.querySelectorAll('.pack-card').forEach(card => {
    const id = card.dataset.id;
    card.querySelector('[data-act="inc"]').addEventListener('click', () => {
      if (totalPieces() >= MAX_PIECES) return;
      builder.pieces[id] = (builder.pieces[id]||0) + 1;
      renderPackGrid();
      renderBoxPreview();
    });
    card.querySelector('[data-act="dec"]').addEventListener('click', () => {
      if (!builder.pieces[id]) return;
      builder.pieces[id] -= 1;
      if (builder.pieces[id] <= 0) delete builder.pieces[id];
      renderPackGrid();
      renderBoxPreview();
    });
  });
}
function renderBoxPreview(){
  const total = totalPieces();
  document.getElementById('boxCount').textContent = total;
  const swatches = document.getElementById('boxSwatches');
  let html = '';
  FLAVORS.forEach(f => {
    const n = builder.pieces[f.id] || 0;
    for (let i=0;i<n;i++) html += `<span style="background:${f.color}"></span>`;
  });
  swatches.innerHTML = html;
  document.getElementById('boxPrice').textContent = total > 0 ? money(BOX_PRICE) : money(0);
  document.getElementById('toStep3').disabled = total === 0;
}
document.getElementById('toStep3').addEventListener('click', () => goToStep(3));

/* ---------- builder: step 3 — box style ---------- */
const styleGrid = document.getElementById('styleGrid');
function renderStyleGrid(){
  styleGrid.innerHTML = BOX_STYLES.map(s => `
    <button type="button" class="style-card ${builder.style===s.id?'selected':''}" data-id="${s.id}">
      <span class="style-swatch" style="background:${s.color}"></span>
      <span>${s.name}</span>
    </button>
  `).join('');
  styleGrid.querySelectorAll('.style-card').forEach(card => {
    card.addEventListener('click', () => {
      builder.style = card.dataset.id;
      renderStyleGrid();
    });
  });
}
document.getElementById('giftMessage').addEventListener('input', e => {
  builder.message = e.target.value;
});
document.getElementById('toStep4').addEventListener('click', () => goToStep(4));

/* ---------- builder: step 4 — review ---------- */
function flavorName(id){ return FLAVORS.find(f=>f.id===id)?.name || id; }
function styleName(id){ return BOX_STYLES.find(s=>s.id===id)?.name || id; }

function renderReview(){
  const lines = Object.entries(builder.pieces)
    .filter(([,n]) => n>0)
    .map(([id,n]) => `${n}× ${flavorName(id)}`)
    .join(' · ');
  document.getElementById('reviewBox').innerHTML = `
    <div class="review-row"><span>Pieces</span><span>${totalPieces()} / ${MAX_PIECES}</span></div>
    <div class="review-row review-flavors"><span colspan="2">${lines || 'Nessun pezzo selezionato'}</span></div>
    <div class="review-row"><span>Box style</span><span>${styleName(builder.style)}</span></div>
    ${builder.message ? `<div class="review-row"><span>Message</span><span>&ldquo;${escapeHtml(builder.message)}&rdquo;</span></div>` : ''}
    <div class="review-row total"><span>Total</span><span>${money(BOX_PRICE)}</span></div>
  `;
}
function escapeHtml(s){
  return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

document.getElementById('addToCartBtn').addEventListener('click', () => {
  cart.push({
    id: 'box-' + Date.now(),
    pieces: { ...builder.pieces },
    total: totalPieces(),
    style: builder.style,
    message: builder.message,
    price: BOX_PRICE,
  });
  persistCart();
  renderCartBadge();
  resetBuilder();
  renderCart();
  showView('cart');
});

/* ---------- step navigation ---------- */
const stepEls = Array.from(document.querySelectorAll('.builder-step'));
const stepDotEls = Array.from(document.querySelectorAll('#stepDots span'));
const stepLabel = document.getElementById('stepLabel');
let currentStep = 1;
function getCurrentStep(){ return currentStep; }

function goToStep(n){
  currentStep = n;
  stepEls.forEach(el => { el.hidden = Number(el.dataset.step) !== n; });
  stepDotEls.forEach(d => {
    const s = Number(d.dataset.step);
    d.classList.toggle('done', s < n);
    d.classList.toggle('current', s === n);
  });
  stepLabel.textContent = `step ${n} / 4`;
  if (n === 1) renderFlavorRow();
  if (n === 2) { renderPackGrid(); renderBoxPreview(); }
  if (n === 3) renderStyleGrid();
  if (n === 4) renderReview();
}
function resetBuilder(){
  builder.favorites = new Set();
  builder.pieces = {};
  builder.style = BOX_STYLES[0].id;
  builder.message = '';
  document.getElementById('giftMessage').value = '';
  document.getElementById('toStep2').disabled = true;
}

/* ---------- cart ---------- */
function renderCartBadge(){
  document.getElementById('cartBadge').textContent = cart.length;
}
function removeFromCart(id){
  cart = cart.filter(item => item.id !== id);
  persistCart();
  renderCartBadge();
  renderCart();
}
function renderCart(){
  const list = document.getElementById('cartList');
  if (!cart.length){
    list.innerHTML = '<p class="cart-empty">Il tuo carrello è vuoto.</p>';
  } else {
    list.innerHTML = cart.map(item => {
      const flavorIds = Object.keys(item.pieces);
      const thumbColors = flavorIds.length
        ? Array.from({length:4}, (_,i) => FLAVORS.find(f=>f.id===flavorIds[i % flavorIds.length])?.color || '#eee')
        : ['#eee','#eee','#eee','#eee'];
      return `
        <div class="cart-row" data-id="${item.id}">
          <div class="cart-thumb">${thumbColors.map(c=>`<span style="background:${c}"></span>`).join('')}</div>
          <div class="cart-row-info">
            <div class="name">Create your Box</div>
            <div class="meta">${item.total} pieces · ${styleName(item.style)}</div>
            <button type="button" class="remove-btn">remove &times;</button>
          </div>
          <div class="price">${money(item.price)}</div>
        </div>
      `;
    }).join('');
    list.querySelectorAll('.cart-row').forEach(row => {
      row.querySelector('.remove-btn').addEventListener('click', () => removeFromCart(row.dataset.id));
    });
  }
  const subtotal = cart.reduce((s,i) => s+i.price, 0);
  document.getElementById('cartSubtotal').textContent = money(subtotal);
  document.getElementById('toCheckoutBtn').disabled = cart.length === 0;
}
document.getElementById('toCheckoutBtn').addEventListener('click', () => showView('checkout'));

/* ---------- checkout ---------- */
document.getElementById('checkoutForm').addEventListener('submit', e => {
  e.preventDefault();
  const orderId = 'KK-' + Math.floor(100000 + Math.random()*900000);
  document.getElementById('orderRef').textContent = `Order ${orderId} · simulazione didattica, nessun pagamento reale`;
  cart = [];
  persistCart();
  renderCartBadge();
  showView('thanks');
});
document.getElementById('backToShop').addEventListener('click', () => showView('home'));

/* ---------- boot ---------- */
renderCartBadge();
goToStep(1);
showView('home');
