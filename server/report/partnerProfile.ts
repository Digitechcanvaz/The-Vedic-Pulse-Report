// Turns the chart's partner indicators into plain, everyday traits, so the free part and the paid report describe the same person.
import { REGIONAL, type RegionalLang } from '../regional.js';
import { LANGS } from '../config.js';
import type { Chart } from '../astro/core.js';
import type { Lang } from '../config.js';

/** By sign on the 7th cusp: [nature, how love is shown, when upset]. */
const SIGN: [string, string, string][] = [
  ['direct, energetic, likes to take the lead, gets bored with slow things', 'acts instead of explaining: turns up, makes plans, gets protective', 'flares up quickly, says it, and cools down just as quickly'],
  ['steady, loyal, comfort-loving, slow to open up and slow to change', 'shows up regularly, brings food or small useful things, likes touch and routine', 'goes quiet and stubborn, and needs time before talking'],
  ['witty, curious, talkative, two moods in one day', 'long chats, jokes, memes, teasing', 'avoids the topic, jokes about it, or replies in short messages'],
  ['caring, moody, close to family, remembers small things', 'looks after you, asks if you have eaten, wants you near his world', 'withdraws into a shell and hopes you will notice'],
  ['confident, warm, proud, likes to be admired', 'big gestures, praise, showing you off', 'pride gets hurt easily and saying sorry is hard'],
  ['thoughtful, careful, notices details, a little critical', 'fixes your problems, gives practical help and advice', 'overthinks and becomes critical or distant'],
  ['charming, gentle, dislikes fights, finds decisions hard', 'keeps the peace, romantic words, wants to do things together', 'says "it is fine" when it is not'],
  ['intense, private, deeply loyal, feels far more than is said', 'watches over you quietly, wants all of you or nothing', 'goes silent, tests, or gets jealous'],
  ['free-spirited, honest, funny, loves space and new plans', 'shares adventures and big dreams, tells the truth bluntly', 'needs distance, and disappears for a while rather than argue'],
  ['serious, responsible, ambitious, shy about feelings', 'works for a future, keeps promises, shows love through effort', 'buries it in work and looks cold from the outside'],
  ['independent, unusual, friendly with everyone, hard to read', 'treats you as a best friend first, supports your freedom', 'detaches and acts as if nothing happened'],
  ['soft-hearted, dreamy, sensitive, easily affected by moods around', 'tenderness, songs, deep late-night feelings', 'escapes, avoids, or feels hurt without saying why'],
];
/** By the planet that has the final say on the partnership house. */
const PLANET: Record<string, string> = {
  Sun: 'wants respect in love and needs to feel important to you', Moon: 'leads with feelings, and changing moods decide how close or distant the day feels', Mars: 'has strong attraction and little patience',
  Mercury: 'connects through conversation, so messages matter a lot', Jupiter: 'takes love sincerely and thinks about family and the long term', Venus: 'is romantic, affectionate and wants harmony',
  Saturn: 'is slow and careful in love, but steady once sure', Rahu: 'is drawn strongly and can be confusing, hot one day and quiet the next', Ketu: 'feels deeply but detaches at times and struggles to explain why',
};
const NEEDS = ['excitement and honesty', 'security and steady affection', 'conversation and laughter', 'care, reassurance and emotional safety', 'to feel chosen and appreciated', 'reliability and small thoughtful acts', 'fairness, gentleness and togetherness', 'depth, loyalty and complete honesty', 'freedom and shared dreams', 'commitment she can count on', 'friendship and space to be herself', 'tenderness and to be understood without explaining'];
const THEME: Record<string, string> = { Sun: 'being seen and respected', Moon: 'emotions, closeness and changing moods', Mars: 'passion, quick reactions and bold steps', Mercury: 'talking, messages and clearing misunderstandings', Jupiter: 'growth, trust and family-level seriousness', Venus: 'love, attraction and making up', Saturn: 'patience, testing and slow commitment', Rahu: 'strong pull, confusion and sudden turns', Ketu: 'distance, silence and looking inward' };

export function partnerProfile(c: Chart, noOne = false): Record<string, unknown> {
  const known = c.meta.timeKnown, seventh = known ? c.cusps[6] : null;
  const sign = seventh ? seventh.signIndex : (c.moon.signIndex + 6) % 12;
  const [nature, love, upset] = SIGN[sign], cur = c.dasha.current as unknown as { md: string; ad: string };
  return {
    basedOn: seventh ? `7th house (partnership) in ${seventh.signVedic}, decided by ${seventh.subLord}` : 'the sign opposite her Moon (birth time unknown, so this is a softer indication)',
    partnerNature: nature, howPartnerShowsLove: love, whenPartnerIsUpset: upset, ...(seventh ? { deeperLayer: PLANET[seventh.subLord] } : {}),
    whatSheNeedsInLove: NEEDS[c.moon.signIndex], herMoon: c.moon.signVedic,
    [noOne ? 'currentPhaseInHerHeart' : 'currentPhaseBetweenThem']: cur.md === cur.ad ? THEME[cur.md] : `${THEME[cur.md]}; and right now, ${THEME[cur.ad]}`, currentPhaseFrom: `${cur.md} period, ${cur.ad} sub-period`,
  };
}

type BaseLang = 'en' | 'hn' | 'hi' | 'bn';
/** The one technical line under a section: calculated here, never written by the model. */
export function chartLine(c: Chart, lang: Lang, id: string): string | null {
  const known = c.meta.timeKnown, cur = c.dasha.current as unknown as { md: string; ad: string };
  if (lang in REGIONAL) {
    const [seventh, moon, dasha] = REGIONAL[lang as RegionalLang].chart, s = known ? c.cusps[6] : null;
    if (id === 'first_glimpse') return s ? seventh.replace('{s}', s.signVedic).replace('{l}', s.subLord) : moon.replace('{s}', c.moon.signVedic);
    return id === 'hidden_signal' && known ? dasha.replace('{m}', cur.md).replace('{a}', cur.ad) : null;
  }
  if (id === 'first_glimpse') {
    if (known) { const s = c.cusps[6]; return { en: `✦ From your chart: 7th house (partnership) in ${s.signVedic}, sub lord ${s.subLord}.`, hn: `✦ Aapki kundli se: 7th house (partner ka ghar) ${s.signVedic} mein, sub lord ${s.subLord}.`, hi: `✦ आपकी कुंडली से: सप्तम भाव (साथी का घर) ${s.signVedic} में, उप-स्वामी ${s.subLord}।`, bn: `✦ আপনার কুণ্ডলী থেকে: সপ্তম ভাব (সঙ্গীর ঘর) ${s.signVedic}, সাব লর্ড ${s.subLord}।` }[lang as BaseLang]; }
    return { en: `✦ From your chart: Moon in ${c.moon.signVedic}. Add your birth time for a sharper picture.`, hn: `✦ Aapki kundli se: Chandra ${c.moon.signVedic} mein. Birth time daalne par tasveer aur saaf hogi.`, hi: `✦ आपकी कुंडली से: चंद्र ${c.moon.signVedic} में। जन्म समय डालने पर तस्वीर और साफ़ होगी।`, bn: `✦ আপনার কুণ্ডলী থেকে: চন্দ্র ${c.moon.signVedic}। জন্ম সময় দিলে ছবি আরও স্পষ্ট হবে।` }[lang as BaseLang];
  }
  if (id === 'hidden_signal' && known) return { en: `✦ From your chart: you are in your ${cur.md} period, ${cur.ad} phase.`, hn: `✦ Aapki kundli se: abhi ${cur.md} mahadasha mein ${cur.ad} ka samay chal raha hai.`, hi: `✦ आपकी कुंडली से: अभी ${cur.md} महादशा में ${cur.ad} का समय चल रहा है।`, bn: `✦ আপনার কুণ্ডলী থেকে: এখন ${cur.md} মহাদশায় ${cur.ad}-এর সময় চলছে।` }[lang as BaseLang];
  return null;
}
export const chartLines = (c: Chart): Record<Lang, Record<string, string>> => Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(['first_glimpse', 'hidden_signal'].flatMap((id) => { const x = chartLine(c, l, id); return x ? [[id, x]] : []; }))])) as Record<Lang, Record<string, string>>;
/** Removes any chart line the model wrote and adds ours. */
export function withChartLine(body: string, line: string | undefined): string {
  const clean = body.split('✦')[0].trim();
  return line ? `${clean}\n\n${line}` : clean;
}
