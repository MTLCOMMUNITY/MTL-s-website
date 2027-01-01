// Saves a scholarship application in Supabase and sends the "application received" email.
// The page ALSO sends the application to the team inbox (Web3Forms) as a safety copy, so a failure here loses nothing.
import { createHash } from 'node:crypto';
import { db, dbReady, TRACKS } from './_db.js';
import { sendMail, mailReady } from './_mail.js';
import { renderApplyEmail } from './_applyEmails.js';
import { sendToMoonTrack, REF_RE } from './_moontrack.js';

const clean = (s, n) => String(s ?? '').trim().slice(0, n);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!dbReady()) { console.error('apply: Supabase not configured'); return res.status(503).json({ error: 'not configured' }); }
  const b = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : (req.body || {});
  if (b.website) return res.status(200).json({ ok: true }); // honeypot: bots fill this, people never see it

  const firstN = clean(b.first_name, 60), lastN = clean(b.last_name, 60);
  const name = (firstN && lastN) ? `${firstN} ${lastN}` : clean(b.name, 120), email = clean(b.email, 200).toLowerCase(), phone = clean(b.phone, 40), reason = clean(b.reason, 3000);
  const trackId = clean(b.track_id, 40), ref = clean(b.ref, 80);
  const refCode = REF_RE.test(clean(b.ref_code, 64)) ? clean(b.ref_code, 64) : null;
  if (name.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !TRACKS[trackId] || !ref.startsWith('MTL-C2')) return res.status(400).json({ error: 'invalid' });

  // Basic abuse limit: at most 5 applications per hour from one network address.
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket?.remoteAddress || '').trim();
  const ipHash = createHash('sha256').update(ip + (process.env.SUPABASE_URL || '')).digest('hex').slice(0, 32);
  try {
    const since = new Date(Date.now() - 3600e3).toISOString();
    const c = await db('GET', 'applications', `select=id&ip_hash=eq.${ipHash}&created_at=gte.${encodeURIComponent(since)}`);
    if (c.ok && Array.isArray(c.data) && c.data.length >= 5) return res.status(429).json({ error: 'too many' });

    const ins = await db('POST', 'applications', '', { name, first_name: firstN || null, last_name: lastN || null, email, phone, track_id: trackId, reason, ref, ip_hash: ipHash, ref_code: refCode });
    if (ins.status === 409) return res.status(200).json({ ok: true, existing: true }); // same email applied before: nothing new to send
    if (!ins.ok || !Array.isArray(ins.data) || !ins.data[0]) { console.error('apply insert failed', ins.status, JSON.stringify(ins.data).slice(0, 200)); return res.status(500).json({ error: 'failed' }); }
    const row = ins.data[0];
    if (refCode) await sendToMoonTrack({ type: 'applied', ref_code: refCode, application_id: row.id, name, at: row.created_at });

    if (mailReady()) {
      // claim first so two requests can never send it twice
      const claim = await db('PATCH', 'applications', `id=eq.${row.id}&received_email_sent_at=is.null`, { received_email_sent_at: new Date().toISOString() });
      if (claim.ok && claim.data && claim.data.length) {
        try { await sendMail({ to: email, ...renderApplyEmail('received', { name, first: firstN }), key: `rcv-${row.id}` }); }
        catch (e) { console.error('apply email failed', e.message); await db('PATCH', 'applications', `id=eq.${row.id}`, { received_email_sent_at: null, last_error: String(e.message).slice(0, 200) }); }
      }
    }
    return res.status(200).json({ ok: true });
  } catch (e) { console.error('apply error', e); return res.status(500).json({ error: 'failed' }); }
}
