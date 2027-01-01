import {
  SCHOLARSHIP, SHOW_PLACEHOLDERS, tracks, whatYouGet, applicationPrompts,
  awardNightVideo, videoTestimonials, screenshotTestimonials, faqs,
} from '../data/scholarship.js';
import { initPathFinder } from './pathfinder.js';
import { homeTestimonials } from '../data/testimonials.js';
import { WEB3FORMS_ACCESS_KEY } from '../components/RegistrationModal.js';

const naira = (n) => '₦' + Number(n).toLocaleString('en-NG');
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const state = { trackId: null, busy: false };

/* ---------- one consistent icon style ---------- */
const ICONS = {
  design: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/><circle cx="19" cy="5" r="1.5"/>',
  code: '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5M13.5 5l-3 14"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5L16 9.5"/>',
  megaphone: '<path d="M4 10v4h3l8 4V6L7 10z"/><path d="M18 9a4 4 0 010 6M7 14l1 5h3l-1-4"/>',
  spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 3v4M17 5h4"/>',
  play: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
  book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M8 7h7M8 11h5"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.3"/><path d="M16 14.2c3 .2 5 2.4 5 5.3"/>',
  hammer: '<path d="M14 6l4 4-8 8-4-4z"/><path d="M13 3l3 3M4 21l3-3"/>',
  gift: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M12 9v12M3 13h18M12 9C9 9 7 7 8.5 5.5S12 6 12 9zM12 9c3 0 5-2 3.5-3.5S12 6 12 9z"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2 19h20l-2-4H4z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/>',
};
const icon = (k, cls = 'w-6 h-6') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ''}</svg>`;

/* ---------- static text from config ---------- */
function fillStatic() {
  const fee = naira(SCHOLARSHIP.certificateFee);
  const set = (id, fn) => { const el = $(id); if (el) fn(el); };
  set('fee-inline', (e) => { e.textContent = fee; });
  document.querySelectorAll('.summary-fee').forEach((el) => { el.textContent = fee; });
  set('receipt-value', (e) => { e.textContent = naira(SCHOLARSHIP.valueNaira); });
  ['success-whatsapp', 'closed-whatsapp', 'faq-whatsapp', 'seat-whatsapp'].forEach((id) => set(id, (e) => { e.href = SCHOLARSHIP.whatsappUrl; }));
  $('checkout-submit-text').textContent = SCHOLARSHIP.collectPaymentOnApply ? `Submit application and pay ${fee}` : 'Submit my application';
  $('reason-hint').textContent = `At least ${SCHOLARSHIP.minReasonLength} characters`;

  if (SCHOLARSHIP.eligibility?.length) {
    $('eligibility-block').classList.remove('hidden');
    $('eligibility-list').innerHTML = SCHOLARSHIP.eligibility.map((e) => `<li class="flex gap-2"><span class="text-[#946300]">•</span><span>${esc(e)}</span></li>`).join('');
  }
  if (SCHOLARSHIP.selectionNote) { $('selection-note').textContent = SCHOLARSHIP.selectionNote; $('selection-note').classList.remove('hidden'); }

  $('prompts').innerHTML = applicationPrompts.map((p, i) => `
    <li class="flex gap-4"><span class="w-8 h-8 rounded-full bg-[#FEF3D6] text-[#946300] text-sm font-bold flex items-center justify-center shrink-0">${i + 1}</span>
      <div><p class="font-bold">${esc(p.title)}</p><p class="text-sm text-gray-600 mt-0.5">${esc(p.text)}</p></div></li>`).join('');
}

/* ---------- urgency (hero) ---------- */
function renderDemand() {
  $('slots-number').textContent = SCHOLARSHIP.slotsPerTrack ?? '';
  const n = SCHOLARSHIP.registrationsCount;
  const base = 'Awarded through an application, not first come first served.';
  $('demand-sub').textContent = (typeof n === 'number' && n > 0) ? `${n.toLocaleString('en-NG')} applications received so far. ${base}` : base;
}

function initCountdown() {
  const text = $('deadline-text');
  const boxes = $('countdown-boxes');
  const iso = SCHOLARSHIP.deadlineISO;
  const end = iso ? new Date(iso).getTime() : NaN;
  if (Number.isNaN(end)) {
    boxes.classList.add('hidden');
    text.textContent = 'Applications closing soon';
    return;
  }
  text.textContent = SCHOLARSHIP.deadlineLabel || '';
  text.classList.toggle('mt-2', Boolean(SCHOLARSHIP.deadlineLabel));
  const tick = () => {
    const ms = end - Date.now();
    if (ms <= 0) { boxes.classList.add('hidden'); text.textContent = 'Applications are closed'; setClosed('Applications are closed', 'Follow our community channels to hear about the next cohort.'); return false; }
    const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    boxes.innerHTML = [['Days', d], ['Hrs', h], ['Min', m], ['Sec', s]].map(([l, v]) => `
      <div class="min-w-[50px] text-center bg-[#FAFAFA] border border-[#EAE8E3] rounded-xl px-2 py-1.5">
        <div class="text-lg font-extrabold tabular-nums leading-tight">${String(v).padStart(2, '0')}</div>
        <div class="text-[9px] uppercase tracking-wider text-gray-500 font-semibold">${l}</div></div>`).join('');
    return true;
  };
  if (tick()) { const id = setInterval(() => { if (!tick()) clearInterval(id); }, 1000); }
}

function setClosed(title, text) {
  $('closed-title').textContent = title;
  $('closed-text').textContent = text;
  $('checkout-form-view').classList.add('hidden');
  $('checkout-success-view').classList.add('hidden');
  $('checkout-closed-view').classList.remove('hidden');
}

/* ---------- learning paths ---------- */
const list = (items) => items.map((i) => `<li class="flex gap-2.5 text-sm text-gray-700 leading-relaxed"><span class="mt-2 w-1.5 h-1.5 rounded-full bg-[#9B7641] shrink-0"></span><span>${esc(i)}</span></li>`).join('');

function renderPaths() {
  $('path-tabs').innerHTML = tracks.map((t) => `
    <button type="button" role="tab" data-path="${esc(t.id)}" aria-selected="false"
      class="path-tab flex items-center gap-3 text-left rounded-2xl border border-[#EAE8E3] bg-[#FAFAFA] p-3 sm:p-4 transition-all hover:border-[#9B7641]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9B7641]">
      <span class="flex w-10 h-10 shrink-0 rounded-xl items-center justify-center" style="background:${t.tint}">${icon(t.icon, 'w-5 h-5')}</span>
      <span class="text-sm font-bold leading-tight">${esc(t.title)}</span>
    </button>`).join('');

  const show = (id, userClick) => {
    const t = tracks.find((x) => x.id === id);
    document.querySelectorAll('.path-tab').forEach((b) => {
      const on = b.dataset.path === id;
      b.setAttribute('aria-selected', on);
      b.style.borderColor = on ? '#111624' : '';
      b.style.background = on ? '#fff' : '';
    });
    const box = $('path-detail');
    box.innerHTML = `
      <div class="flex items-center gap-4 mb-4"><span class="flex w-14 h-14 rounded-2xl items-center justify-center" style="background:${t.tint}">${icon(t.icon, 'w-7 h-7')}</span>
        <h3 class="text-2xl sm:text-3xl font-extrabold tracking-tight">${esc(t.title)}</h3></div>
      <p class="text-base text-gray-700 leading-relaxed mb-7">${esc(t.intro)}</p>
      <div class="grid sm:grid-cols-2 gap-x-8 gap-y-7">
        <div><p class="text-xs font-bold uppercase tracking-wider text-[#9B7641] mb-3">What you will learn</p><ul class="space-y-2">${list(t.learn)}</ul></div>
        <div><p class="text-xs font-bold uppercase tracking-wider text-[#9B7641] mb-3">Tools and techniques</p><ul class="space-y-2">${list(t.tools)}</ul></div>
        <div><p class="text-xs font-bold uppercase tracking-wider text-[#9B7641] mb-3">What you can create</p><ul class="space-y-2">${list(t.create)}</ul></div>
        <div><p class="text-xs font-bold uppercase tracking-wider text-[#9B7641] mb-3">Where it is useful</p><p class="text-sm text-gray-700 leading-relaxed">${esc(t.useful)}</p></div>
      </div>
      <div class="rounded-2xl p-5 mt-7 flex gap-4" style="background:${t.tint}"><span class="shrink-0 mt-0.5">${icon('spark', 'w-5 h-5')}</span>
        <div><p class="text-[11px] font-bold uppercase tracking-wider text-[#111624]/60 mb-1">The AI side</p><p class="text-sm font-semibold leading-relaxed">${esc(t.ai)}</p></div></div>
      <button type="button" data-pick="${esc(t.id)}" class="mt-7 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#111624] hover:bg-[#232938] text-white font-semibold text-sm transition-all">Apply for ${esc(t.title)}
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg></button>`;
    box.querySelector('[data-pick]').addEventListener('click', () => { selectTrack(id); $('apply').scrollIntoView({ behavior: 'smooth' }); });
    if (userClick && window.innerWidth < 1024) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  document.querySelectorAll('.path-tab').forEach((b) => b.addEventListener('click', () => show(b.dataset.path, true)));
  show(tracks[0].id, false);

  $('track-options').innerHTML = tracks.map((t) => `
    <label class="flex items-center gap-2 p-3 rounded-2xl border border-gray-200 bg-white cursor-pointer text-xs font-semibold transition-colors hover:border-[#9B7641]/60 has-[:checked]:border-[#9B7641] has-[:checked]:bg-[#FFF6DD]">
      <input type="radio" name="track" value="${esc(t.id)}" class="accent-[#9B7641] w-3.5 h-3.5 shrink-0"><span>${esc(t.title)}</span></label>`).join('');
  document.querySelectorAll('input[name="track"]').forEach((r) => r.addEventListener('change', () => { state.trackId = r.value; }));
}

function selectTrack(id) {
  state.trackId = id;
  const radio = document.querySelector(`input[name="track"][value="${CSS.escape(id)}"]`);
  if (radio) radio.checked = true;
}

/* ---------- AI chips, rewards, value ---------- */

function renderRewardList() {
  const items = [
    { icon: 'laptop', title: 'Laptops', text: 'Stand a chance to win a laptop.' },
    { icon: 'gift', title: 'Other giveaways', text: 'More prizes for active participants.' },
    { icon: 'briefcase', title: 'Internship opportunities', text: 'Practical experience and potential internships.' },
  ];
  $('reward-list').innerHTML = items.map((r) => `
    <li class="flex items-center gap-4 rounded-2xl bg-white/80 p-4">
      <span class="flex w-11 h-11 shrink-0 rounded-xl bg-[#EDE4FF] text-[#6B46C1] items-center justify-center">${icon(r.icon, 'w-5 h-5')}</span>
      <div><p class="font-extrabold text-sm">${esc(r.title)}</p><p class="text-sm text-gray-600">${esc(r.text)}</p></div>
    </li>`).join('');
}

function renderValue() {
  $('value-list').innerHTML = whatYouGet.map((t) => `
    <li class="flex items-start gap-4 px-5 py-4 sm:px-6">
      <span class="mt-0.5 w-6 h-6 rounded-full bg-[#FEF3D6] text-[#946300] text-xs font-bold flex items-center justify-center shrink-0">✓</span>
      <p class="text-sm sm:text-base font-semibold leading-snug">${esc(t)}</p>
    </li>`).join('');
}

/* ---------- community ---------- */
function renderAwardVideo() {
  const v = awardNightVideo;
  const box = $('award-video');
  if (v.youtubeId) box.innerHTML = `<iframe class="w-full h-full" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtubeId)}" title="${esc(v.caption)}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  else if (v.mp4) box.innerHTML = `<video class="w-full h-full object-cover bg-black" controls preload="metadata" playsinline ${v.poster ? `poster="${esc(v.poster)}"` : ''} src="${esc(v.mp4)}"></video>`;
  else box.innerHTML = `<div class="w-full h-full flex items-center justify-center bg-[#EDE4FF] text-sm font-bold">Award night video coming soon</div>`;
}

function renderTestimonials() {
  const real = homeTestimonials.filter((t) => t.platformLink);
  $('testimonials-grid').innerHTML = real.map((t) => `
    <a href="${esc(t.platformLink)}" target="_blank" rel="noopener noreferrer"
       class="card-transition block bg-white rounded-3xl border border-[#EAE8E3] p-6 space-y-4 hover:-translate-y-1 hover:border-[#9B7641]/50">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3"><span class="w-10 h-10 rounded-full bg-[#111624] text-white flex items-center justify-center text-sm font-bold">${esc(t.avatarLetter)}</span>
          <div><p class="text-sm font-extrabold">${esc(t.name)}</p><p class="text-xs text-gray-500">${esc(t.role)}</p></div></div>
        <span class="px-2.5 py-1 rounded-full bg-[#F4F4F5] text-[10px] font-semibold uppercase tracking-wider text-gray-600">${esc(t.platform)}</span>
      </div>
      <p class="text-sm text-gray-700 leading-relaxed [&_strong]:font-bold">${t.quoteHtml}</p>
      <span class="text-xs font-semibold text-[#9B7641]">${esc(t.linkText)} →</span>
    </a>`).join('');
}

/* ---------- video testimonials + screenshots ----------
   Every video frame is a square (1:1). The videos are exported square and every cover is designed square, so the cover fills its frame exactly. */
function videoCard(v, sizeClass = '') {
  let media;
  if (v.youtubeId) media = `<iframe class="w-full h-full" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtubeId)}" title="${esc(v.name || 'Learner testimonial')}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  else if (v.mp4) media = `<video class="block w-full h-full object-cover bg-black" preload="metadata" playsinline aria-label="${esc([v.name, v.role].filter(Boolean).join(', '))}" ${v.poster ? `poster="${esc(v.poster)}"` : ''} src="${esc(v.mp4)}"></video>`;
  else media = `<div class="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#EDE4FF] text-center p-4"><span class="w-14 h-14 rounded-full bg-[#111624] text-white flex items-center justify-center"><svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span><p class="text-sm font-bold">Video testimonial</p><p class="text-xs text-gray-600">Coming soon</p></div>`;
  const playBtn = v.mp4 ? `<button type="button" class="video-play absolute inset-0 w-full h-full" aria-label="Play ${esc([v.name, v.role].filter(Boolean).join(', '))}"><span class="absolute right-[5%] bottom-[5%] inline-flex items-center gap-1.5 rounded-full bg-[#FDCF3C] border-2 border-white pl-3 pr-4 py-1.5 text-xs sm:text-sm font-bold text-[#111624] shadow-sm"><svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4v16l14-8z"/></svg>Watch</span></button>` : '';
  return `<figure class="${sizeClass} aspect-square rounded-3xl overflow-hidden bg-black border border-[#EAE8E3]"><div class="relative w-full h-full">${media}${playBtn}</div></figure>`;
}

const CARD = 'snap-start shrink-0 w-[82%] sm:w-[46%] lg:w-[31%]';

function shotCard(t, i) {
  const frames = ['bg-[#FEF3D6]', 'bg-[#EDE4FF]', 'bg-white'];
  return `<a href="${esc(t.src)}" target="_blank" rel="noopener noreferrer" aria-label="Open this message in full" class="${CARD} aspect-square rounded-3xl ${frames[i % 3]} border border-[#EAE8E3] p-3 flex items-center justify-center">
      <img src="${esc(t.src)}" width="${t.w}" height="${t.h}" alt="${esc(t.alt)}" loading="lazy" draggable="false" class="max-w-full max-h-full w-auto h-auto rounded-2xl block">
    </a>`;
}

function renderVideos() {
  const row = videoTestimonials.filter((v) => v.slot === 'row');
  const opener = videoTestimonials.find((v) => v.slot === 'afterRow');
  const last = videoTestimonials.find((v) => v.slot === 'last');
  // One horizontal carousel, one card size: the three videos, the next video, the screenshots, then the final video.
  const shotOrder = [0, 3, 1, 2, 4];
  const items = [
    ...row.map((v) => videoCard(v, CARD)),
    ...(opener ? [videoCard(opener, CARD)] : []),
    ...shotOrder.filter((k) => screenshotTestimonials[k]).map((k, n) => shotCard(screenshotTestimonials[k], n)),
    ...(last ? [videoCard(last, CARD)] : []),
  ];
  const track = $('video-grid');
  track.innerHTML = items.join('');
  // Tap the cover to play: the player controls appear and any other video pauses.
  track.querySelectorAll('.video-play').forEach((btn) => btn.addEventListener('click', () => {
    const vid = btn.parentElement.querySelector('video');
    if (!vid) return;
    track.querySelectorAll('video').forEach((o) => { if (o !== vid) o.pause(); });
    vid.controls = true; btn.remove(); vid.play().catch(() => {});
  }));
  // Arrows for mouse users (touch users just swipe).
  const prev = $('video-prev'); const next = $('video-next');
  const step = () => { const c = track.firstElementChild; return c ? c.getBoundingClientRect().width + 24 : 300; };
  const sync = () => {
    const max = track.scrollWidth - track.clientWidth - 4;
    prev.disabled = track.scrollLeft <= 4; next.disabled = track.scrollLeft >= max;
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  track.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  sync();
}

/* ---------- FAQ ---------- */
function renderFaq() {
  const fill = (line) => ({
    __PAYMENT_NOTE__: SCHOLARSHIP.paymentTimingNote,
    __SELECTION_NOTE__: SCHOLARSHIP.selectionNote,
    __PRIZE_NOTE__: SCHOLARSHIP.prizeRulesNote,
  }[line] ?? line);
  $('faq-list').innerHTML = faqs.map((f, i) => {
    const paras = f.a.map((p) => (typeof p === 'object' ? (SHOW_PLACEHOLDERS ? `<p class="rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2 text-xs font-semibold">To confirm (MTL): ${esc(p.tbc)}</p>` : '') : `<p class="whitespace-pre-line">${esc(fill(p))}</p>`)).join('');
    return `<div class="bg-white border border-[#EAE8E3] rounded-2xl">
      <button type="button" class="faq-btn w-full flex items-center justify-between gap-4 text-left px-5 py-4" aria-expanded="false" aria-controls="faq-a-${i}">
        <span class="text-sm sm:text-base font-bold">${esc(f.q)}</span>
        <svg class="faq-icon w-5 h-5 shrink-0 text-[#9B7641] transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
      </button>
      <div id="faq-a-${i}" class="hidden px-5 pb-5 text-sm text-gray-600 leading-relaxed space-y-3">${paras}</div>
    </div>`;
  }).join('');
  document.querySelectorAll('.faq-btn').forEach((btn) => btn.addEventListener('click', () => {
    const panel = $(btn.getAttribute('aria-controls'));
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    panel.classList.toggle('hidden', open);
    btn.querySelector('.faq-icon').classList.toggle('rotate-180', !open);
  }));
}

/* ---------- application form ---------- */
function showError(msg) { const el = $('checkout-error'); el.textContent = msg; el.classList.toggle('hidden', !msg); }

function validate() {
  const first = $('co-first').value.trim(), last = $('co-last').value.trim();
  const email = $('co-email').value.trim();
  const phone = $('co-phone').value.trim();
  const reason = $('co-reason').value.trim();
  if (!state.trackId) return 'Please choose a path.';
  if (first.length < 2) return 'Please enter your first name.';
  if (last.length < 2) return 'Please enter your last name (surname).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Please enter a valid email address.';
  if (phone.replace(/\D/g, '').length < 10) return 'Please enter a valid phone number.';
  if (reason.length < SCHOLARSHIP.minReasonLength) return `Please tell us a little more (at least ${SCHOLARSHIP.minReasonLength} characters).`;
  if (!$('co-consent').checked) return 'Please tick the box to confirm, including the ₦17,500 certificate fee, and accept the Terms and Privacy Policy.';
  return '';
}

async function sendApplication(p) {
  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: WEB3FORMS_ACCESS_KEY,
      subject: `Cohort 2 scholarship application: ${p.track}`,
      from_name: 'MoonTechLife scholarship page',
      name: p.name, first_name: p.first, last_name: p.last, email: p.email, phone: p.phone, track: p.track,
      reason_for_scholarship: p.reason, reference: p.ref,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) throw new Error('We could not send your application. Please try again, or email Team@moontechlife.com.');
}

function loadFlutterwave() {
  if (window.FlutterwaveCheckout) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.flutterwave.com/v3.js';
    s.onload = resolve;
    s.onerror = () => reject(new Error('Your application was sent, but the payment window could not load. We will email you about payment.'));
    document.head.appendChild(s);
  });
}

function setBusy(on) {
  state.busy = on;
  $('checkout-submit').disabled = on;
  if (on) $('checkout-submit-text').textContent = 'Submitting…';
  else fillStaticSubmitText();
}
function fillStaticSubmitText() {
  $('checkout-submit-text').textContent = SCHOLARSHIP.collectPaymentOnApply ? `Submit application and pay ${naira(SCHOLARSHIP.certificateFee)}` : 'Submit my application';
}

function showSuccess(email, ref, paid) {
  $('success-title').textContent = paid ? 'Application and payment received' : 'Application received';
  $('success-text').textContent = paid
    ? `Thank you. We are confirming your payment and reviewing your application, and we will email ${email} with next steps.`
    : `Thank you. We have received your application and sent a confirmation to ${email}. Please watch your inbox, including spam or promotions, because our reply with your next step will come from team@moontechlife.com.`;
  $('success-ref').textContent = ref; $('success-ref-wrap').hidden = !paid;
  $('checkout-form-view').classList.add('hidden');
  $('checkout-success-view').classList.remove('hidden');
  $('apply').scrollIntoView({ behavior: 'smooth' });
}

/* ---------- already applied? ---------- */
// When someone types an email that already applied, tell them where they stand instead of a second application.
// The server never sends back a payment link: if they still need to pay, it emails the link to that address.
const existing = { email: '', state: 'new' };
async function checkExisting(email) {
  email = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { showExisting('new', ''); return 'new'; }
  if (email === existing.email) { showExisting(existing.state, email); return existing.state; }
  let info = { state: 'new' };
  try { const r = await fetch('/api/check-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }); info = await r.json(); } catch (e) { /* never block applying */ }
  const st = ['waiting', 'awarded', 'paid'].includes(info.state) ? info.state : 'new';
  existing.email = email; existing.state = st;
  showExisting(st, email);
  return st;
}
function showExisting(st, email) {
  const box = $('existing-notice'); if (!box) return;
  const msg = {
    awarded: ['You already have a scholarship', `Your next step is to pay the ₦17,500 certificate fee to secure your seat. We have sent your payment link to ${email}. Please check your inbox, and your spam or promotions folder too.`],
    waiting: ['You have already applied', `We are reviewing your application and will email ${email} with your next step. There is no need to apply again.`],
    paid: ['You are already in', `You have paid your certificate fee, so there is nothing more to do here. Your details were sent to ${email}.`],
  }[st];
  box.hidden = !msg;
  if (msg) { $('existing-title').textContent = msg[0]; $('existing-text').textContent = msg[1]; }
  $('checkout-submit').hidden = Boolean(msg);
}

async function onSubmit(e) {
  e.preventDefault();
  if (state.busy) return;
  showError('');
  const err = validate();
  if (err) { showError(err); return; }
  setBusy(true);
  const already = await checkExisting($('co-email').value);
  setBusy(false);
  if (already !== 'new') { $('existing-notice').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }

  const track = tracks.find((t) => t.id === state.trackId);
  const p = {
    first: $('co-first').value.trim(), last: $('co-last').value.trim(),
    name: `${$('co-first').value.trim()} ${$('co-last').value.trim()}`, email: $('co-email').value.trim(), phone: $('co-phone').value.trim(),
    reason: $('co-reason').value.trim(), track: track.title,
    ref: `${SCHOLARSHIP.txRefPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  };
  const paying = SCHOLARSHIP.collectPaymentOnApply;
  if (paying && !SCHOLARSHIP.flutterwavePublicKey) { showError('Payments are not switched on yet (missing VITE_FLW_PUBLIC_KEY).'); return; }

  setBusy(true);
  try {
    await sendApplication(p);
  } catch (ex) { showError(ex.message); setBusy(false); return; }
  // Also save it in our database (starts the emails). The copy above already reached the team, so a failure here loses nothing.
  try {
    await fetch('/api/apply', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: p.name, first_name: p.first, last_name: p.last, email: p.email, phone: p.phone, reason: p.reason, track_id: track.id, ref: p.ref, ref_code: currentReferral(), website: $('co-website')?.value || '' }) });
  } catch (e) { /* safety copy already sent */ }

  if (!paying) { setBusy(false); showSuccess(p.email, p.ref, false); return; }

  try {
    await loadFlutterwave();
    window.FlutterwaveCheckout({
      public_key: SCHOLARSHIP.flutterwavePublicKey,
      tx_ref: p.ref, amount: SCHOLARSHIP.testChargeAmount || SCHOLARSHIP.certificateFee, currency: SCHOLARSHIP.currency,
      payment_options: 'card,banktransfer,ussd',
      customer: { email: p.email, phone_number: p.phone, name: p.name },
      meta: { track: track.id, track_title: track.title, cohort: 'cohort-2' },
      customizations: { title: 'MoonTechLife', description: '100 Days Tech Challenge certificate (Cohort 2)', logo: `${location.origin}/assets/images/logo-header.png` },
      // The client callback is NOT proof of payment. The webhook verifies it server-side.
      callback: (r) => { setBusy(false); if (r && (r.status === 'successful' || r.status === 'completed')) { confirmPayment(r); showSuccess(p.email, p.ref, true); } else showError('Your application was sent, but payment was not completed.'); },
      onclose: () => setBusy(false),
    });
  } catch (ex) { showError(ex.message); setBusy(false); }
}


// Tell our server a payment finished. The server re-checks it with Flutterwave; the page is never trusted.
function confirmPayment(r) {
  try {
    const id = r && (r.transaction_id || r.id), ref = r && r.tx_ref;
    if (!id || !ref) return;
    fetch('/api/confirm-payment', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transaction_id: id, tx_ref: ref }) }).catch(() => {});
  } catch (e) { /* never block the success screen */ }
}

function initReasonCount() {
  const ta = $('co-reason'); const c = $('reason-count');
  ta.addEventListener('input', () => { const n = ta.value.trim().length; c.textContent = n; c.classList.toggle('text-emerald-600', n >= SCHOLARSHIP.minReasonLength); });
}

function initStickyCta() {
  const bar = $('sticky-cta'); const hero = $('hero'); const apply = $('apply');
  if (!bar || !('IntersectionObserver' in window)) return;
  let heroVisible = true, applyVisible = false;
  const update = () => bar.classList.toggle('translate-y-full', heroVisible || applyVisible);
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; update(); }).observe(hero);
  new IntersectionObserver(([e]) => { applyVisible = e.isIntersecting; update(); }).observe(apply);
}

/* ---------- webinar seat offer (skip the application, pay to secure a seat) ---------- */
const seat = { open: false, busy: false, trackId: null, timer: null };

function webinarEnd() {
  const iso = SCHOLARSHIP.webinarOffer?.endISO;
  const t = iso ? new Date(iso).getTime() : NaN;
  return Number.isNaN(t) ? null : t;
}
function webinarIsOpen() {
  const w = SCHOLARSHIP.webinarOffer;
  if (!w?.enabled) return false;
  const end = webinarEnd();
  return end === null || Date.now() < end;
}

function setApplicationDisabled(off) {
  const panel = $('application-panel');
  panel.classList.toggle('opacity-60', off);
  panel.classList.toggle('blur-[3px]', off);
  panel.classList.toggle('pointer-events-none', off);
  panel.classList.toggle('select-none', off);
  panel.setAttribute('aria-disabled', String(off));
  panel.querySelectorAll('input, textarea, button').forEach((el) => { el.disabled = off; });
}

function paintSeatTimer() {
  const boxes = $('seat-countdown'); const note = $('seat-timer-note'); const btn = $('seat-open');
  const end = webinarEnd();
  if (!webinarIsOpen()) {
    boxes.innerHTML = '';
    note.textContent = 'The seat offer has closed.';
    btn.disabled = true; btn.textContent = 'Seat offer closed';
    $('seat-form-wrap').classList.add('hidden');
    $('webinar-offer').classList.add('hidden');
    setApplicationDisabled(false);
    if (seat.timer) { clearInterval(seat.timer); seat.timer = null; }
    return;
  }
  if (end === null) { boxes.innerHTML = ''; note.textContent = SHOW_PLACEHOLDERS ? 'Timer starts when the seat window is set.' : ''; return; }
  const ms = end - Date.now();
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, sec = Math.floor(ms / 1e3) % 60;
  boxes.innerHTML = [['Days', d], ['Hrs', h], ['Min', m], ['Sec', sec]].map(([l, v]) => `
    <div class="min-w-[56px] text-center bg-white border border-[#EBDDB4] rounded-xl px-2 py-2">
      <div class="text-xl font-extrabold tabular-nums leading-tight">${String(v).padStart(2, '0')}</div>
      <div class="text-[9px] uppercase tracking-wider text-gray-500 font-semibold">${l}</div></div>`).join('');
  note.textContent = 'Left to secure your seat without applying.';
}

function seatError(msg) { const el = $('seat-error'); el.textContent = msg; el.classList.toggle('hidden', !msg); }

async function onSeatSubmit(e) {
  e.preventDefault();
  if (seat.busy) return;
  seatError('');
  if (!webinarIsOpen()) { seatError('The seat offer has closed.'); paintSeatTimer(); return; }
  const name = $('seat-name').value.trim(), email = $('seat-email').value.trim(), phone = $('seat-phone').value.trim();
  if (!seat.trackId) return seatError('Please choose a path.');
  if (name.length < 3 || !name.includes(' ')) return seatError('Please enter your full name (first and last).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return seatError('Please enter a valid email address.');
  if (phone.replace(/\D/g, '').length < 10) return seatError('Please enter a valid phone number.');
  if (!$('seat-consent').checked) return seatError('Please accept the Terms and Privacy Policy to continue.');
  if (!SCHOLARSHIP.flutterwavePublicKey) return seatError('Payments are not switched on yet (missing VITE_FLW_PUBLIC_KEY).');

  const track = tracks.find((t) => t.id === seat.trackId);
  const ref = `${SCHOLARSHIP.txRefPrefix}-W-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  seat.busy = true; $('seat-submit').disabled = true; $('seat-submit-text').textContent = 'Please wait…';
  const reset = () => { seat.busy = false; $('seat-submit').disabled = false; $('seat-submit-text').textContent = 'Continue to payment'; };
  try {
    // keep the lead even if the payment is not completed
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: WEB3FORMS_ACCESS_KEY, subject: `Webinar seat started: ${track.title}`, from_name: 'MoonTechLife scholarship page', name, email, phone, track: track.title, type: 'webinar-seat', reference: ref }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) throw new Error('We could not save your details. Please try again, or email Team@moontechlife.com.');
    await loadFlutterwave();
    window.FlutterwaveCheckout({
      public_key: SCHOLARSHIP.flutterwavePublicKey, tx_ref: ref, amount: SCHOLARSHIP.testChargeAmount || SCHOLARSHIP.certificateFee, currency: SCHOLARSHIP.currency,
      payment_options: 'card,banktransfer,ussd',
      customer: { email, phone_number: phone, name },
      meta: { type: 'webinar-seat', track: track.id, track_title: track.title, cohort: 'cohort-2' },
      customizations: { title: 'MoonTechLife', description: '100 Days Tech Challenge: webinar seat (Cohort 2)', logo: `${location.origin}/assets/images/logo-header.png` },
      // The client callback is NOT proof of payment. The backend webhook verifies it.
      callback: (r) => {
        reset();
        if (r && (r.status === 'successful' || r.status === 'completed')) {
          confirmPayment(r);
          $('seat-form-wrap').classList.add('hidden'); $('seat-success').classList.remove('hidden');
          $('seat-success-text').textContent = `Thank you, ${name.split(' ')[0]}. We are confirming your payment and will contact ${email} with your next steps.`;
          $('seat-ref').textContent = ref;
        } else seatError('Payment was not completed. You can try again while the seat offer is open.');
      },
      onclose: reset,
    });
  } catch (ex) { seatError(ex.message); reset(); }
}

function initWebinar() {
  const box = $('webinar-offer');
  if (!SCHOLARSHIP.webinarOffer?.enabled) return;
  box.classList.remove('hidden');
  $('seat-track-options').innerHTML = tracks.map((t) => `
    <label class="flex items-center gap-2 p-3 rounded-2xl border border-gray-200 bg-white cursor-pointer text-xs font-semibold transition-colors hover:border-[#9B7641]/60 has-[:checked]:border-[#9B7641] has-[:checked]:bg-[#FFF6DD]">
      <input type="radio" name="seat-track" value="${esc(t.id)}" class="accent-[#9B7641] w-3.5 h-3.5 shrink-0"><span>${esc(t.title)}</span></label>`).join('');
  document.querySelectorAll('input[name="seat-track"]').forEach((r) => r.addEventListener('change', () => { seat.trackId = r.value; }));
  $('seat-open').addEventListener('click', () => $('seat-form-wrap').classList.toggle('hidden'));
  $('seat-form').addEventListener('submit', onSeatSubmit);
  setApplicationDisabled(webinarIsOpen());
  paintSeatTimer();
  seat.timer = setInterval(paintSeatTimer, 1000);
}

/* ---------- Influencer referral (?ref=CODE) ---------- */

const REF_KEY = 'mtl_ref';
const REF_DAYS = 30;
// Remembers the last influencer link this visitor came through (for 30 days) and counts the visit once per session.
function captureReferral() {
  try {
    const code = (new URLSearchParams(location.search).get('ref') || '').trim();
    if (/^[A-Za-z0-9_-]{1,64}$/.test(code)) {
      localStorage.setItem(REF_KEY, JSON.stringify({ code, at: Date.now() }));
      if (sessionStorage.getItem('mtl_ref_counted') !== code) {
        sessionStorage.setItem('mtl_ref_counted', code);
        fetch('/api/ref-click', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: code }) }).catch(() => {});
      }
    }
  } catch (e) { /* storage blocked: referral not remembered */ }
}
function currentReferral() {
  try {
    const v = JSON.parse(localStorage.getItem(REF_KEY) || 'null');
    if (v && /^[A-Za-z0-9_-]{1,64}$/.test(v.code) && Date.now() - v.at < REF_DAYS * 864e5) return v.code;
  } catch (e) { /* ignore */ }
  return '';
}

/* ---------- Personal payment link (?pay=TOKEN) ---------- */

async function initPayLink() {
  const t = new URLSearchParams(location.search).get('pay');
  if (!t) return false;
  const show = (title, text, until) => {
    $('checkout-form-view').classList.add('hidden'); $('checkout-success-view').classList.add('hidden');
    $('checkout-pay-view').classList.remove('hidden');
    $('pay-title').textContent = title; $('pay-text').textContent = text; $('pay-until').textContent = until || '';
  };
  setApplicationDisabled(false);
  $('apply').scrollIntoView({ behavior: 'smooth' });
  show('Checking your link...', '', '');
  $('pay-btn').classList.add('hidden');
  let info = null;
  try { const r = await fetch('/api/pay-info?t=' + encodeURIComponent(t), { cache: 'no-store' }); info = await r.json(); } catch (e) { info = { state: 'error' }; }
  if (info.state === 'paid') { show('Your seat is already secured', `Your payment for ${info.track} has been received. Check your email for your confirmation.`); return true; }
  if (info.state === 'pending') { show('Your application is being reviewed', 'We will email you your payment link very soon. Please check your inbox.'); return true; }
  if (info.state === 'expired') { show('This link has expired', 'The time to pay with this link is over. Please email Team@moontechlife.com and tell us the email you applied with.'); return true; }
  if (info.state !== 'ready') { show('We could not open this link', 'Please check that you opened the full link from your email, or email Team@moontechlife.com.'); return true; }

  const until = new Date(info.expiresAt).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true });
  show(`${info.first || info.name.split(/\s+/)[0]}, secure your seat`, `You have been selected for ${info.track}. Your training is on scholarship. You only pay ₦${SCHOLARSHIP.certificateFee.toLocaleString('en-NG')} for your certificate, and this payment confirms your seat.`, info.openSeat ? 'Please pay as early as you can to secure your seat.' : `Your seat is reserved until ${until} (Lagos time)`);
  const btn = $('pay-btn'); btn.classList.remove('hidden');
  const err = (m) => { const e = $('pay-error'); e.textContent = m; e.classList.toggle('hidden', !m); };
  btn.addEventListener('click', async () => {
    err(''); if (!SCHOLARSHIP.flutterwavePublicKey) { err('Payments are not switched on yet. Please email Team@moontechlife.com.'); return; }
    btn.disabled = true;
    try {
      await loadFlutterwave();
      window.FlutterwaveCheckout({
        public_key: SCHOLARSHIP.flutterwavePublicKey,
        tx_ref: `${info.ref}-A${Date.now().toString(36)}`, amount: SCHOLARSHIP.testChargeAmount || SCHOLARSHIP.certificateFee, currency: SCHOLARSHIP.currency,
        payment_options: 'card,banktransfer,ussd',
        customer: { email: info.email, phone_number: info.phone, name: info.name },
        meta: { track: info.trackId, track_title: info.track, cohort: 'cohort-2', type: 'application' },
        customizations: { title: 'MoonTechLife', description: '100 Days Tech Challenge certificate (Cohort 2)', logo: `${location.origin}/assets/images/logo-header.png` },
        callback: (r) => {
          btn.disabled = false;
          if (r && (r.status === 'successful' || r.status === 'completed')) { confirmPayment(r); show('Payment received', `Thank you. Your seat in ${info.track} is being confirmed. We will email ${info.email} shortly.`); btn.classList.add('hidden'); }
          else err('Payment was not completed. You can try again.');
        },
        onclose: () => { btn.disabled = false; },
      });
    } catch (ex) { err(ex.message); btn.disabled = false; }
  });
  return true;
}

export function initScholarshipPage() {
  fillStatic();
  renderDemand();
  initCountdown();
  renderPaths();
  initPathFinder({
    root: $('path-finder-root'), tracks, icon, esc,
    onChoose: (id) => {
      selectTrack(id);
      const seatRadio = document.querySelector(`input[name="seat-track"][value="${CSS.escape(id)}"]`);
      if (seatRadio) { seatRadio.checked = true; seat.trackId = id; }
      $('apply')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    onSeeLearn: (id) => {
      document.querySelector(`.path-tab[data-path="${CSS.escape(id)}"]`)?.click();
      $('paths')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
  });
  renderRewardList();
  renderValue();
  renderAwardVideo();
  renderTestimonials();
  renderVideos();
  renderFaq();
  initReasonCount();
  initStickyCta();
  $('checkout-form').addEventListener('submit', onSubmit);
  $('co-email').addEventListener('change', (ev) => checkExisting(ev.target.value));
  $('co-email').addEventListener('input', () => { if ($('co-email').value.trim().toLowerCase() !== existing.email) showExisting('new', ''); });
  initWebinar();
  initPayLink();
  captureReferral();
}
