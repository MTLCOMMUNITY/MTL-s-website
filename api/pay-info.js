// Tells the payment page who a personal link belongs to and whether it is still valid. Returns only what the page needs.
import { db, dbReady, TRACKS } from './_db.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!dbReady()) return res.status(503).json({ error: 'not configured' });
  const t = String(req.query?.t || '');
  if (!/^[a-f0-9]{64}$/.test(t)) return res.status(400).json({ state: 'invalid' });
  try {
    const r = await db('GET', 'applications', `select=name,first_name,last_name,email,phone,track_id,ref,status,pay_expires_at,open_seat&pay_token=eq.${t}&limit=1`);
    const a = r.ok && r.data && r.data[0];
    if (!a) return res.status(404).json({ state: 'invalid' });
    if (a.status === 'paid') return res.status(200).json({ state: 'paid', track: TRACKS[a.track_id] });
    if (a.status === 'applied') return res.status(200).json({ state: 'pending' });
    if (a.status === 'expired' || !a.pay_expires_at || new Date(a.pay_expires_at) <= new Date()) return res.status(200).json({ state: 'expired' });
    return res.status(200).json({ state: 'ready', name: (a.first_name && a.last_name) ? `${a.first_name} ${a.last_name}` : a.name, first: a.first_name || '', email: a.email, phone: a.phone || '', trackId: a.track_id, track: TRACKS[a.track_id], ref: a.ref, expiresAt: a.pay_expires_at, openSeat: Boolean(a.open_seat) });
  } catch (e) { console.error('pay-info error', e); return res.status(500).json({ state: 'error' }); }
}
