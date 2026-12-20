// Sends confirmation emails for payments already recorded in the sheet but not yet emailed
// (used after Resend is verified). Protected by the sheet token. POST with header x-admin-token.
import { timingSafeEqual } from 'node:crypto';
import { renderEmail } from './_emails.js';

async function sheet(payload) {
  const r = await fetch(process.env.SHEET_URL, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: process.env.SHEET_TOKEN, ...payload }) });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || j.error) throw new Error('sheet');
  return j;
}

const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && timingSafeEqual(x, y); };

export default async function handler(req, res) {
  if (req.method !== 'POST' || !process.env.SHEET_TOKEN || !same(req.headers['x-admin-token'], process.env.SHEET_TOKEN)) return res.status(401).end();
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) return res.status(500).json({ error: 'Resend not configured' });
  const { pending } = await sheet({ action: 'pending' });
  const results = [];
  for (const p of pending) {
    if (p.role === 'held' || p.role === 'test') { results.push({ ref: p.ref, skipped: p.role }); continue; }
    const m = renderEmail(p.role === 'first' ? 'first' : 'standard', { firstName: String(p.name).split(/\s+/)[0] || 'there', track: p.track, ref: p.ref });
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `p-${p.txId}` },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [p.email], reply_to: 'team@moontechlife.com', ...m }),
    });
    if (r.ok) { await sheet({ action: 'markEmailed', txId: p.txId }); results.push({ ref: p.ref, sent: true }); } else results.push({ ref: p.ref, error: r.status });
  }
  return res.status(200).json({ results });
}
