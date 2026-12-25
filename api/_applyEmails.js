// Emails for the apply -> selected -> pay flow. Wording from the marketer (2026-12-22).
// Lines that made claims the system cannot back up (manual review, "if you are selected", limited seats, seat given to
// another applicant) are replaced with true ones: see COPY below. Do not reintroduce them.
const IMG = (n) => `https://www.moontechlife.com/assets/images/email-${n}.jpg`;
const IMG_H = { received: 405, selected: 405, reminder: 461 }; // height at 600px wide
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const lagosTime = (d) => new Date(d).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true }).replace(',', '') + ' (Lagos time)';

const COPY = {
  received: {
    subject: 'Application received', preview: 'Now wait for our reply', h1: 'Application received', h2: 'Now wait for our reply',
    paras: (v) => [
      `Hello${v.first ? ' ' + v.first : ''},`,
      'Congratulations. We have received your application for the MoonTechLife 100 Days Tech Challenge scholarship.',
      'Our team is reviewing your application and will get back to you as soon as possible.',
      'Please check your email often, including your spam or promotions folder, so you do not miss our reply.',
      'Once you are selected, we will tell you the next step to secure your seat.',
      'Good luck.',
      'The MoonTechLife Team',
    ],
  },
  selected: {
    subject: 'Congratulations, you have been selected', preview: 'Now secure your seat', h1: 'Congratulations 🎉', h2: 'You have been selected',
    paras: (v) => [
      `Hello${v.first ? ' ' + v.first : ''},`,
      'Congratulations. You have been selected for the MoonTechLife 100 Days Tech Challenge scholarship.',
      'Your training is on scholarship. You will learn free of charge.',
      'To secure your seat, you only pay ₦17,500 for your certificate. This payment confirms your seat.',
      `BUTTON`,
      `Your seat is reserved for you until <b>${v.until}</b>. After that, this link expires. Please do not delay.`,
      'Welcome to MoonTechLife.',
      'The MoonTechLife Team',
    ],
  },
  reminder: {
    subject: 'Your seat is still waiting', preview: 'But not for long', h1: 'Your seat is waiting', h2: 'Do not let it expire',
    paras: (v) => [
      `Hello${v.first ? ' ' + v.first : ''},`,
      'You were selected for the MoonTechLife 100 Days Tech Challenge scholarship, but you have not secured your seat yet.',
      'Your training is on scholarship. You only pay ₦17,500 for your certificate to confirm your seat.',
      'BUTTON',
      `Your seat is reserved, but only until <b>${v.until}</b>. After that, your link expires.`,
      'The MoonTechLife Team',
    ],
  },
  christmas: {
    img: 'selected', subject: 'Merry Christmas from MoonTechLife', preview: 'Your seat is still here for you', h1: 'Merry Christmas', h2: 'Your seat is still here for you',
    paras: (v) => [
      `Hello${v.first ? ' ' + v.first : ''},`,
      'Merry Christmas from all of us at MoonTechLife.',
      'You applied for the MoonTechLife 100 Days Tech Challenge scholarship, and we can see you are serious about learning tech. We understand that money may be tight right now, so in the spirit of Christmas we are keeping your seat open for you.',
      'Your training is on scholarship. You only pay ₦17,500 for your certificate to confirm your seat.',
      'BUTTON',
      'This link has no deadline, but please pay as early as you can to secure your seat.',
      'The MoonTechLife Team',
    ],
  },
};

// "ADA OBI" or "ada obi" -> "Ada". Empty if no usable name.
export function firstName(name) {
  const w = String(name || '').trim().split(/\s+/)[0] || '';
  if (!/^[\p{L}'-]{2,30}$/u.test(w)) return '';
  return w.toLowerCase().replace(/(^|[-'])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

export function renderApplyEmail(kind, vars = {}) {
  const c = COPY[kind];
  const v = { until: esc(vars.until || ''), link: vars.link || '', first: esc(firstName(vars.name)) };
  const btn = `<p style="margin:6px 0 22px;"><a href="${esc(v.link)}" style="display:inline-block;background:#111624;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 28px;border-radius:999px;">Pay ₦17,500 and secure your seat</a></p><p style="margin:0 0 16px;font-size:13px;color:#666;word-break:break-all;">Or open this link: ${esc(v.link)}</p>`;
  const paras = c.paras(v);
  const body = paras.map((p) => {
    if (p === 'BUTTON') return btn;
    const sign = p === 'The MoonTechLife Team';
    return `<p style="margin:0 0 ${sign ? 18 : 16}px;font-size:16px;line-height:1.6;color:#1a1a1a;${sign ? 'font-weight:700;' : ''}">${p}</p>`;
  }).join('\n');
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.subject)}</title></head>
<body style="margin:0;padding:0;background:#efebe2;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#efebe2;">${esc(c.preview)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efebe2;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fcfcfa;border-radius:16px;overflow:hidden;">
<tr><td style="padding:0;line-height:0;font-size:0;"><img src="${IMG(c.img || kind)}" width="600" height="${IMG_H[c.img || kind]}" alt="${esc(c.h2)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></td></tr>
<tr><td style="padding:28px 32px 0;font-family:Arial,Helvetica,sans-serif;"><p style="margin:0 0 4px;font-size:13px;font-weight:700;letter-spacing:1.5px;color:#9B7641;text-transform:uppercase;">${esc(c.h1)}</p><p style="margin:0;font-size:24px;line-height:1.25;font-weight:800;color:#111624;">${esc(c.h2)}</p></td></tr>
<tr><td style="padding:20px 32px 12px;font-family:Arial,Helvetica,sans-serif;">
${body}
<p style="margin:8px 0 16px;padding-top:16px;border-top:1px solid #ece6d8;font-size:14px;color:#555;">Need us? Email <a href="mailto:team@moontechlife.com" style="color:#9B7641;">team@moontechlife.com</a>. Please do not reply to this email, we will not see it.</p>
</td></tr>
<tr><td style="height:10px;background:linear-gradient(90deg,#9B7641,#f1d28a,#9B7641);font-size:0;line-height:0;">&nbsp;</td></tr>
</table></td></tr></table></body></html>`;
  const text = paras.map((p) => (p === 'BUTTON' ? `Pay here: ${v.link}` : p.replace(/<[^>]+>/g, ''))).join('\n\n');
  return { subject: c.subject, html, text };
}
