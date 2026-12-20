// Flutterwave webhook (V3: verif-hash header). The payment is always re-checked with Flutterwave.
import { timingSafeEqual } from 'node:crypto';
import { processVerified, verifyWithFlutterwave, TX } from './_process.js';

const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && timingSafeEqual(x, y); };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  console.log('webhook hit', { event: (req.body || {}).event, ref: ((req.body || {}).data || {}).tx_ref, hasHashHeader: !!req.headers['verif-hash'] });
  if (!process.env.FLW_SECRET_HASH || !same(req.headers['verif-hash'], process.env.FLW_SECRET_HASH)) { console.warn('webhook rejected: secret hash missing or does not match'); return res.status(401).end(); }
  if (['FLW_SECRET_KEY', 'SHEET_URL', 'SHEET_TOKEN'].some((k) => !process.env[k])) return res.status(500).end();

  const data = (req.body || {}).data || {};
  if (!data.id || typeof data.tx_ref !== 'string' || !data.tx_ref.startsWith(TX.PREFIX)) { console.warn('webhook ignored: not an MTL-C2 charge'); return res.status(200).json({ ignored: true }); }
  try {
    const v = await verifyWithFlutterwave(data.id);
    if (!v) return res.status(502).end();
    if (v.status !== 'successful' || v.currency !== 'NGN' || v.tx_ref !== data.tx_ref) { console.warn('webhook ignored: not successful', v.status, v.currency); return res.status(200).json({ ignored: 'not_successful' }); }
    return res.status(200).json(await processVerified(v));
  } catch (e) { console.error('webhook error', e); return res.status(500).end(); }
}
