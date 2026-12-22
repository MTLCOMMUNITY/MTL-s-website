// Resend sender shared by the apply flow. Env: RESEND_API_KEY, MAIL_FROM
export const mailReady = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
export async function sendMail({ to, subject, html, text, key }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], reply_to: 'team@moontechlife.com', subject, html, text }),
  });
  if (!r.ok) throw new Error('resend ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
