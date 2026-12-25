// server/tarot/deck.ts — the 78-card deck, the shuffle, and the seal that keeps undrawn-to-the-visitor cards on the server.
import { REGIONAL } from '../regional.js';
import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomInt } from 'node:crypto';
import { IS_PROD, env, type Lang } from '../config.js';

export type Suit = 'cups' | 'swords' | 'wands' | 'pentacles';
export interface TarotCard { id: number; name: string; arcana: 'major' | 'minor'; suit: Suit | null; number: number; meaning: string }
export type TarotTopic = 'love' | 'crush' | 'ex' | 'marriage' | 'career' | 'life';
export const TAROT_TOPICS: Record<TarotTopic, string> = {
  love: 'their current love relationship', crush: 'someone they like (a crush)', ex: 'a past relationship or a person who has become distant',
  marriage: 'marriage and commitment', career: 'work, career and money direction', life: 'life in general and what to focus on now',
};

const MAJORS: [string, string][] = [
  ['The Fool', 'new beginning, trust, a leap with an open heart'], ['The Magician', 'willpower, skill, making things happen'],
  ['The High Priestess', 'intuition, things felt but not yet said'], ['The Empress', 'warmth, affection, growth, nurturing'],
  ['The Emperor', 'stability, structure, taking responsibility'], ['The Hierophant', 'tradition, commitment, guidance'],
  ['The Lovers', 'deep bond, attraction, a choice made from the heart'], ['The Chariot', 'determination, forward movement, focus'],
  ['Strength', 'quiet courage, patience, gentle control'], ['The Hermit', 'reflection, needing space, inner answers'],
  ['Wheel of Fortune', 'a turn in circumstances, cycles, timing'], ['Justice', 'fairness, honesty, balance, consequences'],
  ['The Hanged Man', 'pause, seeing things from another angle, letting go'], ['Death', 'one chapter closing so another can open; transformation, never literal death'],
  ['Temperance', 'balance, healing, patience, blending two lives'], ['The Devil', 'attachment, habits, a pull that is hard to leave; becoming aware of it'],
  ['The Tower', 'a sudden truth or change that clears what was not solid'], ['The Star', 'hope, healing, renewed faith'],
  ['The Moon', 'unclear feelings, doubts, imagination, things not fully visible'], ['The Sun', 'joy, openness, clarity, warmth'],
  ['Judgement', 'a wake-up call, a second look, an honest decision'], ['The World', 'completion, fulfilment, a full circle'],
];
const RANKS = ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'];
const MINORS: Record<Suit, string[]> = {
  cups: ['new feelings, an open heart', 'mutual attraction, partnership', 'friendship, celebration, support', 'emotional boredom, missing an offer in front of you', 'disappointment, yet something is still standing', 'memories, someone from the past, innocence', 'many options, daydreams, need for clarity', 'walking away to look for something deeper', 'contentment, a wish coming within reach', 'emotional happiness, family harmony', 'a sweet message, a shy feeling', 'a romantic gesture, an approach from the heart', 'empathy, deep emotional understanding', 'emotional maturity, calm affection'],
  swords: ['mental clarity, a clear truth', 'indecision, avoiding a choice', 'hurt feelings that need air, honest healing', 'rest, taking a break from overthinking', 'an argument where winning costs too much', 'moving slowly to calmer waters', 'something not being said openly, strategy', 'feeling stuck because of one\'s own thoughts', 'worry and overthinking, usually bigger at night than in daylight', 'the end of a heavy phase, relief after it', 'curiosity, asking direct questions', 'speed, acting before thinking', 'honesty with boundaries, clear thinking', 'fair judgement, logic over emotion'],
  wands: ['a spark, passion, inspiration', 'planning the next step, looking ahead', 'progress, waiting for ships to come in', 'celebration, home, a milestone', 'friction, competing opinions', 'recognition, success being noticed', 'standing your ground', 'fast movement, quick messages', 'tired but still standing, guarded heart', 'carrying too much, time to share the load', 'enthusiasm, an exciting message', 'adventure, impulsive passion', 'confidence, warmth, attraction', 'leadership, vision, bold decisions'],
  pentacles: ['a solid new opportunity', 'juggling two things, balance', 'teamwork, building something together', 'holding on too tightly, fear of losing', 'feeling left out or lacking support, help is nearby', 'giving and receiving fairly', 'patience, waiting for results to grow', 'steady effort, learning, devotion', 'independence, self-worth, comfort', 'long-term security, family, legacy', 'a practical new start, a sincere offer', 'reliability, slow but steady progress', 'care, practicality, a secure home', 'stability, abundance, dependability'],
};
const SUIT_NAME: Record<Suit, string> = { cups: 'Cups', swords: 'Swords', wands: 'Wands', pentacles: 'Pentacles' };

export const DECK: TarotCard[] = [
  ...MAJORS.map(([name, meaning], i): TarotCard => ({ id: i, name, arcana: 'major', suit: null, number: i, meaning })),
  ...(Object.keys(MINORS) as Suit[]).flatMap((suit, s) => MINORS[suit].map((meaning, r): TarotCard => ({ id: 22 + s * 14 + r, name: `${RANKS[r]} of ${SUIT_NAME[suit]}`, arcana: 'minor', suit, number: r + 1, meaning }))),
];

/** Fisher–Yates with a cryptographic random source, then the cards lying at the positions the visitor touched. */
export function drawCards(picks: number[]): TarotCard[] {
  const order = DECK.map((c) => c.id);
  for (let i = order.length - 1; i > 0; i--) { const j = randomInt(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  return picks.map((p) => DECK[order[p]]);
}

export const POSITIONS = ['present', 'heart', 'challenge', 'hidden', 'coming', 'answer'] as const;
const POSITION_TITLES: Record<Lang, string[]> = {
  mr: REGIONAL.mr.positions, gu: REGIONAL.gu.positions, ta: REGIONAL.ta.positions, te: REGIONAL.te.positions,
  hn: ['Aapka aaj', 'Aapke dil ki baat', 'Raaste mein kya hai', 'Jo abhi nazar nahi aa raha', 'Jo aage aa raha hai', 'Aapke sawaal ka jawab'],
  en: ['Where you are now', 'What your heart is saying', 'What stands in the way', 'What you are not seeing yet', 'What is coming next', 'The answer to your question'],
  hi: ['आपका आज', 'आपके दिल की बात', 'रास्ते में क्या है', 'जो अभी नज़र नहीं आ रहा', 'जो आगे आ रहा है', 'आपके सवाल का जवाब'],
  bn: ['আপনার বর্তমান', 'আপনার মনের কথা', 'পথে কী আছে', 'যা এখনও চোখে পড়ছে না', 'সামনে যা আসছে', 'আপনার প্রশ্নের উত্তর'],
};
export const positionTitle = (lang: Lang, i: number): string => POSITION_TITLES[lang][i];
export const publicCard = (c: TarotCard): Omit<TarotCard, 'meaning'> => ({ id: c.id, name: c.name, arcana: c.arcana, suit: c.suit, number: c.number });

export interface SealedSpread { cards: number[]; topic: TarotTopic; question: string; readings: string[] }
function sealKey(): Buffer {
  const secret = env('TAROT_SEAL_SECRET') || env('RAZORPAY_KEY_SECRET');
  if (!secret && IS_PROD) throw new Error('No secret available for the tarot seal');
  return createHmac('sha256', secret || 'local-dev-only').update('tarot-seal-v1').digest();
}
/** Encrypted so the visitor's browser can carry the spread to checkout without being able to read the closed cards. */
export const sealSpread = (s: SealedSpread): string => sealJson(s);
export const openSeal = (token: string): SealedSpread | null => openJson<SealedSpread>(token);
export function sealJson(s: unknown): string {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', sealKey(), iv);
  const body = Buffer.concat([c.update(JSON.stringify(s), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64url');
}
export function openJson<T>(token: string): T | null {
  try {
    const b = Buffer.from(token, 'base64url'), d = createDecipheriv('aes-256-gcm', sealKey(), b.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')) as T;
  } catch { return null; }
}
