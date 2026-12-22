'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let data, password;
const say = t => $('status').textContent = t;
const field = (label, key, value, type = 'text') => `<label>${label}<input data-k="${key}" type="${type}" value="${esc(value)}"></label>`;
const check = (label, key, on) => `<label><input data-k="${key}" type="checkbox" ${on ? 'checked' : ''}> ${label}</label>`;
function render() {
  const s = data.store;
  $('store').innerHTML = field('اسم المتجر', 'name', s.name) + field('رقم واتساب (بكود الدولة 20)', 'whatsapp', s.whatsapp, 'tel') + field('الوصف', 'tagline', s.tagline);
  $('list').innerHTML = data.products.map((p, i) => `<div class="product" data-i="${i}">${p.image ? `<img class="card" src="${esc(p.image)}" alt="">` : ''}
    ${field('الاسم', 'name', p.name)}${field('النقاط', 'points', p.points, 'number')}${field('السعر EGP', 'price', p.price, 'number')}
    <label>صورة الكارت<input type="file" accept="image/*"></label>${check('متاح', 'available', p.available)}${check('من الأكثر مبيعًا', 'best', p.best)}
    <button class="btn" data-noimg>إزالة الصورة</button><button class="btn" data-remove>حذف المنتج</button></div>`).join('');
}
async function api(body) {
  const r = await fetch('/api/data', { method: 'POST', headers: { authorization: `Bearer ${encodeURIComponent(password)}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'الخادم غير متاح. تأكد من نشر دوال Netlify.');
  return j;
}
$('login').onsubmit = async e => {
  e.preventDefault(); password = $('pass').value; say('جارٍ التحقق…');
  try {
    await api({ check: true });
    const r = await fetch('/api/data', { cache: 'no-store' });
    if (!r.ok) throw new Error('تعذر قراءة المنتجات، حاول مرة أخرى.');
    data = await r.json() || await (await fetch('data/products.json')).json();
    render(); $('login').hidden = true; $('panel').hidden = false; say('');
  } catch (err) { say(err.message); }
};
$('panel').addEventListener('input', e => {
  const t = e.target, k = t.dataset.k; if (!k) return;
  const i = t.closest('[data-i]')?.dataset.i;
  (i === undefined ? data.store : data.products[i])[k] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? Number(t.value) : t.value;
});
$('panel').addEventListener('change', async e => {
  const t = e.target; if (t.type !== 'file' || !t.files[0]) return;
  try {
    const img = await createImageBitmap(t.files[0]);
    const c = Object.assign(document.createElement('canvas'), { width: 480, height: 300 });
    const s = Math.max(480 / img.width, 300 / img.height);
    c.getContext('2d').drawImage(img, (480 - img.width * s) / 2, (300 - img.height * s) / 2, img.width * s, img.height * s);
    data.products[t.closest('[data-i]').dataset.i].image = c.toDataURL('image/jpeg', .8); render();
  } catch { say('تعذر قراءة الصورة. اختر JPG أو PNG.'); }
});
$('panel').addEventListener('click', async e => {
  const t = e.target, i = t.closest('[data-i]')?.dataset.i;
  if (t.id === 'add') { data.products.push({ id: 'p' + Date.now(), name: 'منتج جديد', points: 1000, price: 100, image: '', available: false, best: false }); render(); }
  if (t.hasAttribute('data-noimg')) { data.products[i].image = ''; render(); }
  if (t.hasAttribute('data-remove') && confirm('حذف هذا المنتج؟')) { data.products.splice(i, 1); render(); }
  if (t.id === 'save') { say('جارٍ الحفظ…'); try { await api(data); say('تم الحفظ. حدّث المتجر لرؤية التغييرات.'); } catch (err) { say(err.message); } }
});
