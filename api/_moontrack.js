// Sends referral events to MoonTrack (the influencer portal). Server only.
// Env (Vercel): MOONTRACK_EVENT_SECRET (the same value is saved in MoonTrack's Supabase as MTL_EVENT_SECRET).
// Never throws; returns true when MoonTrack accepted the event.
const URL_ = 'https://esfvpxdmasqcqmsnnifi.supabase.co/functions/v1/scholarship-event';
export const REF_RE = /^[A-Za-z0-9_-]{1,64}$/;
export const moontrackReady = () => (process.env.MOONTRACK_EVENT_SECRET || '').length >= 24;

export async function sendToMoonTrack(event) {
  if (!moontrackReady() || !event || !REF_RE.test(String(event.ref_code || ''))) return false;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    const r = await fetch(URL_, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-mtl-secret': process.env.MOONTRACK_EVENT_SECRET },
      body: JSON.stringify(event),
      signal: ctrl.signal,
    });
    clearTimeout(t);
    if (!r.ok) console.error('moontrack event failed', event.type, r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (e) { console.error('moontrack event error', event.type, e.message); return false; }
}
