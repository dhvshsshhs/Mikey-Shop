import { getStore } from '@netlify/blobs';
import { createHash, timingSafeEqual } from 'node:crypto';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const hash = s => createHash('sha256').update(s).digest();
const str = (v, max) => typeof v === 'string' && v.trim() && v.length <= max;
const num = v => Number.isFinite(v) && v > 0 && v <= 1e7;

function valid(d) {
  const s = d?.store;
  return str(s?.name, 60) && str(s.tagline, 200) && /^\d{10,15}$/.test(s.whatsapp) &&
    Array.isArray(d.products) && d.products.length <= 60 &&
    new Set(d.products.map(p => p?.id)).size === d.products.length &&
    d.products.every(p => /^[\w-]{1,30}$/.test(p?.id) && str(p.name, 80) && num(p.points) && num(p.price) &&
      typeof p.available === 'boolean' && typeof p.best === 'boolean' &&
      typeof p.image === 'string' && p.image.length < 90000 && (p.image === '' || p.image.startsWith('data:image/jpeg;base64,')));
}

export default async req => {
  const db = getStore({ name: 'mikey-shop', consistency: 'strong' });
  if (req.method === 'GET') {
    const saved = await db.get('data', { type: 'json' });
    return json(saved ?? null);
  }
  if (req.method !== 'POST') return json({ error: 'طريقة غير مسموحة' }, 405);
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret || secret.length < 12) return json({ error: 'اضبط ADMIN_PASSWORD (12 حرفًا على الأقل) في Netlify' }, 500);
  let given = '';
  try { given = decodeURIComponent((req.headers.get('authorization') || '').replace('Bearer ', '')); } catch {}
  if (!timingSafeEqual(hash(given), hash(secret))) {
    await new Promise(r => setTimeout(r, 1000));
    return json({ error: 'كلمة المرور غير صحيحة' }, 401);
  }
  const body = await req.json().catch(() => null);
  if (body?.check) return json({ ok: true });
  if (!valid(body)) return json({ error: 'بيانات غير صالحة: راجع الأسماء والأسعار والنقاط ورقم واتساب' }, 400);
  await db.setJSON('data', body);
  return json({ ok: true });
};
export const config = { path: '/api/data' };
