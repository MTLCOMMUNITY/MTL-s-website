// Path finder: 8 short "how do you think and work" questions that point to one of the seven paths.
// It is a guide, not a test or a promise. Scores only decide which path to suggest; nothing is invented about the person.
// Score keys are track ids from src/data/scholarship.js.

const PD = 'product-design', WD = 'web-development', DA = 'data-analysis', CS = 'cybersecurity',
  DM = 'digital-marketing', AI = 'ai-automation', VE = 'video-editing';

export const QUESTIONS = [
  { q: 'You have a free Saturday and nobody needs anything from you. What pulls you in?', options: [
    { t: 'Tidying an app screen or a poster until it looks and feels right', trait: 'you notice how things look and feel', s: { [PD]: 2, [VE]: 2, [DM]: 1 } },
    { t: 'Finding out how something works behind the scenes', trait: 'you like knowing how things really work', s: { [WD]: 2, [CS]: 2, [AI]: 1 } },
    { t: 'Chasing a question until the numbers give a clear answer', trait: 'you like finding answers in evidence', s: { [DA]: 3, [CS]: 1 } },
    { t: 'Making a video or post that people will want to share', trait: 'you enjoy making things people react to', s: { [VE]: 3, [DM]: 2 } },
  ] },
  { q: 'A friend\'s small business is struggling. What would you offer to help with first?', options: [
    { t: 'Make their website and product easy and pleasant to use', trait: 'you care about making things easy for people', s: { [PD]: 2, [WD]: 2 } },
    { t: 'Work out who their customers are and get the word out', trait: 'you think about people and what makes them act', s: { [DM]: 3, [DA]: 1 } },
    { t: 'Set up tools so the boring daily jobs run by themselves', trait: 'you hate wasting time on repeat tasks', s: { [AI]: 3, [WD]: 1 } },
    { t: 'Look at their records to see where money or customers are slipping away', trait: 'you look for the story inside the numbers', s: { [DA]: 3, [DM]: 1 } },
  ] },
  { q: 'Which of these annoys you the most?', options: [
    { t: 'Apps and websites that are confusing to use', trait: 'you get annoyed by confusing design', s: { [PD]: 3, [WD]: 1 } },
    { t: 'Doing the same boring task again and again', trait: 'you hate wasting time on repeat tasks', s: { [AI]: 3, [WD]: 1 } },
    { t: 'Hearing that someone\'s account or data was stolen', trait: 'you care about keeping people safe', s: { [CS]: 3 } },
    { t: 'Bad editing: shaky cuts, flat sound, no rhythm', trait: 'you have an eye and an ear for detail', s: { [VE]: 3 } },
  ] },
  { q: 'When you are stuck on something, what do you usually do?', options: [
    { t: 'Sketch it out and try versions until it clicks', trait: 'you work things out by making and trying', s: { [PD]: 2, [VE]: 2 } },
    { t: 'Keep testing small changes until it finally works', trait: 'you are patient with trial and error', s: { [WD]: 2, [AI]: 1, [CS]: 1 } },
    { t: 'Look for clues and patterns, then test my theory', trait: 'you investigate before you decide', s: { [CS]: 3, [DA]: 2 } },
    { t: 'Talk it through with people and try the idea on them', trait: 'you think best with other people', s: { [DM]: 2, [VE]: 1 } },
  ] },
  { q: 'Which of these would you be proudest to show someone?', options: [
    { t: 'A clean app screen people can tap through', trait: 'you take pride in the look and feel of what you make', s: { [PD]: 3 } },
    { t: 'A website that is live on the internet, built by me', trait: 'you like building things that really work', s: { [WD]: 3 } },
    { t: 'A system that quietly does a job for me or a client', trait: 'you love clever shortcuts that save time', s: { [AI]: 3, [WD]: 1 } },
    { t: 'Proof that I found a weak spot before a real attacker could', trait: 'you like testing things to protect them', s: { [CS]: 3 } },
  ] },
  { q: 'When you scroll or watch videos, what do you catch yourself noticing?', options: [
    { t: 'The timing, the music and where the cuts happen', trait: 'you notice rhythm, sound and storytelling', s: { [VE]: 3 } },
    { t: 'How the brand makes you want the thing', trait: 'you notice what makes people want things', s: { [DM]: 3 } },
    { t: 'How the app or page is laid out', trait: 'you notice how things are laid out', s: { [PD]: 2, [VE]: 1 } },
    { t: 'Whether the claims and numbers are really true', trait: 'you question claims and check the facts', s: { [DA]: 2, [CS]: 2 } },
  ] },
  { q: 'Which sounds most like you?', options: [
    { t: 'Curious and detail-minded. I notice what others miss.', trait: 'you are detail-minded and curious', s: { [DA]: 3, [CS]: 2 } },
    { t: 'Creative, and a little bit of a perfectionist.', trait: 'you are creative and care about quality', s: { [PD]: 2, [VE]: 3 } },
    { t: 'A builder. I want to make it work and put it out there.', trait: 'you are a builder who likes to ship', s: { [WD]: 3, [AI]: 1 } },
    { t: 'A people person. I read the room and I can persuade.', trait: 'you are good with people and persuasion', s: { [DM]: 3 } },
    { t: 'A tinkerer. I love trying new tools and shortcuts.', trait: 'you love trying new tools', s: { [AI]: 3 } },
  ] },
  { q: 'Which is closest to where you are right now?', options: [
    { t: 'Brand new to tech, and I want to start with something I can see and feel', trait: 'you want to start with something visual', s: { [PD]: 1, [DM]: 1, [VE]: 1 } },
    { t: 'I have dabbled with a few tools and want to go deeper', trait: 'you have already started exploring', s: { [AI]: 1, [DA]: 1, [DM]: 1 } },
    { t: 'I am comfortable with computers and I like logic', trait: 'you are comfortable with logic', s: { [WD]: 1, [CS]: 1, [DA]: 1, [AI]: 1 } },
  ] },
];

const ORDER = [PD, WD, DA, CS, DM, AI, VE];

// answers: array of option indexes (one per question). Returns ranked tracks and the traits behind the top pick.
export function score(answers) {
  const total = Object.fromEntries(ORDER.map((id) => [id, 0]));
  const strong = Object.fromEntries(ORDER.map((id) => [id, 0]));
  answers.forEach((ai, qi) => {
    const o = QUESTIONS[qi].options[ai];
    if (!o) return;
    for (const [id, v] of Object.entries(o.s)) { total[id] += v; if (v >= 3) strong[id] += 1; }
  });
  const ranked = [...ORDER].sort((a, b) => total[b] - total[a] || strong[b] - strong[a] || ORDER.indexOf(a) - ORDER.indexOf(b));
  const top = ranked[0];
  const traits = [];
  answers.forEach((ai, qi) => {
    const o = QUESTIONS[qi].options[ai];
    if (o && (o.s[top] || 0) >= 2 && !traits.includes(o.trait)) traits.push(o.trait);
  });
  if (traits.length < 2) answers.forEach((ai, qi) => { const o = QUESTIONS[qi].options[ai]; if (o && (o.s[top] || 0) >= 1 && !traits.includes(o.trait)) traits.push(o.trait); });
  return { ranked, total, top, second: ranked[1], close: total[ranked[0]] - total[ranked[1]] <= 2, traits: traits.slice(0, 3) };
}

// ---------- UI ----------
export function initPathFinder({ root, tracks, icon, esc, onChoose, onSeeLearn }) {
  if (!root) return;
  const byId = (id) => tracks.find((t) => t.id === id);
  let step = -1, answers = [];
  const btn = 'inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9B7641]';
  const dark = `${btn} bg-[#111624] hover:bg-[#232938] text-white`;
  const light = `${btn} bg-white hover:bg-[#FAFAFA] text-[#111624] border border-[#E0DED7]`;
  const arrow = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>';

  function frame(inner) {
    root.innerHTML = `<div class="rounded-[2rem] bg-[#EDE4FF] p-6 sm:p-10 lg:p-12 relative overflow-hidden"><div class="max-w-3xl mx-auto" id="pf-body" aria-live="polite">${inner}</div></div>`;
  }

  function intro() {
    step = -1; answers = [];
    frame(`
      <div class="text-center space-y-4">
        <span class="inline-flex px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white text-[#6B46C1]">Path finder</span>
        <h2 class="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-tight">Not sure which path is yours?</h2>
        <p class="text-base text-gray-700 leading-relaxed max-w-xl mx-auto">Answer ${QUESTIONS.length} quick questions about how you think and work. We will point you to the path that fits you best. It takes about two minutes and there are no right or wrong answers.</p>
        <div class="pt-2"><button type="button" id="pf-start" class="${dark}">Start the path finder ${arrow}</button></div>
      </div>`);
    root.querySelector('#pf-start').addEventListener('click', () => { step = 0; question(); });
  }

  function question() {
    const q = QUESTIONS[step];
    const pct = Math.round((step / QUESTIONS.length) * 100);
    frame(`
      <div class="space-y-6">
        <div>
          <div class="flex items-center justify-between text-xs font-semibold text-gray-600 mb-2"><span>Question ${step + 1} of ${QUESTIONS.length}</span><span>${pct}%</span></div>
          <div class="h-2 rounded-full bg-white/70 overflow-hidden" role="progressbar" aria-valuemin="0" aria-valuemax="${QUESTIONS.length}" aria-valuenow="${step}"><div class="h-full rounded-full bg-[#111624] transition-all" style="width:${pct}%"></div></div>
        </div>
        <h3 class="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug" id="pf-q" tabindex="-1">${esc(q.q)}</h3>
        <div class="grid gap-3" role="group" aria-labelledby="pf-q">
          ${q.options.map((o, i) => `<button type="button" data-i="${i}" class="pf-opt text-left rounded-2xl bg-white border-2 border-transparent hover:border-[#9B7641] px-5 py-4 text-sm sm:text-base font-semibold leading-snug transition-all focus:outline-none focus-visible:border-[#111624] ${answers[step] === i ? 'border-[#111624]' : ''}">${esc(o.t)}</button>`).join('')}
        </div>
        <div class="flex items-center justify-between pt-1">
          <button type="button" id="pf-back" class="text-sm font-semibold text-gray-700 hover:text-[#111624] underline underline-offset-4 ${step === 0 ? 'invisible' : ''}">Back</button>
          <button type="button" id="pf-restart" class="text-sm font-semibold text-gray-600 hover:text-[#111624]">Start over</button>
        </div>
      </div>`);
    root.querySelectorAll('.pf-opt').forEach((b) => b.addEventListener('click', () => {
      answers[step] = Number(b.dataset.i);
      if (step + 1 < QUESTIONS.length) { step += 1; question(); } else result();
    }));
    root.querySelector('#pf-back').addEventListener('click', () => { if (step > 0) { step -= 1; question(); } });
    root.querySelector('#pf-restart').addEventListener('click', intro);
    const h = root.querySelector('#pf-q'); if (h && step > 0) h.focus({ preventScroll: true });
  }

  function result() {
    const r = score(answers);
    const t = byId(r.top), t2 = byId(r.second);
    frame(`
      <div class="space-y-7">
        <div class="text-center space-y-3">
          <span class="inline-flex px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white text-[#6B46C1]">Your best fit</span>
          <div class="flex items-center justify-center gap-4"><span class="flex w-14 h-14 rounded-2xl items-center justify-center" style="background:${t.tint}">${icon(t.icon, 'w-7 h-7')}</span>
            <h3 class="text-3xl sm:text-4xl font-extrabold tracking-tight" id="pf-result" tabindex="-1">${esc(t.title)}</h3></div>
          <p class="text-base text-gray-700 leading-relaxed max-w-xl mx-auto">${esc(t.intro)}</p>
        </div>
        <div class="grid sm:grid-cols-2 gap-4">
          <div class="rounded-2xl bg-white p-5"><p class="text-xs font-bold uppercase tracking-wider text-[#9B7641] mb-3">Why it fits you</p>
            <ul class="space-y-2">${r.traits.map((x) => `<li class="flex gap-2.5 text-sm text-gray-700 leading-relaxed"><span class="mt-2 w-1.5 h-1.5 rounded-full bg-[#9B7641] shrink-0"></span><span>${esc(x.charAt(0).toUpperCase() + x.slice(1))}.</span></li>`).join('')}</ul></div>
          <div class="rounded-2xl bg-white p-5"><p class="text-xs font-bold uppercase tracking-wider text-[#9B7641] mb-3">What you could create</p>
            <ul class="space-y-2">${t.create.slice(0, 3).map((x) => `<li class="flex gap-2.5 text-sm text-gray-700 leading-relaxed"><span class="mt-2 w-1.5 h-1.5 rounded-full bg-[#9B7641] shrink-0"></span><span>${esc(x)}</span></li>`).join('')}</ul></div>
        </div>
        ${r.close ? `<p class="text-sm text-gray-700 text-center leading-relaxed">It was close. <strong>${esc(t2.title)}</strong> also fits you well. <button type="button" id="pf-second" class="font-semibold underline underline-offset-4 hover:text-[#111624]">Look at ${esc(t2.title)} instead</button></p>` : ''}
        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <button type="button" id="pf-choose" class="${dark}">Choose ${esc(t.title)} and apply ${arrow}</button>
          <button type="button" id="pf-learn" class="${light}">See what you will learn</button>
        </div>
        <div class="text-center space-y-1">
          <button type="button" id="pf-retake" class="text-sm font-semibold text-gray-700 hover:text-[#111624] underline underline-offset-4">Retake the path finder</button>
          <p class="text-xs text-gray-600">This is a guide to help you decide, not a test or a promise. You can choose any of the seven paths.</p>
        </div>
      </div>`);
    root.querySelector('#pf-choose').addEventListener('click', () => onChoose(t.id));
    root.querySelector('#pf-learn').addEventListener('click', () => onSeeLearn(t.id));
    root.querySelector('#pf-retake').addEventListener('click', intro);
    const s = root.querySelector('#pf-second');
    if (s) s.addEventListener('click', () => onSeeLearn(t2.id));
    const h = root.querySelector('#pf-result'); if (h) h.focus({ preventScroll: true });
  }

  intro();
}
