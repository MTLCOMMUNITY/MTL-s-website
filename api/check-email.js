// The application form asks this when someone types their email. If that email already applied,
// the page tells them where they stand instead of letting them apply again.
// For safety it never returns a payment link or any personal details: if they still need to pay,
// the link is emailed to the address itself (at most once every 6 hours per person).
import { createHash } from 'node:crypto';
import { db, dbReady, TRACKS } from './_db.js';
import { sendMail, mailReady } from './_mail.js';
import { renderApplyEmail } from './_applyEmails.js';

const OPEN_UNTIL = '2099-12-31T00:00:00Z';
const RESEND_HOURS = 6;
const payLink = (t) => `https://www.moontechlife.com/scholarship?pay=${t}`;
const tries = new Map(); // light limit per network address (per server instance)

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (!dbReady()) return res.status(200).json({ state: 'new' }); // never block applying
  const b = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : (req.body || {});
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ state: 'invalid' });

  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0] || '').trim();
  const k = createHash('sha256').update(ip).digest('hex').slice(0, 16), now = Date.now();
  const hits = (tries.get(k) || []).filter((t) => now - t < 3600e3); hits.push(now); tries.set(k, hits);
  if (hits.length > 30) return res.status(429).json({ state: 'busy' });

  try {
    const r = await db('GET', 'applications', `select=id,name,first_name,track_id,status,pay_token,link_resent_at&email=eq.${encodeURIComponent(email)}&order=created_at.desc&limit=1`);
    const a = r.ok && r.data && r.data[0];
    if (!a) return res.status(200).json({ state: 'new' });
    if (a.status === 'paid') return res.status(200).json({ state: 'paid' });
    if (a.status === 'applied') return res.status(200).json({ state: 'waiting' });

    // Awarded but not paid (or an old link that had expired): make sure the link is open, then email it.
    if (a.status === 'expired') await db('PATCH', 'applications', `id=eq.${a.id}&status=eq.expired`, { status: 'selected', pay_expires_at: OPEN_UNTIL, open_seat: true });
    let sent = false;
    if (mailReady() && a.pay_token) {
      const cutoff = new Date(now - RESEND_HOURS * 3600e3).toISOString();
      const claim = await db('PATCH', 'applications', `id=eq.${a.id}&or=(link_resent_at.is.null,link_resent_at.lt.%22${encodeURIComponent(cutoff)}%22)`, { link_resent_at: new Date(now).toISOString() });
      if (claim.ok && claim.data && claim.data.length) {
        try { await sendMail({ to: email, ...renderApplyEmail('selected', { name: a.name, first: a.first_name, track: TRACKS[a.track_id], link: payLink(a.pay_token) }), key: `resend-${a.id}-${Math.floor(now / (RESEND_HOURS * 3600e3))}` }); sent = true; }
        catch (e) { console.error('check-email resend failed', e.message); await db('PATCH', 'applications', `id=eq.${a.id}`, { link_resent_at: a.link_resent_at }); }
      }
    }
    return res.status(200).json({ state: 'awarded', sent });
  } catch (e) { console.error('check-email error', e); return res.status(200).json({ state: 'new' }); }
}
