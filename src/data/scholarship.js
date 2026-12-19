/**
 * Everything editable on the Cohort 2 scholarship page lives here.
 * Anything set to null / [] is either hidden or shown as a neutral placeholder. Never invent numbers.
 */
export const SCHOLARSHIP = {
  cohortLabel: '100 Days Tech Challenge · Cohort 2',
  currency: 'NGN',
  certificateFee: 17500,          // certificate payment (established arrangement)
  testChargeAmount: 300,          // TEST ONLY: amount Flutterwave actually charges. Set to null to charge the real fee.
  valueNaira: 380000,             // normal programme value shown on the page

  // ---- URGENCY (hero) ----
  deadlineISO: null,              // e.g. '2027-01-20T23:59:00+01:00'. Real countdown appears once set.
  deadlineLabel: null,            // optional readable text, e.g. 'Tuesday 20 January'. Shown beside the countdown.
  registrationsCount: null,       // e.g. 412 -> "412 applications received". null hides the number.

  // ---- SCHOLARSHIP INFO (hidden until you fill it in) ----
  slotsPerTrack: 100,             // scholarship slots available for EACH learning track (confirmed)
  eligibility: [],                // e.g. ['Open to residents of Nigeria', ...]. [] hides the block.
  selectionNote: null,            // e.g. 'Applicants are notified by email by 25 January.'
  prizeRulesNote: null,           // e.g. 'Full giveaway rules are shared inside the programme.'
  paymentTimingNote: 'You will be told exactly when and how to pay, so there are no surprises.',

  // ---- FLOW ----
  // false: the form submits an application only (default).
  // true : after submitting, the Flutterwave certificate payment opens straight away.
  collectPaymentOnApply: false,
  minReasonLength: 120,
  flutterwavePublicKey: import.meta.env.VITE_FLW_PUBLIC_KEY || '',
  txRefPrefix: 'MTL-C2',
  whatsappUrl: 'https://whatsapp.com/channel/0029Vb93Gpw4CrfjdOLnCO1z',

  // ---- WEBINAR SEAT OFFER ----
  // Webinar attendees can secure a seat WITHOUT applying, for a limited window. While it is open the application form is greyed out.
  webinarOffer: {
    enabled: true,
    endISO: '2026-12-22T20:00:00+01:00', // webinar is Sunday 20 Dec at 8pm (Lagos); offer stays open 48 hours after it -> Tuesday 22 Dec, 8pm.
  },
};

/** Show friendly placeholders (e.g. "closing date to be announced") until real values are set. Set false at launch. */
export const SHOW_PLACEHOLDERS = true;

/** Paths. Content is based on the course pages already on the site. Data Analysis was written fresh: please review. */
export const tracks = [
  {
    id: 'product-design', title: 'Product Design', icon: 'design', tint: '#E0E9FE',
    intro: 'Every app and website you use was designed by someone. Product design is working out what people need, then shaping it into screens that are easy and pleasant to use.',
    learn: ['How to research users and understand their problems', 'Wireframes, user flows and clear visual hierarchy', 'Typography, colour and building a design system', 'Interactive prototypes and usability testing'],
    tools: ['Figma: auto-layout, components and variants', 'Clickable, high-fidelity prototypes'],
    create: ['A clickable app or website prototype', 'A reusable design system kit', 'A portfolio case study you can show'],
    useful: 'Companies of every size need people who can make their products simple to use, whether in a team or as a freelancer.',
    ai: 'Explore AI tools that speed up research, spark ideas and polish your work, while you keep the design decisions.',
  },
  {
    id: 'web-development', title: 'Web Development', icon: 'code', tint: '#DDF9FF',
    intro: 'Web development is how websites and web apps are built. You start from the basics and finish with something live on the internet.',
    learn: ['Structuring and styling responsive pages with HTML and CSS', 'JavaScript: making pages interactive and working with APIs', 'Building modular apps with modern tooling', 'Version control and working in a team'],
    tools: ['HTML, CSS and JavaScript', 'Git and GitHub', 'Deployment to a live domain'],
    create: ['A responsive website built from a design', 'An interactive web application', 'A capstone project launched live'],
    useful: 'Businesses, creators and startups all need websites and web apps. These skills open doors to freelancing, building your own product or junior developer roles.',
    ai: 'Use AI pair-programming tools to generate, debug and refactor code faster, while you learn what the code actually does.',
  },
  {
    id: 'data-analysis', title: 'Data Analysis', icon: 'chart', tint: '#E3F8EB',
    intro: 'Data analysis turns raw numbers into answers. You learn to collect and clean data, find patterns and explain what they mean to people who have to make decisions.',
    learn: ['Gathering and cleaning messy data', 'Finding patterns and asking the right questions', 'Presenting findings with clear charts', 'Telling a story people can act on'],
    tools: ['Spreadsheets for analysis', 'Charting and dashboard tools', 'Practical, hands-on datasets'],
    create: ['A cleaned dataset with analysis', 'A dashboard that tracks key numbers', 'A short report of your findings'],
    useful: 'Sales, marketing, finance and operations teams all rely on people who can read data and explain it. It is useful in almost any workplace.',
    ai: 'Learn how AI can support your analysis and workflow, so you get from raw data to useful answers more smoothly.',
  },
  {
    id: 'cybersecurity', title: 'Cybersecurity', icon: 'shield', tint: '#F0E7FF',
    intro: 'Cybersecurity is about keeping people, businesses and systems safe online. You learn how attacks happen so you can recognise and stop them.',
    learn: ['How networks and computer systems work', 'Common threats such as phishing and malware', 'Finding weaknesses with vulnerability assessments', 'Hardening systems, encryption and incident response basics'],
    tools: ['Hands-on virtual security labs', 'Linux command-line essentials', 'Vulnerability scanning and monitoring concepts'],
    create: ['A vulnerability assessment report', 'Lab write-ups that show your practical skills'],
    useful: 'Every organisation that stores data needs to protect it. The skills also make you safer in your own digital life.',
    ai: 'See how AI tools are used in security work and how to put them to use responsibly.',
  },
  {
    id: 'digital-marketing', title: 'Digital Marketing', icon: 'megaphone', tint: '#FCE4EC',
    intro: 'Digital marketing is how brands get found and chosen online. You learn to understand an audience, create content and measure what works.',
    learn: ['Brand positioning, audience personas and marketing funnels', 'SEO and keyword research', 'Social media content across major platforms', 'Paid ads, email marketing and reading your results'],
    tools: ['Meta Ads and Google Ads', 'Google Analytics 4', 'Content calendars and email tools'],
    create: ['A content plan for a brand', 'A paid advertising campaign', 'A performance report you can show a client'],
    useful: 'Businesses of every size need customers online. Marketing skills work for a job, for freelancing or for growing your own business.',
    ai: 'Use AI tools to plan campaigns, draft and refine content and speed up reporting, while you steer the strategy.',
  },
  {
    id: 'ai-automation', title: 'AI Automation', icon: 'spark', tint: '#FFEEDB',
    intro: 'AI automation is teaching software to do repetitive work for you. You learn to connect tools and AI models into workflows that run on their own.',
    learn: ['Automation principles, APIs and webhooks', 'Building multi-step automated workflows', 'Connecting AI models to your data and apps', 'Custom AI agents and support bots'],
    tools: ['Make.com, n8n and Zapier', 'AI models connected to external tools and databases'],
    create: ['Automated workflows for real tasks', 'A customer-support triage bot', 'An end-to-end solution for a portfolio client'],
    useful: 'Teams lose hours to repetitive tasks like lead handling, replies and reports. People who can automate them are valuable to businesses and as freelancers.',
    ai: 'AI is the skill itself here: you learn to build with it, not just use it.',
  },
  {
    id: 'video-editing', title: 'Video Editing', icon: 'play', tint: '#FEF3D6',
    intro: 'Video editing is how raw footage becomes a story people want to watch. You learn pacing, sound and style for the platforms people actually use.',
    learn: ['Cutting, pacing and storytelling rhythm', 'Audio cleanup, sound design and music', 'Colour correction and grading', 'Captions, motion graphics and exporting for social platforms'],
    tools: ['Premiere Pro, CapCut Pro and DaVinci Resolve', 'Captions and motion effects'],
    create: ['Short-form edits for Reels, TikTok and YouTube', 'A showreel of your best work', 'Client-style projects'],
    useful: 'Brands, creators and marketing teams constantly need video. It is a skill you can use in a job, as a freelancer or for your own channel.',
    ai: 'Explore AI tools that make editing faster and more efficient, so more of your time goes into creative choices.',
  },
];

export const whatYouGet = [
  '100 days of training in one tech skill, from the beginning',
  'A tutor who teaches you every week and helps you when you get stuck',
  'AI tools, so you can work smarter and faster',
  'Real projects and work you can show clients and employers',
  'How to find clients and jobs, and what to say when you reach out',
  'A community, social nights and game nights, so you do not learn alone',
  'Your certificate when you complete the challenge',
  'Internship opportunities for students who do well',
  'Laptops to be won, freebies, and ₦100,000 for the best student',
];

/** What applicants should cover in their reason (shown on the page and as the form helper). */
export const applicationPrompts = [
  { title: 'Your circumstances', text: 'What is your situation right now, and what makes the full cost hard to meet?' },
  { title: 'Your aspirations', text: 'What do you want to build, become or achieve with this skill?' },
  { title: 'The difference it makes', text: 'How would this support change your learning journey?' },
];

/** Award night video. { mp4, poster } or { youtubeId }. Both null shows a placeholder. */
export const awardNightVideo = { mp4: '/assets/videos/capstone-awards-night.mp4', youtubeId: null, poster: '/assets/images/poster-capstone-awards-night.jpg', caption: 'Capstone Awards Night' };

/** Community tiles: only what exists today (virtual community). Add src for a photo. Add or remove freely. */


/**
 * Video testimonials (shown directly under the hero). Add one object per video:
 * { name: 'Learner name', role: 'Track', mp4: '/assets/videos/x.mp4', poster: '/assets/images/x.jpg' }  or  { youtubeId: 'abc123' }.
 * Entries with no mp4/youtubeId render as sized placeholders. Delete the extras once real videos are in.
 */
export const videoTestimonials = [
  // slot 'row' = first row of three. 'afterRow' = opens the mosaic (before the screenshots). 'last' = the very last video.
  { name: 'Bishop', role: 'Cybersecurity', slot: 'row', mp4: '/assets/videos/bishop-cybersecurity.mp4', youtubeId: null, poster: '/assets/images/cover-bishop-cybersecurity.jpg' },
  { name: 'Maria', role: 'UI/UX Design', slot: 'row', mp4: '/assets/videos/maria-uiux.mp4', youtubeId: null, poster: '/assets/images/cover-maria-uiux.jpg' },
  { name: 'Sarah', role: 'Video Editing', slot: 'row', mp4: '/assets/videos/sarah-video-editing.mp4', youtubeId: null, poster: '/assets/images/cover-sarah-video-editing.jpg' },
  { name: null, role: 'AI Automation, Cohort 1 student', slot: 'afterRow', mp4: '/assets/videos/ai-automation-cohort1.mp4', youtubeId: null, poster: '/assets/images/cover-ai-automation-cohort1.jpg' },
  { name: null, role: 'Cybersecurity, Cohort 1 student', slot: 'last', mp4: '/assets/videos/cybersecurity-cohort1.mp4', youtubeId: null, poster: '/assets/images/cover-cybersecurity-cohort1.jpg' },
];

/** Screenshot testimonials (messages and posts from learners). Shown last in the testimonials area. */
export const screenshotTestimonials = [
  { src: '/assets/images/shot-community-websites-no-code.jpg', w: 1000, h: 708, alt: 'A learner writes in the community chat that they never knew they could build websites without coding, just by using good prompts, and that the challenge changed their mindset.' },
  { src: '/assets/images/shot-linkedin-uiux-certificate.jpg', w: 968, h: 1280, alt: 'A LinkedIn post from a learner announcing they completed the 100 Days Tech Challenge by MoonTech Life Community and earned their UI/UX design certificate.' },
  { src: '/assets/images/shot-bishop-cybersecurity.jpg', w: 1000, h: 684, alt: 'A message from Bishop saying the community did not just teach him cybersecurity, it taught him how to take himself seriously.' },
  { src: '/assets/images/shot-chat-community-manager-tutor.jpg', w: 1000, h: 732, alt: 'A chat where a learner says that after mentioning their digital marketing background on a call for a community manager role, the company offered them a tutor position.' },
  { src: '/assets/images/shot-community-css-class.jpg', w: 1000, h: 474, alt: 'A learner writes that yesterday\'s class was amazing and they learned new CSS elements that work well when added to coding.' },
];

/**
 * FAQs. Each answer is an array of paragraphs. { tbc: '...' } marks a fact MTL still has to confirm:
 * it shows as an amber "to confirm" note while SHOW_PLACEHOLDERS is true, and is hidden when it is false.
 */
export const faqs = [
  { q: 'Can I join if I know nothing about tech?', a: ['Yes. You can start with no knowledge of tech. That is who this is for. You pick one skill and learn it from the beginning.'] },
  { q: 'Are classes live or recorded?', a: ['Both. Classes are held live, and they are also recorded. All classes are virtual, so you learn from wherever you are.'] },
  { q: 'How much time do I need every week?', a: ['Plan to set aside about 6 to 8 hours every week. That covers the classes, your practice, and your assignments and tasks.'] },
  { q: 'Can I learn with only my phone?', a: ['You can learn Video Editing with your phone alone.', 'For the other paths, you can follow the classes on your phone, but you will mostly need a laptop to practise. Product Design and Cybersecurity are examples.'] },
  { q: 'Who will teach me?', a: ['A tutor teaches you every week and helps you when you get stuck. You also learn alongside other students in the MoonTechLife community.'] },
  { q: 'What must I do to get my certificate?', a: ['Our Edu portal tracks your progress. Complete about 75% of the classes, tutorials, assignments and tasks and you get your certificate.', 'We need to be sure you are proficient in what you learned before we certify you.'] },
  { q: 'Is ₦17,500 the only payment?', a: ['Yes. The ₦380,000 programme is covered by the scholarship, so you only pay ₦17,500 for your certificate. MTL will not ask you for any registration fee later.'] },
  { q: 'How will I know if I am selected?', a: ['We contact selected applicants by email, using the email address on their application. So make sure you check it carefully.'] },
  { q: 'How do I win a laptop or the ₦100,000?', a: ['The ₦100,000 prize and laptops go to the best graduating student.', 'Other laptop giveaways are announced in the webinar and in the MoonTechLife community on WhatsApp, so stay close to both.'] },
  { q: 'Will you get me a job or clients?', a: ['We do not promise jobs or clients. What we do is teach you how to show your work, where to find clients and jobs, and what to say when you reach out. Students who do well get internship opportunities.'] },
];
