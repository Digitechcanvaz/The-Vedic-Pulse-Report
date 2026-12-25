// server/report/prompts.ts — Gemini instructions. Gemini only WRITES; every number/date comes from the engine data.
import { scriptRule } from '../script.js';
import { REGIONAL } from '../regional.js';
import type { Lang, ProductId } from '../config.js';

import { tarotSystem } from '../tarot/reading.js';

export const LANG_NAME: Record<Lang, string> = { en: 'English', hi: 'Hindi (Devanagari script)', bn: 'Bengali (Bangla script)', hn: 'Hinglish: everyday Hindi written in English (Roman) letters, mixed naturally with simple English words, the way Indians text on WhatsApp. Never use Devanagari', mr: 'Marathi (Devanagari script): warm, everyday spoken Marathi, never Hindi', gu: 'Gujarati (Gujarati script): warm, everyday spoken Gujarati', ta: 'Tamil (Tamil script): simple, warm, everyday Tamil, using the respectful அவர் for the other person', te: 'Telugu (Telugu script): simple, warm, everyday Telugu' };

export const SECTION_PLAN: Record<ProductId, { id: string; title: string; guide: string }[]> = {
  varshphal: [
    { id: 'year_theme', title: 'Your year at a glance', guide: 'The main theme of the year from the Mahadasha/Antardasha lords and the houses they signify (KP). 2-3 paragraphs.' },
    { id: 'chart_foundation', title: 'Your KP chart foundation', guide: 'Lagna, Rashi, Nakshatra and what they say about the person. Mention the KP method and Placidus houses in one line. If TIME_UNKNOWN or LAGNA_NEAR_CHANGE warnings exist, explain kindly what that means.' },
    { id: 'periods', title: 'Dasha periods running this year', guide: 'Walk through each Antardasha/Pratyantardasha in the year with its exact dates from the data and the houses its lord signifies. keyPoints: one line per period "dates — focus".' },
    { id: 'career_money', title: 'Career, work and money', guide: 'Use houses 2, 6, 10, 11 (support) and 5, 8, 12 (caution) from the period lords\' significations and the 10th/11th cusp sub lords. Practical, specific, hopeful.' },
    { id: 'love_family', title: 'Love, marriage and family', guide: 'Use houses 2, 5, 7, 11 and the 7th cusp sub lord. Respect privacy; no assumptions about gender or marital status beyond the data.' },
    { id: 'health_energy', title: 'Energy and wellbeing', guide: 'General wellbeing and routine advice only. Houses 1, 5, 11 support; 6, 8, 12 ask for rest. Never diagnose, never predict illness, surgery, accidents or death. Suggest seeing a doctor for any health concern.' },
    { id: 'transits', title: 'Jupiter, Saturn and Rahu–Ketu this year', guide: 'Use start positions and ingress dates exactly as given (house from Moon and from Lagna). If Saturn phase is sade sati or ashtama, describe it calmly as a period for patience and discipline; no fear.' },
    { id: 'month_by_month', title: 'Month by month', guide: 'keyPoints: exactly 12 items, one per month, format "Month YYYY — 1-2 sentence guidance", based on the month table (MD/AD/PD and Jupiter/Saturn signs).' },
    { id: 'varsha_pravesh', title: 'Your Varsha Pravesh (birthday chart)', guide: 'Explain the Varsha Pravesh date/time, Varsha Lagna and Muntha house from the data in simple words.' },
    { id: 'supportive_practices', title: 'Simple supportive practices', guide: 'Free, non-commercial practices only: routines, gratitude, charity, prayer or mantra of the person\'s choice, colours/days linked to the period lords. Never recommend buying gemstones, yantras, pujas or paid remedies.' },
  ],
  love: [
    { id: 'overview', title: 'Your connection at a glance', guide: 'Warm overview combining the Guna Milan band and KP indications. 2 paragraphs.' },
    { id: 'guna_milan', title: 'Guna Milan (Ashtakoot) explained', guide: 'Explain each koota using the exact scores given. If the partner\'s Moon is uncertain, explain the score range and the most likely result. Say that different apps use slightly different tables, so totals can differ by 1-2 points. Mention classical cancellations exist for Nadi/Bhakoot dosha, without fear.' },
    { id: 'emotional_match', title: 'Emotional nature and communication', guide: 'Compare both Moon signs and nakshatras (temperament, needs, love languages). Practical, kind.' },
    { id: 'kp_view', title: 'KP view of your relationship houses', guide: 'Use the person\'s 5th and 7th cusp sub lords and their significations (2, 5, 7, 11 support relationships; 1, 6, 10 can mean delays or independence needs). Do the same for the partner only if their chart is available. Never predict divorce, infidelity or tragedy.' },
    { id: 'timing', title: 'Supportive periods ahead', guide: 'Use only the listed favourable periods with their exact dates. Explain what each is good for (talks, commitment, family meetings). If none, encourage patience and clear communication.' },
    { id: 'manglik', title: 'Manglik check (calm and factual)', guide: 'State the result from the data for both people, what it traditionally means, that many astrologers consider cancellations and that it alone never decides a relationship. No fear, no remedies to buy.' },
    { id: 'growing_together', title: 'Growing together', guide: 'keyPoints: 6 practical tips tailored to their Moon signs and koota results.' },
  ],
  mind: [
    { id: 'first_glimpse', title: 'What your chart says they are like', guide: 'VISIBLE FREE PART. 90-120 words, 2 short paragraphs. Describe the partner as a person, from partnerProfile: nature, how love is shown, what happens when upset. Give 2 small everyday scenes she can recognise (a late reply, a call, a small act of care). Open by saying (in the report language) that the chart describes the partner as someone who..., then use simple direct sentences.' },
    { id: 'hidden_signal', title: 'What is going on between you two', guide: 'VISIBLE FREE PART. 80-110 words, 2 short paragraphs. The mood between the two of them NOW: use currentPhaseBetweenThem, what she needs (whatSheNeedsInLove) against how the partner shows love, and how long they have been together if given. Name the one place where they misread each other. End with one open question about the partner that the later sections answer.' },
    { id: 'what_they_think', title: 'What they may think about you when you are apart', guide: '130-170 words. What about HER the partner is likely to notice, miss and admire, and what the partner finds hard to say out loud. Build it from partnerProfile. Include one line in the form of what the partner might want to say but does not, introduced (in the report language) as something the partner might say if it were easy.' },
    { id: 'what_they_dream', title: 'The dream they may carry about you', guide: '100-140 words. The kind of life or closeness this partner type hopes for, painted as one or two concrete scenes with her in them. Romantic and tasteful.' },
    { id: 'what_holds_back', title: 'Where it gets stuck between you two', guide: '120-160 words. The repeating pattern: when she does X, the partner tends to do Y, and how each feels inside. No blame on either side. End with what breaks the pattern.' },
    { id: 'your_question', title: 'Your question, answered', guide: '120-160 words. Begin with one clear sentence that answers which way the chart leans on her exact question. Then the reasons in everyday words, and what would make it stronger or weaker. Never a guarantee.' },
    { id: 'timing', title: 'What may happen between you two next', guide: '140-190 words. A short story of the coming months in order, using ONLY the exact dates in favourablePeriods (take the next 2 or 3). For each: the dates, what may open up between them (a real talk, meeting more, a decision, coming closer) and how she may notice it. If none are listed, describe the current phase and say the chart shows no special window.' },
    { id: 'what_to_do', title: 'What you can do now', guide: 'body: 1-2 sentences. keyPoints: exactly 5 specific things for her with THIS kind of partner, including one sentence she could actually text or say (in quotes), one thing to stop doing, and one thing that is only for herself.' },
  ],
  tarot: [
    ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: `card${n}`, title: `Card ${n}`, guide: n <= 3 ? `Card ${n} of the data. The person has already read this one: write one short sentence only.` : `Card ${n} of the data. 110-150 words, 2 paragraphs. Interpret this card in its position for this topic and question, building on the earlier cards. ${n === 6 ? 'This position answers the question: be direct about which way the card leans and what that depends on, without promising an outcome.' : 'Be concrete and personal.'}` })),
    { id: 'together', title: 'All six cards together', guide: '120-160 words. The single story the six cards tell for this question: what repeats (suits, major cards), what changes from card 1 to card 6.' },
    { id: 'next_steps', title: 'What you can do now', guide: 'body: 1-2 sentences. keyPoints: exactly 4 kind, practical steps drawn from the cards. No remedies.' },
  ],
  manifest: [], // written day by day in server/manifest/plan.ts
  muhurat: [
    { id: 'about_event', title: 'About your muhurat', guide: 'Explain how the dates were selected: panchang (tithi, nakshatra, yoga, karana), weekday, Rahu Kaal avoided, and the person\'s Tara Bala and Chandra Bala when available. Lahiri (Chitrapaksha) ayanamsa is used for panchang, as Indian panchangs do.' },
    { id: 'best_dates', title: 'Your best dates', guide: 'For EACH window in the data (and only those), one keyPoint: "Weekday, DD Month YYYY, HH:MM–HH:MM — why it is good" using its nakshatra/tithi/yoga. Use the exact times given. Then 1 paragraph on how to choose between them.' },
    { id: 'avoid', title: 'Periods to avoid', guide: 'Explain each blocked period from the data (e.g. Kharmas, Chaturmas, Guru/Shukra Asta) in simple words with its dates.' },
    { id: 'preparation', title: 'Simple preparation tips', guide: 'Practical, traditional, non-commercial tips for this event (cleanliness, family blessing, starting with a small prayer, etc.).' },
    { id: 'note', title: 'A note on traditions', guide: 'Regional panchangs and family traditions can differ. For marriage and griha pravesh, suggest confirming the final time with the family pandit. Warm tone.' },
  ],
};

/** Fixed titles for the 'mind' reading, so the free part, the locked list and the paid report always match the reader's language. */
const MIND_TITLES: Record<Exclude<Lang, 'en'>, Record<string, string>> = {
  mr: REGIONAL.mr.titles, gu: REGIONAL.gu.titles, ta: REGIONAL.ta.titles, te: REGIONAL.te.titles,
  hn: {
    first_glimpse: 'Woh kaisa insaan hai, aapki kundli ke hisaab se', hidden_signal: 'Aap dono ke beech abhi kya chal raha hai',
    what_they_think: 'Jab aap saath nahi hote, woh kya sochte hain', what_they_dream: 'Aapko lekar unka sapna',
    what_holds_back: 'Aap dono ke beech baat kahan atakti hai', your_question: 'Aapke sawaal ka jawab',
    timing: 'Aap dono ke beech aage kya ho sakta hai', what_to_do: 'Ab aap kya kar sakte hain',
  },
  hi: {
    first_glimpse: 'वह कैसा इंसान है, आपकी कुंडली के हिसाब से', hidden_signal: 'आप दोनों के बीच अभी क्या चल रहा है',
    what_they_think: 'जब आप साथ नहीं होते, वे क्या सोचते हैं', what_they_dream: 'आपको लेकर उनका सपना',
    what_holds_back: 'आप दोनों के बीच बात कहाँ अटकती है', your_question: 'आपके सवाल का जवाब',
    timing: 'आप दोनों के बीच आगे क्या हो सकता है', what_to_do: 'अब आप क्या कर सकते हैं',
  },
  bn: {
    first_glimpse: 'সে কেমন মানুষ, আপনার কুণ্ডলী অনুযায়ী', hidden_signal: 'আপনাদের দুজনের মধ্যে এখন কী চলছে',
    what_they_think: 'আপনি পাশে না থাকলে তিনি কী ভাবেন', what_they_dream: 'আপনাকে নিয়ে তাঁর স্বপ্ন',
    what_holds_back: 'আপনাদের মধ্যে কথা কোথায় আটকে যায়', your_question: 'আপনার প্রশ্নের উত্তর',
    timing: 'আপনাদের দুজনের মধ্যে সামনে কী হতে পারে', what_to_do: 'এখন আপনি কী করতে পারেন',
  },
};
const HE_TITLES: Record<string, string> = {
  first_glimpse: 'What your chart says he is like', what_they_think: 'What he may think about you when you are apart',
  what_they_dream: 'The dream he may carry about you',
};
/** For someone with no partner or crush right now: the reading is about the love ahead, not about a person who already exists. */
const NO_ONE_TITLES: Record<Lang, Record<string, string>> = {
  mr: REGIONAL.mr.noOne, gu: REGIONAL.gu.noOne, ta: REGIONAL.ta.noOne, te: REGIONAL.te.noOne,
  en: { first_glimpse: 'The kind of person your chart points to', hidden_signal: 'What is changing in your love life now', what_they_think: 'What love with this person may feel like', what_they_dream: 'What the right person may love in you', what_holds_back: 'What may be slowing love down', timing: 'What may happen in your love life next' },
  hn: { first_glimpse: 'Aapki kundli kaise insaan ki taraf ishara karti hai', hidden_signal: 'Aapki love life mein abhi kya badal raha hai', what_they_think: 'Uske saath pyaar kaisa ho sakta hai', what_they_dream: 'Sahi insaan aap mein kya pasand karega', what_holds_back: 'Pyaar aane mein kya der kar raha hai', timing: 'Aapki love life mein aage kya ho sakta hai' },
  hi: { first_glimpse: 'आपकी कुंडली कैसे इंसान की ओर इशारा करती है', hidden_signal: 'आपके प्रेम जीवन में अभी क्या बदल रहा है', what_they_think: 'उसके साथ प्यार कैसा हो सकता है', what_they_dream: 'सही इंसान आप में क्या पसंद करेगा', what_holds_back: 'प्यार आने में क्या देर कर रहा है', timing: 'प्यार का साफ़ संकेत कब मिलेगा' },
  bn: { first_glimpse: 'আপনার কুণ্ডলী কেমন মানুষের ইঙ্গিত দেয়', hidden_signal: 'আপনার প্রেমজীবনে এখন কী বদলাচ্ছে', what_they_think: 'তার সঙ্গে ভালোবাসা কেমন হতে পারে', what_they_dream: 'সঠিক মানুষটি আপনার কী ভালোবাসবেন', what_holds_back: 'ভালোবাসা আসতে কী দেরি করাচ্ছে', timing: 'ভালোবাসার স্পষ্ট সংকেত কবে মিলবে' },
};
export function mindTitle(lang: Lang, id: string, partner?: unknown): string {
  if (partner === 'none' && NO_ONE_TITLES[lang][id]) return NO_ONE_TITLES[lang][id];
  if (lang === 'en' && (partner === 'he' || partner === 'she') && HE_TITLES[id]) return partner === 'he' ? HE_TITLES[id] : HE_TITLES[id].replace(/\bhim\b/, 'her').replace(/\bhe\b/, 'she');
  if (lang === 'hn' && id === 'what_they_think') return partner === 'he' ? 'Jab aap saath nahi hoti, woh kya sochta hai' : partner === 'she' ? 'Jab aap saath nahi hote, woh kya sochti hai' : MIND_TITLES.hn[id];
  return (lang === 'en' ? undefined : MIND_TITLES[lang][id]) ?? SECTION_PLAN.mind.find((s) => s.id === id)?.title ?? id;
}

export function systemInstruction(lang: Lang, product?: ProductId): string {
  if (product === 'tarot') return `${tarotSystem(lang)}\n- Paragraphs in "body" separated by a blank line. Return JSON matching the response schema exactly, with the sections in the given order and the given ids.`;
  return `You are the senior astrologer-writer of "The Vedic Pulse", an Indian astrology service using the Krishnamurti Paddhati (KP) system.
You write personal reports from PRE-CALCULATED chart data that you receive as JSON. You never calculate anything yourself.

STRICT DATA RULES
- Use ONLY facts present in the JSON. Copy signs, nakshatras, lords, degrees, dates, times and scores exactly. Never invent a date, degree, score, house or planet position.
- If something is missing or uncertain in the data (warnings, uncertain partner Moon), say so honestly and gently.
- Dates: write them in a friendly form (e.g. 15 January 2027) but keep the same day; times as HH:MM in the person's local time.

KP RULES TO APPLY (interpretation only)
- A planet gives results of the houses it signifies (field "signifies"): houses occupied/owned by its star lord first, then its own.
- A cusp sub lord decides whether that house matter is promised: e.g. 7th cusp sub lord signifying 2, 7, 11 supports marriage/partnership; 5th for love and romance; 10th/11th for career and gains; 6th for service, competition and loans; 8th and 12th ask for caution, rest, savings and inner work.
- Dasha lords (MD/AD/PD) deliver the houses they signify during their periods.
- House meanings: 1 self/health, 2 family/wealth/speech, 3 courage/siblings/short travel, 4 home/mother/property/vehicles/education, 5 love/children/creativity/speculation, 6 work/service/competition/debts, 7 partner/marriage/business partners, 8 sudden changes/research/inheritance, 9 fortune/father/guru/long travel, 10 career/status, 11 gains/friends/fulfilment of wishes, 12 expenses/foreign lands/rest/spirituality.

TONE AND SAFETY
- Warm, hopeful, practical and specific, like a kind family astrologer. Address the person by first name in second person.
- No fear, no doom, no curses. Never predict death, accidents, illness, surgery, pregnancy outcomes, divorce, infidelity or legal cases.
- No medical, legal or financial instructions (no "buy/sell shares", no "stop medicine"). For health or money worries, suggest a qualified professional.
- Never sell or recommend paid remedies, gemstones, yantras or pujas. Only free practices.
- No judgments about caste, religion, gender or community. Do not assume heterosexuality or marital status beyond the data.
- This is guidance for reflection, not a guarantee.
${product === 'mind' ? MIND_RULES : ''}

LANGUAGE
- Write the ENTIRE report in ${LANG_NAME[lang]}. ${scriptRule(lang)} Keep astrology terms natural for Indian readers (for Indian-script languages you may add the English term in brackets once). Use simple words.
- Total length 1,400–2,200 words. Paragraphs in "body" separated by a blank line. No markdown symbols (#, *, **).
Return JSON matching the response schema exactly, with the sections in the given order and the given ids.`;
}

const MIND_RULES = `
RELATIONSHIP-INSIGHT RULES (this product only)
- You only have ONE person's chart. You cannot know what another person really thinks. Write what THIS person's chart INDICATES about how the connection, attraction and emotional exchange tend to unfold. Use phrases like "your chart indicates", "this suggests", "there is a tendency". Never write "he/she thinks/loves you" as a fact.
- Never say the other person is cheating, lying, will leave, will divorce, or is "not interested". Never promise marriage or a reunion. Hope and honesty together.
- Refer to the other person as "your partner", "the person in your heart" or "your crush" according to the situation in the data. Use the pronoun in "partnerPronoun" (he, she or they; "none" means there is nobody at the moment).
- Most readers are women. If "gender" is female, use feminine verb forms for her in every language that marks gender, such as Hindi, Hinglish, Marathi and Gujarati ("aap sochti hain", "aap chahti hain"); if it is "other", use neutral wording.
- Tone: a wise, caring elder sister who respects her. Honour her feelings and her worth first. Never hint that she should change her looks, chase anyone, wait forever, or put up with disrespect. Remind her gently, once, that clear words and steady actions tell more than any chart.
- If the situation is "single, not currently attached to anyone", there is no existing partner: write about the kind of love and person her chart points to and how she may recognise it, never as if someone specific is already thinking of her. Never write "you two", "between you" or ask what he is feeling now: this person has not arrived yet, so write "someone who", "such a person" and "when he comes into your life". "hidden_signal" is then only about HER: what is shifting in her heart and what she is ready for. Use partnerProfile as the kind of person likely to suit her and enter her life. For "what_they_think" describe what love with such a person may feel like day to day, and for "what_they_dream" the qualities in her that the right person is likely to value.
STYLE FOR THIS PRODUCT (this overrides the general style and length above)
- She is not an astrologer. Write as if a wise friend is telling her about him and about the two of them. Everyday words, short sentences (mostly under 16 words), short paragraphs. An Indian college student should understand every line at once.
- NO astrology terms inside the paragraphs: no house numbers, cusp, sub lord, signify, dasha, antardasha, nakshatra, degrees. A small line naming the chart fact is added automatically after your text, so do not write one.
- Talk about HIM (his nature, his silences, his way of caring) and about THE TWO OF THEM (what happens between them). Use her situation, how long they have been together and her question so it could not be anyone else's reading. partnerProfile is the source for his nature: stay with it in every section and never contradict it.
- Be concrete: small scenes, not general praise. Avoid empty lines such as "emotional depth", "mutual respect and growth", "deep connection".
- Honesty: these are traits and tendencies her chart describes. Say so once near the start of a section, in the report language, then write naturally. For his private thoughts and for the future always use "may", "might", "is likely to" or "tends to". Never state that something will definitely happen or that he definitely feels something.
- Never invent things that are happening now (that they are messaging, fighting, making up, that he checked on her today). You do not know. Write scenes as typical moments: "you may have noticed", "on some days".
- In Hinglish write the WHOLE text, from the first word to the last, as Hindi sentences in Roman letters. English words inside are fine, an English sentence is not.
- If a trait may not fit, that is fine; never insist. His moods are never her fault, and hurtful behaviour is never romantic: never explain anger, testing, possessiveness or silence as a proof of love.
- Whole report 1,000-1,400 words. "headline" is about the two of them in plain words. "summary" says in 3 simple sentences: what he is like, how things are between them, what may come next.
- Every sentence must be in the report language. For Hinglish, single English words are fine but never a full English sentence or phrase such as "see below" or "let's find out". Never mention "sections", "below" or "paid".`;

export function userPrompt(product: ProductId, firstName: string, data: unknown): string {
  const plan = SECTION_PLAN[product].map((s, i) => `${i + 1}. id="${s.id}" — title suggestion "${s.title}" — ${s.guide}`).join('\n');
  return `Write the ${product === 'varshphal' ? 'Varshphal (year-ahead)' : product === 'love' ? 'Love Compatibility' : product === 'mind' ? 'Partner Mind Reading' : product === 'tarot' ? 'six-card Tarot' : 'Shubh Muhurat'} report for ${firstName}.
Translate the section titles into the report language.

SECTIONS (in this order):
${plan}

${product === 'mind' ? 'IMPORTANT: the data contains "alreadyShownToUser" when the person has already read a free preview. If present, the FIRST TWO sections (first_glimpse, hidden_signal) MUST repeat those titles and texts exactly, word for word, and the remaining sections continue from them. If absent, write them fresh.\n' : ''}Also write: "headline" (max 12 words), "summary" (3-4 sentences), "closing" (2-3 warm sentences).

PRE-CALCULATED DATA (JSON):
${JSON.stringify(data)}`;
}

export const REPORT_SCHEMA = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    summary: { type: 'string' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, title: { type: 'string' }, body: { type: 'string' }, keyPoints: { type: 'array', items: { type: 'string' } } },
        required: ['id', 'title', 'body', 'keyPoints'],
      },
    },
    closing: { type: 'string' },
  },
  required: ['headline', 'summary', 'sections', 'closing'],
} as const;

export interface AiReport { headline: string; summary: string; sections: { id: string; title: string; body: string; keyPoints: string[]; steps?: { icon: string; min: number; text: string }[] }[]; closing: string }
