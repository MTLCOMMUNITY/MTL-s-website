// Payment confirmation emails. Wording is copied from the MTL PDF; do not edit copy without asking.
const BANNER = 'https://www.moontechlife.com/assets/images/email-banner.jpg';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const COPY = {
  first: {
    subject: 'you did not come to play',
    preview: 'We have something with your name on it.',
    paras: (v) => [
      `Hi ${v.firstName},`,
      'You were the first person to successfully pay and register for this 100 Days Tech Challenge cohort.',
      'So the first MTL laptop is yours.',
      'Yes, really. Read it again small.',
      `Your track is ${v.track}. Your reference number is <b>${v.ref}</b>. Your ₦17,500 certificate fee is complete.`,
      `Send your full name, phone number, delivery address and a clear ID to <a href="mailto:team@moontechlife.com" style="color:#9B7641;">team@moontechlife.com</a>. Use your reference number <b>${v.ref}</b> as the subject. Do not reply to this email, we will not see it.`,
      'You moved first. We noticed.',
      'MTL Team',
    ],
  },
  standard: {
    subject: 'you are in. properly in.',
    preview: 'Keep this number safe.',
    paras: (v) => [
      `Hi ${v.firstName},`,
      `Payment received. Your seat in ${v.track} is confirmed.`,
      `Your reference number is <b>${v.ref}</b>. Keep it safe. Use it anytime you email us.`,
      'Your ₦17,500 certificate fee is complete. MTL will not ask you for another payment for this cohort.',
      'And no, the good things have not finished. You still stand a chance to win a laptop, freebies, and the ₦100,000 cash prize for best graduating student.',
      'We will email onboarding and timetable before classes start.',
      'Welcome inside.',
      'MTL Team',
      `P.S. Need us? Email <a href="mailto:team@moontechlife.com" style="color:#9B7641;">team@moontechlife.com</a> with your reference number <b>${v.ref}</b>. Do not reply to this email, we will not see it.`,
    ],
  },
};

const stripTags = (s) => s.replace(/<[^>]+>/g, '');

export function renderEmail(kind, vars, { testBanner = '' } = {}) {
  const c = COPY[kind];
  const v = { firstName: esc(vars.firstName), track: esc(vars.track), ref: esc(vars.ref) };
  const paras = c.paras(v);
  const subject = (testBanner ? `[TEST] ` : '') + c.subject;
  const body = paras.map((p, i) => {
    const sign = p === 'MTL Team';
    const ps = p.startsWith('P.S.');
    return `<p style="margin:0 0 ${sign ? 18 : 16}px;font-size:16px;line-height:1.6;color:${ps ? '#555555' : '#1a1a1a'};${ps ? 'font-size:14px;border-top:1px solid #ece6d8;padding-top:16px;margin-top:8px;' : ''}${sign ? 'font-weight:700;' : ''}">${p}</p>`;
  }).join('\n');
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#efebe2;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#efebe2;">${esc(c.preview)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efebe2;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fcfcfa;border-radius:16px;overflow:hidden;">
<tr><td background="${BANNER}" bgcolor="#121214" height="283" valign="top" align="center" style="background:#121214 url('${BANNER}') center top/100% 100% no-repeat;height:283px;padding:0;font-family:Georgia,'Times New Roman',serif;">
<div style="padding:104px 24px 0;font-size:26px;line-height:1.2;font-weight:700;color:#ffffff;">CONGRATULATIONS! 🎉</div>
<div style="padding:0 24px;font-size:21px;line-height:1.3;font-weight:700;color:#ffffff;margin-top:22px;">You're officially part of the MTL Community</div>
</td></tr>
<tr><td style="padding:32px 32px 12px;font-family:Arial,Helvetica,sans-serif;">
${testBanner ? `<p style="margin:0 0 16px;padding:10px 12px;background:#fff4cc;border:1px solid #e3c76a;border-radius:8px;font-size:13px;color:#6b5200;">${esc(testBanner)}</p>` : ''}
${body}
</td></tr>
<tr><td style="height:10px;background:linear-gradient(90deg,#9B7641,#f1d28a,#9B7641);font-size:0;line-height:0;">&nbsp;</td></tr>
</table>
</td></tr></table>
</body></html>`;
  const text = paras.map((p) => stripTags(p).replace(/&amp;/g, '&')).join('\n\n');
  return { subject, html, text };
}
