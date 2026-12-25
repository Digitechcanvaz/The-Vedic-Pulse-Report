// server/report/prompts.ts — Gemini instructions. Gemini only WRITES; every number/date comes from the engine data.
import type { Lang, ProductId } from '../config.js';

import { tarotSystem } from '../tarot/reading.js';

export const LANG_NAME: Record<Lang, string> = { en: 'English', hi: 'Hindi (Devanagari script)', bn: 'Bengali (Bangla script)', hn: 'Hinglish: everyday Hindi written in English (Roman) letters, mixed naturally with simple English words, the way Indians text on WhatsApp. Never use Devanagari' };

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
    { id: 'first_glimpse', title: 'What your chart whispers about them', guide: 'VISIBLE FREE PART. 110-140 words. Open with the most striking real fact from the data (e.g. the 7th/5th cusp sub lord and what it signifies, or Venus/Moon placement), then explain in warm plain words what it indicates about how love and attachment work in this person\'s life. End with a complete sentence, in the report language, that leaves the reader curious about what the next sections cover. Use only facts from the data.' },
    { id: 'hidden_signal', title: 'A hidden signal in your love houses', guide: 'VISIBLE FREE PART. 90-120 words. Pick a DIFFERENT real chart fact (current Mahadasha/Antardasha lord and the houses it signifies, or the 11th cusp sub lord) and explain what it suggests about the emotional exchange between the person and the one in their heart. End with one genuine open question, in the report language, that the later sections answer.' },
    { id: 'what_they_think', title: 'What they think about you when you are apart', guide: 'Using the 5th, 7th and 11th cusp sub lords and Venus/Moon, describe in warm, specific language the kind of feelings and thoughts the chart indicates the other person may carry toward the person: attraction, comfort, hesitation, admiration. Always as indications and tendencies, never as certainty. 2-3 paragraphs.' },
    { id: 'what_they_dream', title: 'The dream they may carry about you', guide: 'What the chart indicates the other person may hope for with this person (closeness, security, commitment, freedom) based on 7th cusp sub lord significations, Venus and Moon. Hopeful, romantic, tasteful. 2 paragraphs.' },
    { id: 'what_holds_back', title: 'What is holding the two of you back', guide: 'Calm and factual: which houses in the period lords or cusp sub lords show delay, shyness, timing or independence (1, 6, 10, 12) and how it may feel from the outside. No doom, no blame. End with how it can ease.' },
    { id: 'your_question', title: 'Your question, answered', guide: 'Answer the specific question the person asked (given in the data as "question") honestly from the chart indications. Be clear about what the chart supports and where it only indicates a possibility. Never promise marriage, never state a fixed outcome. 2 paragraphs.' },
    { id: 'timing', title: 'When your connection gets a clearer signal', guide: 'Use ONLY the listed favourable periods with their exact dates and what each is good for (honest conversation, meeting, commitment talk). If none are listed, say the chart suggests patience and describe the current period gently.' },
    { id: 'what_to_do', title: 'What you can do now', guide: 'keyPoints: exactly 5 specific, kind, practical steps tailored to the situation (relationship / single with a crush / single) and the chart: communication, timing, self-care, clarity. No paid remedies.' },
  ],
  tarot: [
    ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: `card${n}`, title: `Card ${n}`, guide: n <= 3 ? `Card ${n} of the data. The person has already read this one: write one short sentence only.` : `Card ${n} of the data. 110-150 words, 2 paragraphs. Interpret this card in its position for this topic and question, building on the earlier cards. ${n === 6 ? 'This position answers the question: be direct about which way the card leans and what that depends on, without promising an outcome.' : 'Be concrete and personal.'}` })),
    { id: 'together', title: 'All six cards together', guide: '120-160 words. The single story the six cards tell for this question: what repeats (suits, major cards), what changes from card 1 to card 6.' },
    { id: 'next_steps', title: 'What you can do now', guide: 'body: 1-2 sentences. keyPoints: exactly 4 kind, practical steps drawn from the cards. No remedies.' },
  ],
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
  hn: {
    first_glimpse: 'Aapka chart unke baare mein kya kehta hai', hidden_signal: 'Aapke love houses ka chhupa signal',
    what_they_think: 'Jab aap saath nahi hote, woh kya sochte hain', what_they_dream: 'Aapko lekar unka sapna',
    what_holds_back: 'Aap dono ko kya rok raha hai', your_question: 'Aapke sawaal ka jawab',
    timing: 'Kab milega saaf signal', what_to_do: 'Ab aap kya kar sakte hain',
  },
  hi: {
    first_glimpse: 'आपकी कुंडली उनके बारे में क्या कहती है', hidden_signal: 'आपके प्रेम भावों का छुपा संकेत',
    what_they_think: 'जब आप साथ नहीं होते, वे क्या सोचते हैं', what_they_dream: 'आपको लेकर उनका सपना',
    what_holds_back: 'आप दोनों को क्या रोक रहा है', your_question: 'आपके सवाल का जवाब',
    timing: 'कब मिलेगा साफ़ संकेत', what_to_do: 'अब आप क्या कर सकते हैं',
  },
  bn: {
    first_glimpse: 'আপনার কুণ্ডলী তাঁর সম্পর্কে কী বলে', hidden_signal: 'আপনার প্রেমের ভাবের লুকোনো সংকেত',
    what_they_think: 'আপনি পাশে না থাকলে তিনি কী ভাবেন', what_they_dream: 'আপনাকে নিয়ে তাঁর স্বপ্ন',
    what_holds_back: 'আপনাদের দুজনকে কী আটকে রাখছে', your_question: 'আপনার প্রশ্নের উত্তর',
    timing: 'কবে মিলবে স্পষ্ট সংকেত', what_to_do: 'এখন আপনি কী করতে পারেন',
  },
};
const HE_TITLES: Record<string, string> = {
  first_glimpse: 'What your chart whispers about him', what_they_think: 'What he may think about you when you are apart',
  what_they_dream: 'The dream he may carry about you',
};
/** For someone with no partner or crush right now: the reading is about the love ahead, not about a person who already exists. */
const NO_ONE_TITLES: Record<Lang, Record<string, string>> = {
  en: { first_glimpse: 'What your chart whispers about your love life', what_they_think: 'The kind of love your chart points to', what_they_dream: 'What the right person may love in you', what_holds_back: 'What may be slowing love down', timing: 'When love gets a clearer signal' },
  hn: { first_glimpse: 'Aapka chart aapki love life ke baare mein kya kehta hai', what_they_think: 'Aapki kundli kaise pyaar ki taraf ishara karti hai', what_they_dream: 'Sahi insaan aap mein kya pasand karega', what_holds_back: 'Pyaar aane mein kya der kar raha hai', timing: 'Pyaar ka saaf signal kab milega' },
  hi: { first_glimpse: 'आपकी कुंडली आपके प्रेम जीवन के बारे में क्या कहती है', what_they_think: 'आपकी कुंडली कैसे प्यार की ओर इशारा करती है', what_they_dream: 'सही इंसान आप में क्या पसंद करेगा', what_holds_back: 'प्यार आने में क्या देर कर रहा है', timing: 'प्यार का साफ़ संकेत कब मिलेगा' },
  bn: { first_glimpse: 'আপনার কুণ্ডলী আপনার প্রেমজীবন সম্পর্কে কী বলে', what_they_think: 'আপনার কুণ্ডলী কেমন ভালোবাসার ইঙ্গিত দেয়', what_they_dream: 'সঠিক মানুষটি আপনার কী ভালোবাসবেন', what_holds_back: 'ভালোবাসা আসতে কী দেরি করাচ্ছে', timing: 'ভালোবাসার স্পষ্ট সংকেত কবে মিলবে' },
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
- Write the ENTIRE report in ${LANG_NAME[lang]}. Keep astrology terms natural for Indian readers (for Hindi/Bengali you may add the English term in brackets once). Use simple words.
- Total length 1,400–2,200 words. Paragraphs in "body" separated by a blank line. No markdown symbols (#, *, **).
Return JSON matching the response schema exactly, with the sections in the given order and the given ids.`;
}

const MIND_RULES = `
RELATIONSHIP-INSIGHT RULES (this product only)
- You only have ONE person's chart. You cannot know what another person really thinks. Write what THIS person's chart INDICATES about how the connection, attraction and emotional exchange tend to unfold. Use phrases like "your chart indicates", "this suggests", "there is a tendency". Never write "he/she thinks/loves you" as a fact.
- Never say the other person is cheating, lying, will leave, will divorce, or is "not interested". Never promise marriage or a reunion. Hope and honesty together.
- Refer to the other person as "your partner", "the person in your heart" or "your crush" according to the situation in the data. Use the pronoun in "partnerPronoun" (he, she or they; "none" means there is nobody at the moment).
- Most readers are women. If "gender" is female, use feminine verb forms for her in Hindi, Hinglish and Bengali-influenced text ("aap sochti hain", "aap chahti hain"); if it is "other", use neutral wording.
- Tone: a wise, caring elder sister who respects her. Honour her feelings and her worth first. Never hint that she should change her looks, chase anyone, wait forever, or put up with disrespect. Remind her gently, once, that clear words and steady actions tell more than any chart.
- If the situation is "single, not currently attached to anyone", there is no existing partner: write about the kind of love and person her chart points to and how she may recognise it, never as if someone specific is already thinking of her. For "what_they_think" describe the kind of love and partner the chart points to, and for "what_they_dream" the qualities in her that the right person is likely to value.
- Make the free-visible sections genuinely insightful and built from real chart facts, with a natural pull to read on, but never invent chart facts or use fear to sell.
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

export interface AiReport { headline: string; summary: string; sections: { id: string; title: string; body: string; keyPoints: string[] }[]; closing: string }
