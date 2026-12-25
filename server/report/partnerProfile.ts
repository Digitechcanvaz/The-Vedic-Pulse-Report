// Turns the chart's partner indicators into plain, everyday traits, so the free part and the paid report describe the same person.
import type { Chart } from '../astro/core.js';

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

export function partnerProfile(c: Chart): Record<string, unknown> {
  const known = c.meta.timeKnown, seventh = known ? c.cusps[6] : null;
  const sign = seventh ? seventh.signIndex : (c.moon.signIndex + 6) % 12;
  const [nature, love, upset] = SIGN[sign], cur = c.dasha.current as unknown as { md: string; ad: string };
  return {
    basedOn: seventh ? `7th house (partnership) in ${seventh.signVedic}, decided by ${seventh.subLord}` : 'the sign opposite her Moon (birth time unknown, so this is a softer indication)',
    partnerNature: nature, howPartnerShowsLove: love, whenPartnerIsUpset: upset, ...(seventh ? { deeperLayer: PLANET[seventh.subLord] } : {}),
    whatSheNeedsInLove: NEEDS[c.moon.signIndex], herMoon: c.moon.signVedic,
    currentPhaseBetweenThem: cur.md === cur.ad ? THEME[cur.md] : `${THEME[cur.md]}; and right now, ${THEME[cur.ad]}`, currentPhaseFrom: `${cur.md} period, ${cur.ad} sub-period`,
  };
}
