// Shared payment processing (record in sheet, then email). Only ever called with transaction data
// that this server has just verified directly with Flutterwave.
// Env (Vercel, never client code): FLW_SECRET_KEY, FLW_SECRET_HASH, RESEND_API_KEY, MAIL_FROM,
// ADMIN_EMAIL, SHEET_URL, SHEET_TOKEN, FIRST_PAYER_EMAIL
import { renderEmail } from './_emails.js';
import { markPaid } from './_db.js';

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

const esc = (x) => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function send({ to, subject, html, text, key }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], reply_to: 'team@moontechlife.com', subject, html, text }),
  });
  if (!r.ok) throw new Error('resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
}


export const TX = { FEE, PREFIX: TX_PREFIX };

// v = transaction data already verified with Flutterwave (successful, NGN, tx_ref checked).
// Returns { ok } or { emailPending } etc. Idempotent via the sheet.
export async function processVerified(v) {
  const emailReady = !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
    const meta = v.meta || {};
    const trackId = meta.track || '';
    const trackTitle = meta.track_title || trackId;
    const email = String(v.customer?.email || '').trim();
    const name = String(v.customer?.name || '').trim();
    // Team test payers (env EXEMPT_TEST_EMAILS, comma separated): treated as a test for counting (no laptop, no real
    // reference number used), but they receive the normal student email so the team can see exactly what students get.
    const exemptList = String(process.env.EXEMPT_TEST_EMAILS || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
    const exempt = exemptList.includes(email.toLowerCase());
    const real = Number(v.amount) >= FEE && !exempt;

    const rec = await sheet({
      action: 'record', txId: String(v.id), txRef: v.tx_ref, paidAt: v.created_at, name, email, phone: v.customer?.phone_number || '',
      track: trackTitle, trackCode: CODES[trackId] || 'GEN', amount: Number(v.amount), type: meta.type || 'application',
      real, firstPayerEmail: process.env.FIRST_PAYER_EMAIL || '',
    });
    if (Number(v.amount) >= FEE) await markPaid(v, rec.ref && real ? rec.ref : '');
    if (rec.emailed) return { duplicate: true };

    const vars = { firstName: name.split(/\s+/)[0] || 'there', track: trackTitle, ref: exempt ? `MTL ${CODES[trackId] || 'GEN'} 000` : (rec.ref || 'MTL TEST 000') };

    if (!emailReady) {
      // Resend not set up yet: payment is recorded in the sheet, emails are sent later via /api/send-pending.
      console.warn('email skipped (Resend not configured), recorded', rec.ref);
      return { recorded: true, emailPending: true };
    }
    if (exempt) {
      await send({ to: email, ...renderEmail('standard', vars), key: `e-${v.id}` });
    } else if (!real) {
      // Test or underpaid: email only the admin, never counts toward references or the laptop.
      const m = renderEmail('standard', vars, { testBanner: `TEST payment of ₦${Number(v.amount)} from ${email}. Real students never see this banner.` });
      await send({ to: process.env.ADMIN_EMAIL || email, ...m, key: `t-${v.id}` });
    } else if (rec.role === 'held') {
      await send({
        to: process.env.ADMIN_EMAIL, subject: 'ACTION: chosen laptop winner paid but is not first', key: `h-${v.id}`,
        html: `<p>${esc(name)} (${esc(email)}) paid but another real payment was confirmed before them. Email 1 was NOT sent. Reference ${esc(rec.ref)}, ${esc(trackTitle)}. Decide what to do, then send the right email yourself.</p>`,
        text: `${name} (${email}) paid but another real payment was confirmed before them. Email 1 was NOT sent. Reference ${rec.ref}, ${trackTitle}.`,
      });
    } else {
      const m = renderEmail(rec.role === 'first' ? 'first' : 'standard', vars);
      await send({ to: email, ...m, key: `p-${v.id}` });
      if (rec.role === 'first') {
        await send({ to: process.env.ADMIN_EMAIL, subject: 'Laptop winner paid and was emailed', key: `a-${v.id}`, html: `<p>${esc(name)} (${esc(email)}) paid first. Reference ${esc(rec.ref)}.</p>`, text: `${name} (${email}) paid first. Reference ${rec.ref}.` });
      }
    }
    await sheet({ action: 'markEmailed', txId: String(v.id) });
  return { ok: true };
}

export async function verifyWithFlutterwave(id) {
  const vr = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(id)}/verify`, { headers: { Authorization: `Bearer ${process.env.FLW_SECRET_KEY}` } });
  if (!vr.ok) { console.error('flutterwave verify failed', vr.status); return null; }
  return (await vr.json()).data || null;
}
