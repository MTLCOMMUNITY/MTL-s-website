// Flutterwave webhook: the only place a payment is trusted.
// Env (Vercel, never client code): FLW_SECRET_KEY, FLW_SECRET_HASH, RESEND_API_KEY, MAIL_FROM,
// ADMIN_EMAIL, SHEET_URL, SHEET_TOKEN, FIRST_PAYER_EMAIL
import { renderEmail } from './_emails.js';

const FEE = 17500;
const TX_PREFIX = 'MTL-C2';
const CODES = {
  'product-design': 'PRD', 'web-development': 'WEB', 'data-analysis': 'DAT', cybersecurity: 'CYB',
  'digital-marketing': 'DGM', 'ai-automation': 'AIA', 'video-editing': 'VID',
};

async function sheet(payload) {
  const r = await fetch(process.env.SHEET_URL, {
    method: 'POST', redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token: process.env.SHEET_TOKEN, ...payload }),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || j.error) throw new Error('sheet: ' + (j && j.error ? j.error : r.status));
  return j;
}

async function send({ to, subject, html, text, key }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], reply_to: 'team@moontechlife.com', subject, html, text }),
  });
  if (!r.ok) throw new Error('resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  console.log('webhook hit', { event: (req.body || {}).event, ref: ((req.body || {}).data || {}).tx_ref, hasHashHeader: !!req.headers['verif-hash'] });
  if (!process.env.FLW_SECRET_HASH || req.headers['verif-hash'] !== process.env.FLW_SECRET_HASH) { console.warn('webhook rejected: secret hash missing or does not match'); return res.status(401).end(); }
  const need = ['FLW_SECRET_KEY', 'SHEET_URL', 'SHEET_TOKEN'];
  const emailReady = !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
  if (need.some((k) => !process.env[k])) { console.error('missing env', need.filter((k) => !process.env[k])); return res.status(500).end(); }

  const data = (req.body || {}).data || {};
  if (!data.id || typeof data.tx_ref !== 'string' || !data.tx_ref.startsWith(TX_PREFIX)) { console.warn('webhook ignored: not an MTL-C2 charge'); return res.status(200).json({ ignored: true }); }

  try {
    // Never trust the payload: ask Flutterwave directly.
    const vr = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(data.id)}/verify`, {
      headers: { Authorization: `Bearer ${process.env.FLW_SECRET_KEY}` },
    });
    if (!vr.ok) { console.error('flutterwave verify failed', vr.status); return res.status(502).end(); }
    const v = (await vr.json()).data || {};
    if (v.status !== 'successful' || v.currency !== 'NGN' || v.tx_ref !== data.tx_ref) { console.warn('webhook ignored: not successful', v.status, v.currency); return res.status(200).json({ ignored: 'not_successful' }); }

    const meta = v.meta || data.meta || {};
    const trackId = meta.track || '';
    const trackTitle = meta.track_title || trackId;
    const email = String(v.customer?.email || '').trim();
    const name = String(v.customer?.name || '').trim();
    const real = Number(v.amount) >= FEE;

    const rec = await sheet({
      action: 'record', txId: String(v.id), txRef: v.tx_ref, paidAt: v.created_at, name, email, phone: v.customer?.phone_number || '',
      track: trackTitle, trackCode: CODES[trackId] || 'GEN', amount: Number(v.amount), type: meta.type || 'application',
      real, firstPayerEmail: process.env.FIRST_PAYER_EMAIL || '',
    });
    if (rec.emailed) return res.status(200).json({ duplicate: true });

    const vars = { firstName: name.split(/\s+/)[0] || 'there', track: trackTitle, ref: rec.ref || 'MTL TEST 000' };

    if (!emailReady) {
      // Resend not set up yet: payment is recorded in the sheet, emails are sent later via /api/send-pending.
      console.warn('email skipped (Resend not configured), recorded', rec.ref);
      return res.status(200).json({ recorded: true, emailPending: true });
    }
    if (!real) {
      // Test or underpaid: email only the admin, never counts toward references or the laptop.
      const m = renderEmail('standard', vars, { testBanner: `TEST payment of ₦${Number(v.amount)} from ${email}. Real students never see this banner.` });
      await send({ to: process.env.ADMIN_EMAIL || email, ...m, key: `t-${v.id}` });
    } else if (rec.role === 'held') {
      await send({
        to: process.env.ADMIN_EMAIL, subject: 'ACTION: chosen laptop winner paid but is not first', key: `h-${v.id}`,
        html: `<p>${name} (${email}) paid but another real payment was confirmed before them. Email 1 was NOT sent. Reference ${rec.ref}, ${trackTitle}. Decide what to do, then send the right email yourself.</p>`,
        text: `${name} (${email}) paid but another real payment was confirmed before them. Email 1 was NOT sent. Reference ${rec.ref}, ${trackTitle}.`,
      });
    } else {
      const m = renderEmail(rec.role === 'first' ? 'first' : 'standard', vars);
      await send({ to: email, ...m, key: `p-${v.id}` });
      if (rec.role === 'first') {
        await send({ to: process.env.ADMIN_EMAIL, subject: 'Laptop winner paid and was emailed', key: `a-${v.id}`, html: `<p>${name} (${email}) paid first. Reference ${rec.ref}.</p>`, text: `${name} (${email}) paid first. Reference ${rec.ref}.` });
      }
    }
    await sheet({ action: 'markEmailed', txId: String(v.id) });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('webhook error', e);
    return res.status(500).end(); // Flutterwave retries; the sheet keeps this idempotent
  }
}
