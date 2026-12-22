'use strict';
const $ = id => document.getElementById(id);
const money = n => `${n.toLocaleString('en-US')} EGP`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let data, cart = {}, orderId;
try { cart = JSON.parse(localStorage.getItem('mikey-cart')) || {}; } catch {}

async function load() {
  for (const url of ['/api/data', 'data/products.json']) {
    try { const r = await fetch(url); if (r.ok) { const j = await r.json(); if (j) return j; } } catch {}
  }
  throw new Error('load');
}
const find = id => data.products.find(p => p.id === id);
function productHTML(p) {
  const art = p.image ? `<img class="card" src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">`
    : `<div class="card"><small>CrossFire</small><strong>${esc(p.points)}</strong><span>ZP</span></div>`;
  return `<article class="product">${art}<h3>${esc(p.name)}</h3><span>${esc(p.points)} ZP</span><span class="price">${money(p.price)}</span>
  <button class="btn" data-add="${esc(p.id)}" ${p.available ? '' : 'disabled'}>${p.available ? 'أضف إلى السلة' : 'غير متاح'}</button></article>`;
}
function render() {
  // drop deleted or unavailable products and bad quantities
  for (const [id, q] of Object.entries(cart)) if (!find(id)?.available || !Number.isInteger(q) || q < 1 || q > 99) delete cart[id];
  try { localStorage.setItem('mikey-cart', JSON.stringify(cart)); } catch {}
  const entries = Object.entries(cart).map(([id, q]) => [find(id), q]);
  const total = entries.reduce((s, [p, q]) => s + p.price * q, 0);
  $('count').textContent = entries.reduce((s, [, q]) => s + q, 0);
  $('total').textContent = money(total);
  $('items').innerHTML = entries.map(([p, q]) => `<div class="row"><span>${esc(p.name)}<br><small>${money(p.price * q)}</small></span>
    <button data-dec="${esc(p.id)}" aria-label="تقليل">−</button><b>${q}</b><button data-inc="${esc(p.id)}" aria-label="زيادة">+</button><button data-del="${esc(p.id)}" aria-label="حذف">🗑</button></div>`).join('')
    || '<p>السلة فارغة. أضف كارتًا من قائمة المنتجات.</p>';
  $('checkout').hidden = !entries.length;
  $('preview').hidden = true;
}
function review() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase();
  orderId = `MS-${Date.now().toString(36).toUpperCase()}-${n}`;
  const lines = Object.entries(cart).map(([id, q]) => { const p = find(id); return `• ${p.name} (${p.points} ZP)\n  الكمية: ${q} × ${money(p.price)} = ${money(p.price * q)}`; });
  const total = Object.entries(cart).reduce((s, [id, q]) => s + find(id).price * q, 0);
  const text = `طلب جديد من ${data.store.name}\nرقم الطلب: ${orderId}\n\n${lines.join('\n')}\n\nالإجمالي: ${money(total)}`;
  $('msg').textContent = text;
  $('send').href = `https://wa.me/${data.store.whatsapp}?text=${encodeURIComponent(text)}`;
  $('preview').hidden = false;
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !data) return;
  const { add, inc, dec, del } = b.dataset;
  if (add || inc) { const id = add || inc; cart[id] = Math.min((cart[id] || 0) + 1, 99); render(); }
  if (dec) { cart[dec]--; render(); }
  if (del) { delete cart[del]; render(); }
  if (add) { $('toast').textContent = 'أضيف إلى السلة'; $('toast').className = 'on'; setTimeout(() => $('toast').className = '', 1500); }
});
$('openCart').onclick = () => $('cart').showModal();
$('closeCart').onclick = () => $('cart').close();
$('review').onclick = review;
document.addEventListener('pointermove', e => {
  const c = e.target.closest('.product, .stage')?.querySelector('.card'); if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty('--y', `${((e.clientX - r.left) / r.width - .5) * 22}deg`);
  c.style.setProperty('--x', `${(.5 - (e.clientY - r.top) / r.height) * 22}deg`);
});
load().then(d => {
  data = d;
  $('tagline').textContent = d.store.tagline;
  $('phone').textContent = '0' + d.store.whatsapp.slice(2);
  $('wa').href = `https://wa.me/${d.store.whatsapp}`;
  $('all').innerHTML = d.products.map(productHTML).join('');
  const best = d.products.filter(p => p.best);
  $('best').innerHTML = best.map(productHTML).join('');
  $('bestTitle').parentElement.hidden = !best.length;
  render();
}).catch(() => $('all').textContent = 'تعذر تحميل المنتجات. أعد تحديث الصفحة.');
