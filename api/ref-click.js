// Counts a visit through an influencer's link. Called by the scholarship page once per browser session.
import { sendToMoonTrack, REF_RE } from './_moontrack.js';

const seen = new Map(); // light per-instance limit: one click per IP per code every 10 minutes
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const b = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : (req.body || {});
  const ref = String(b.ref || '').trim();
  if (!REF_RE.test(ref)) return res.status(400).json({ error: 'invalid' });
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0] || '').trim();
  const key = ip + '|' + ref.toLowerCase(); const now = Date.now();
  if (seen.get(key) > now - 600e3) return res.status(200).json({ ok: true });
  seen.set(key, now); if (seen.size > 5000) seen.clear();
  await sendToMoonTrack({ type: 'click', ref_code: ref });
  return res.status(200).json({ ok: true });
}
