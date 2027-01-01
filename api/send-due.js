// Runs every few minutes (Supabase pg_cron calls it). Safe to call any time or twice: it only does work that is due,
// and every row is claimed in the database before an email is sent.
//   1. retries "application received" emails that failed
//   2. 12 hours after applying: marks the person selected and sends the scholarship email (pay link has no deadline)
//   3. friendly nudges to people who have not paid: 3 days and 7 days after selection (no date in them)
//   4. links with a real end date that has passed are marked expired (none are made now)
//   6. Christmas offer: people the team marked open_seat get a pay link with no deadline (one email each)
import { db, dbReady, sendPaidToMoonTrack, TRACKS } from './_db.js';
import { sendToMoonTrack, moontrackReady } from './_moontrack.js';
import { sendMail, mailReady } from './_mail.js';
import { renderApplyEmail } from './_applyEmails.js';

const SELECT_WAIT_HOURS = Number(process.env.SELECT_WAIT_HOURS || 2);
const NUDGE_DAYS = [3, 7]; // days after selection
const iso = (ms) => new Date(ms).toISOString();
const enc = encodeURIComponent;
const OPEN_UNTIL = '2099-12-31T00:00:00Z'; // an open seat has no real deadline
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
      try { await sendMail({ to: a.email, ...renderApplyEmail('received', { name: a.name, first: a.first_name }), key: `rcv-${a.id}` }); out.received++; }
      catch (e) { out.errors++; await db('PATCH', 'applications', `id=eq.${a.id}`, { received_email_sent_at: null, last_error: String(e.message).slice(0, 200) }); }
    }

    // 2. selection + payment link
    const due = await db('GET', 'applications', `select=id&status=eq.applied&selected_at=is.null&received_email_sent_at=not.is.null&select_after=lte.${enc(iso(now))}&limit=50`);
    for (const d of due.data || []) {
      const c = await db('PATCH', 'applications', `id=eq.${d.id}&status=eq.applied&selected_at=is.null`,
        { status: 'selected', selected_at: iso(now), pay_expires_at: OPEN_UNTIL, open_seat: true, reminder_due_at: iso(now + NUDGE_DAYS[0] * 864e5) });
      const a = c.ok && c.data && c.data[0]; if (!a) continue;
      try { await sendMail({ to: a.email, ...renderApplyEmail('selected', { name: a.name, first: a.first_name, track: TRACKS[a.track_id], link: payLink(a.pay_token) }), key: `sel-${a.id}` }); await db('PATCH', 'applications', `id=eq.${a.id}`, { selected_email_sent_at: iso(Date.now()) }); out.selected++; }
      catch (e) { out.errors++; await db('PATCH', 'applications', `id=eq.${a.id}`, { last_error: 'select email: ' + String(e.message).slice(0, 180) }); }
    }

    // retry selection emails that failed
    const miss = await db('GET', 'applications', `select=*&status=eq.selected&selected_email_sent_at=is.null&selected_at=lte.${enc(iso(now - 120e3))}&pay_expires_at=gt.${enc(iso(now))}&limit=50`);
    for (const a of miss.data || []) {
      try { await sendMail({ to: a.email, ...renderApplyEmail('selected', { name: a.name, first: a.first_name, track: TRACKS[a.track_id], link: payLink(a.pay_token) }), key: `sel-${a.id}` }); await db('PATCH', 'applications', `id=eq.${a.id}`, { selected_email_sent_at: iso(Date.now()) }); out.selected++; }
      catch { out.errors++; }
    }

    // 3. nudges (no deadline in them)
    const rem = await db('GET', 'applications', `select=id,reminder_count&status=eq.selected&paid_at=is.null&selected_email_sent_at=not.is.null&reminder_count=lt.${NUDGE_DAYS.length}&reminder_due_at=lte.${enc(iso(now))}&limit=50`);
    for (const r of rem.data || []) {
      const n = r.reminder_count || 0;
      const next = NUDGE_DAYS[n + 1] ? iso(now + (NUDGE_DAYS[n + 1] - NUDGE_DAYS[n]) * 864e5) : null;
      const c = await db('PATCH', 'applications', `id=eq.${r.id}&reminder_count=eq.${n}`, { reminder_count: n + 1, reminder_sent_at: iso(now), reminder_due_at: next });
      const a = c.ok && c.data && c.data[0]; if (!a) continue;
      try { await sendMail({ to: a.email, ...renderApplyEmail('reminder', { name: a.name, first: a.first_name, track: TRACKS[a.track_id], link: payLink(a.pay_token) }), key: `rem${n + 1}-${a.id}` }); out.reminders++; }
      catch (e) { out.errors++; await db('PATCH', 'applications', `id=eq.${a.id}`, { reminder_count: n, reminder_due_at: iso(now), last_error: 'reminder: ' + String(e.message).slice(0, 180) }); }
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
    // 6. Christmas offer: open seat, no deadline, no reminder
    const xm = await db('GET', 'applications', `select=id&open_seat=is.true&christmas_sent_at=is.null&paid_at=is.null&limit=50`);
    for (const r of xm.data || []) {
      const c = await db('PATCH', 'applications', `id=eq.${r.id}&christmas_sent_at=is.null&paid_at=is.null`,
        { christmas_sent_at: iso(now), status: 'selected', pay_expires_at: OPEN_UNTIL, reminder_due_at: null });
      const a = c.ok && c.data && c.data[0]; if (!a) continue;
      try { await sendMail({ to: a.email, ...renderApplyEmail('christmas', { name: a.name, first: a.first_name, link: payLink(a.pay_token) }), key: `xmas-${a.id}` }); out.christmas = (out.christmas || 0) + 1; }
      catch (e) { out.errors++; await db('PATCH', 'applications', `id=eq.${a.id}`, { christmas_sent_at: null, last_error: 'christmas: ' + String(e.message).slice(0, 180) }); }
    }

    return res.status(200).json(out);
  } catch (e) { console.error('send-due error', e); return res.status(500).json({ error: 'failed', ...out }); }
}
