import { sendToMoonTrack } from './_moontrack.js';
// Tiny Supabase (PostgREST) helper. Server only. Env (Vercel, never client code): SUPABASE_URL, SUPABASE_SERVICE_KEY
const base = () => `${String(process.env.SUPABASE_URL || '').replace(/\/$/, '')}/rest/v1`;
export const dbReady = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY);

function headers(extra = {}) {
  const k = process.env.SUPABASE_SERVICE_KEY;
  const h = { apikey: k, 'Content-Type': 'application/json', ...extra };
  if (k.startsWith('eyJ')) h.Authorization = `Bearer ${k}`; // legacy JWT-style keys
  return h;
}

// q: query string such as "status=eq.applied&select=*". Returns { status, data }.
export async function db(method, table, q = '', body, prefer = 'return=representation') {
  const r = await fetch(`${base()}/${table}${q ? '?' + q : ''}`, {
    method, headers: headers({ Prefer: prefer }), body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, ok: r.ok, data };
}

// Tells MoonTrack that a referred applicant paid. Retried by send-due until it succeeds.
export async function sendPaidToMoonTrack(app, amount = 17500) {
  const ok = await sendToMoonTrack({
    type: 'paid', ref_code: app.ref_code, application_id: app.id, name: app.name,
    applied_at: app.created_at, paid_at: app.paid_at, tx_id: String(app.paid_tx_id || ''), amount,
  });
  if (ok) await db('PATCH', 'applications', `id=eq.${app.id}`, { moontrack_paid_sent: true }, 'return=minimal');
  return ok;
}

export const TRACKS = {
  'product-design': 'Product Design', 'web-development': 'Web Development', 'data-analysis': 'Data Analysis',
  cybersecurity: 'Cybersecurity', 'digital-marketing': 'Digital Marketing', 'ai-automation': 'AI Automation', 'video-editing': 'Video Editing',
};

// Called after a payment was verified with Flutterwave. Idempotent. Never throws.
export async function markPaid(v, paymentRef) {
  try {
    if (!dbReady()) return;
    const ref = String(v.tx_ref || '').replace(/-A[a-z0-9]+$/, '');
    const body = { status: 'paid', paid_at: new Date().toISOString(), paid_tx_id: String(v.id) };
    if (paymentRef) body.payment_ref = paymentRef;
    const r = await db('PATCH', 'applications', `ref=eq.${encodeURIComponent(ref)}&paid_at=is.null`, body);
    const app = r.ok && Array.isArray(r.data) && r.data[0];
    if (app && app.ref_code) await sendPaidToMoonTrack(app, Number(v.amount) || 17500);
  } catch (e) { console.error('markPaid failed', e.message); }
}
