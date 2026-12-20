// Called by the page right after the Flutterwave window reports success. It does NOT trust the page:
// the transaction is re-checked directly with Flutterwave (status, currency, tx_ref) before anything is recorded.
// Safe to call twice (and alongside the webhook): the sheet makes it idempotent.
import { processVerified, verifyWithFlutterwave, TX } from './_process.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : (req.body || {});
  const id = body.transaction_id, ref = body.tx_ref;
  console.log('confirm-payment hit', { id: !!id, ref });
  if (!id || typeof ref !== 'string' || !ref.startsWith(TX.PREFIX)) return res.status(400).json({ error: 'bad request' });
  if (['FLW_SECRET_KEY', 'SHEET_URL', 'SHEET_TOKEN'].some((k) => !process.env[k])) { console.error('confirm-payment: missing env'); return res.status(500).json({ error: 'not configured' }); }
  try {
    const v = await verifyWithFlutterwave(id);
    if (!v) return res.status(502).json({ error: 'could not verify' });
    if (v.status !== 'successful' || v.currency !== 'NGN' || v.tx_ref !== ref) { console.warn('confirm-payment: not a successful matching payment', v.status, v.currency); return res.status(200).json({ ignored: true }); }
    await processVerified(v);
    return res.status(200).json({ ok: true });
  } catch (e) { console.error('confirm-payment error', e); return res.status(500).json({ error: 'failed' }); }
}
