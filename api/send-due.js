// Runs every few minutes (Supabase pg_cron calls it). Safe to call any time or twice: it only does work that is due,
// and every row is claimed in the database before an email is sent.
//   1. retries "application received" emails that failed
//   2. 12 hours after applying: marks the person selected and sends the payment-link email (link valid 24h)
//   3. 4 hours before the link expires: one reminder to people who have not paid
//   4. after 24h: marks unpaid links as expired
import { db, dbReady, sendPaidToMoonTrack } from './_db.js';
import { sendToMoonTrack, moontrackReady } from './_moontrack.js';
import { sendMail, mailReady } from './_mail.js';
import { renderApplyEmail, lagosTime } from './_applyEmails.js';

const SELECT_WAIT_HOURS = Number(process.env.SELECT_WAIT_HOURS || 2);
const PAY_WINDOW_HOURS = Number(process.env.PAY_WINDOW_HOURS || 24);
const REMINDER_AFTER_HOURS = Number(process.env.REMINDER_AFTER_HOURS || 20);
const iso = (ms) => new Date(ms).toISOString();
const enc = encodeURIComponent;
const payLink = (t) => `https://www.moontechlife.com/scholarship?pay=${t}`;

export default async function handler(req, res) {
  if (!dbReady() || !mailReady()) return res.status(503).json({ error: 'not configured' });
  const out = { received: 0, selected: 0, reminders: 0, expired: 0, errors: 0 };
  const now = Date.now();
  try {
    // 1. received emails that failed earlier (older than 2 minutes so we do not race the apply request)
    const lost = await db('GET', 'applications', `select=*&received_email_sent_at=is.null&status=eq.applied&created_at=lte.${enc(iso(now - 120e3))}&limit=50`);
    for (const a of lost.data || []) {
      const c = await db('PATCH', 'applications', `id=eq.${a.id}&received_email_sent_at=is.null`, { received_email_sent_at: iso(now) });
      if (!(c.ok && c.data?.length)) continue;
      try { await sendMail({ to: a.email, ...renderApplyEmail('received', { name: a.name }), key: `rcv-${a.id}` }); out.received++; }
      catch (e) { out.errors++; await db('PATCH', 'applications', `id=eq.${a.id}`, { received_email_sent_at: null, last_error: String(e.message).slice(0, 200) }); }
    }

    // 2. selection + payment link
    const due = await db('GET', 'applications', `select=id&status=eq.applied&selected_at=is.null&received_email_sent_at=not.is.null&select_after=lte.${enc(iso(now))}&limit=50`);
    for (const d of due.data || []) {
      const expires = iso(now + PAY_WINDOW_HOURS * 3600e3);
      const c = await db('PATCH', 'applications', `id=eq.${d.id}&status=eq.applied&selected_at=is.null`,
        { status: 'selected', selected_at: iso(now), pay_expires_at: expires, reminder_due_at: iso(now + REMINDER_AFTER_HOURS * 3600e3) });
      const a = c.ok && c.data && c.data[0]; if (!a) continue;
      try { await sendMail({ to: a.email, ...renderApplyEmail('selected', { name: a.name, link: payLink(a.pay_token), until: lagosTime(a.pay_expires_at) }), key: `sel-${a.id}` }); await db('PATCH', 'applications', `id=eq.${a.id}`, { selected_email_sent_at: iso(Date.now()) }); out.selected++; }
      catch (e) { out.errors++; await db('PATCH', 'applications', `id=eq.${a.id}`, { last_error: 'select email: ' + String(e.message).slice(0, 180) }); }
    }

    // retry selection emails that failed
    const miss = await db('GET', 'applications', `select=*&status=eq.selected&selected_email_sent_at=is.null&selected_at=lte.${enc(iso(now - 120e3))}&pay_expires_at=gt.${enc(iso(now))}&limit=50`);
    for (const a of miss.data || []) {
      try { await sendMail({ to: a.email, ...renderApplyEmail('selected', { name: a.name, link: payLink(a.pay_token), until: lagosTime(a.pay_expires_at) }), key: `sel-${a.id}` }); await db('PATCH', 'applications', `id=eq.${a.id}`, { selected_email_sent_at: iso(Date.now()) }); out.selected++; }
      catch { out.errors++; }
    }

    // 3. reminders
    const rem = await db('GET', 'applications', `select=id&status=eq.selected&paid_at=is.null&reminder_sent_at=is.null&selected_email_sent_at=not.is.null&reminder_due_at=lte.${enc(iso(now))}&pay_expires_at=gt.${enc(iso(now + 3600e3))}&limit=50`);
    for (const r of rem.data || []) {
      const c = await db('PATCH', 'applications', `id=eq.${r.id}&status=eq.selected&reminder_sent_at=is.null`, { reminder_sent_at: iso(now) });
      const a = c.ok && c.data && c.data[0]; if (!a) continue;
      try { await sendMail({ to: a.email, ...renderApplyEmail('reminder', { name: a.name, link: payLink(a.pay_token), until: lagosTime(a.pay_expires_at) }), key: `rem-${a.id}` }); out.reminders++; }
      catch (e) { out.errors++; await db('PATCH', 'applications', `id=eq.${a.id}`, { reminder_sent_at: null, last_error: 'reminder: ' + String(e.message).slice(0, 180) }); }
    }

    // 4. expire unpaid links
    const ex = await db('PATCH', 'applications', `status=eq.selected&paid_at=is.null&pay_expires_at=lt.${enc(iso(now))}`, { status: 'expired' });
    out.expired = (ex.data || []).length;
    for (const a of ex.data || []) if (a.ref_code) await sendToMoonTrack({ type: 'expired', ref_code: a.ref_code, application_id: a.id });

    // 5. MoonTrack: retry paid events that did not get through
    if (moontrackReady()) {
      const todo = await db('GET', 'applications', `select=*&status=eq.paid&ref_code=not.is.null&moontrack_paid_sent=is.false&limit=25`);
      for (const a of todo.data || []) if (await sendPaidToMoonTrack(a)) out.moontrack = (out.moontrack || 0) + 1;
    }
    return res.status(200).json(out);
  } catch (e) { console.error('send-due error', e); return res.status(500).json({ error: 'failed', ...out }); }
}
