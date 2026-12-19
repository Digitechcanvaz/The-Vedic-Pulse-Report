// server/astro/matching.ts
// Ashtakoot (36-guna) matching + Manglik check. Moon-based, so it works when a partner's birth time is unknown.
// Tables follow the common North-Indian convention. Different apps use slightly different tables,
// so scores may differ by 1-2 points from other websites: say so in the report.
import { NAK_SPAN, SIGN_LORDS, describeLongitude, norm360, type Planet } from './core.js';

export const KOOTA_MAX = { varna: 1, vashya: 2, tara: 3, yoni: 4, grahaMaitri: 5, gana: 6, bhakoot: 7, nadi: 8 } as const;
export type Koota = keyof typeof KOOTA_MAX;

// Varna by Moon sign: 3 Brahmin (water), 2 Kshatriya (fire), 1 Vaishya (earth), 0 Shudra (air)
const VARNA_BY_SIGN = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3];
const VARNA_NAMES = ['Shudra', 'Vaishya', 'Kshatriya', 'Brahmin'];

// Vashya groups: 0 Chatushpada, 1 Manava, 2 Jalachara, 3 Vanachara, 4 Keeta
const VASHYA_NAMES = ['Chatushpada', 'Manava', 'Jalachara', 'Vanachara', 'Keeta'];
function vashyaGroup(moonLon: number): number {
  const l = norm360(moonLon);
  const s = Math.floor(l / 30);
  switch (s) {
    case 0: case 1: return 0;
    case 2: case 5: case 6: case 10: return 1;
    case 3: case 11: return 2;
    case 4: return 3;
    case 7: return 4;
    case 8: return l < 255 ? 1 : 0; // Dhanu: first half Manava, second half Chatushpada
    case 9: return l < 285 ? 0 : 2; // Makara: first half Chatushpada, second half Jalachara
    default: return 1;
  }
}
// symmetric points table [g1][g2]
const VASHYA_PTS = [
  [2, 1, 1, 0.5, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0.5, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];

// Yoni animal per nakshatra (0..26) and 14x14 points
const YONI_NAMES = ['Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat', 'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion'];
const YONI_OF_NAK = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
const YONI_PTS = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 1, 3, 2, 1],
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
  [1, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
];

// Natural friendship (Parashara): 2 friend, 1 neutral, 0 enemy. FRIEND[a][b] = how a regards b
const P7: Planet[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const REL: Record<string, { f: Planet[]; n: Planet[]; e: Planet[] }> = {
  Sun: { f: ['Moon', 'Mars', 'Jupiter'], n: ['Mercury'], e: ['Venus', 'Saturn'] },
  Moon: { f: ['Sun', 'Mercury'], n: ['Mars', 'Jupiter', 'Venus', 'Saturn'], e: [] },
  Mars: { f: ['Sun', 'Moon', 'Jupiter'], n: ['Venus', 'Saturn'], e: ['Mercury'] },
  Mercury: { f: ['Sun', 'Venus'], n: ['Mars', 'Jupiter', 'Saturn'], e: ['Moon'] },
  Jupiter: { f: ['Sun', 'Moon', 'Mars'], n: ['Saturn'], e: ['Mercury', 'Venus'] },
  Venus: { f: ['Mercury', 'Saturn'], n: ['Mars', 'Jupiter'], e: ['Sun', 'Moon'] },
  Saturn: { f: ['Mercury', 'Venus'], n: ['Jupiter'], e: ['Sun', 'Moon', 'Mars'] },
};
function rel(a: Planet, b: Planet): 'f' | 'n' | 'e' {
  if (a === b) return 'f';
  const r = REL[a];
  if (r.f.includes(b)) return 'f';
  if (r.e.includes(b)) return 'e';
  return 'n';
}
function maitriPoints(a: Planet, b: Planet): number {
  if (a === b) return 5;
  const x = rel(a, b), y = rel(b, a);
  const k = [x, y].sort().join('');
  switch (k) {
    case 'ff': return 5;
    case 'fn': return 4;
    case 'nn': return 3;
    case 'ef': return 1;
    case 'en': return 0.5;
    default: return 0; // 'ee'
  }
}
void P7;

// Gana: 0 Deva, 1 Manushya, 2 Rakshasa
const GANA_NAMES = ['Deva', 'Manushya', 'Rakshasa'];
const GANA_OF_NAK = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];
// [boyGana][girlGana]
const GANA_PTS = [
  [6, 6, 1],
  [5, 6, 0],
  [1, 0, 6],
];

// Nadi: 0 Adi, 1 Madhya, 2 Antya
const NADI_NAMES = ['Adi (Vata)', 'Madhya (Pitta)', 'Antya (Kapha)'];
const NADI_OF_NAK = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2];

export interface KootaResult { koota: Koota; score: number; max: number; boy: string; girl: string; note?: string }
export interface AshtakootResult { total: number; max: 36; kootas: KootaResult[]; nadiDosha: boolean; bhakootDosha: boolean; band: 'excellent' | 'good' | 'average' | 'low' }

/** boyMoonLon / girlMoonLon: sidereal Moon longitudes (any consistent ayanamsa). For same-gender or undisclosed couples use ashtakootNeutral(). */
export function ashtakoot(boyMoonLon: number, girlMoonLon: number): AshtakootResult {
  const b = describeLongitude(boyMoonLon), g = describeLongitude(girlMoonLon);
  const res: KootaResult[] = [];
  // Varna
  const vb = VARNA_BY_SIGN[b.signIndex], vg = VARNA_BY_SIGN[g.signIndex];
  res.push({ koota: 'varna', score: vb >= vg ? 1 : 0, max: 1, boy: VARNA_NAMES[vb], girl: VARNA_NAMES[vg] });
  // Vashya
  const wb = vashyaGroup(boyMoonLon), wg = vashyaGroup(girlMoonLon);
  res.push({ koota: 'vashya', score: VASHYA_PTS[wb][wg], max: 2, boy: VASHYA_NAMES[wb], girl: VASHYA_NAMES[wg] });
  // Tara: count both ways (inclusive), remainder 3,5,7 malefic
  const count = (from: number, to: number): number => ((to - from + 27) % 27) + 1;
  const good = (c: number): boolean => ![3, 5, 7].includes(((c - 1) % 9) + 1);
  const c1 = count(g.nakshatraIndex, b.nakshatraIndex), c2 = count(b.nakshatraIndex, g.nakshatraIndex);
  res.push({ koota: 'tara', score: (good(c1) ? 1.5 : 0) + (good(c2) ? 1.5 : 0), max: 3, boy: `${b.nakshatra}`, girl: `${g.nakshatra}`, note: `counts ${c1}/${c2}` });
  // Yoni
  const yb = YONI_OF_NAK[b.nakshatraIndex], yg = YONI_OF_NAK[g.nakshatraIndex];
  res.push({ koota: 'yoni', score: YONI_PTS[yb][yg], max: 4, boy: YONI_NAMES[yb], girl: YONI_NAMES[yg] });
  // Graha Maitri
  const lb = SIGN_LORDS[b.signIndex], lg = SIGN_LORDS[g.signIndex];
  res.push({ koota: 'grahaMaitri', score: maitriPoints(lb, lg), max: 5, boy: lb, girl: lg });
  // Gana
  const gb = GANA_OF_NAK[b.nakshatraIndex], gg = GANA_OF_NAK[g.nakshatraIndex];
  res.push({ koota: 'gana', score: GANA_PTS[gb][gg], max: 6, boy: GANA_NAMES[gb], girl: GANA_NAMES[gg] });
  // Bhakoot: sign distance pairs 2/12, 5/9, 6/8 = 0
  const d1 = ((b.signIndex - g.signIndex + 12) % 12) + 1, d2 = ((g.signIndex - b.signIndex + 12) % 12) + 1;
  const pair = [d1, d2].sort((x, y) => x - y).join('/');
  const bhakootDosha = ['2/12', '5/9', '6/8'].includes(pair);
  res.push({ koota: 'bhakoot', score: bhakootDosha ? 0 : 7, max: 7, boy: b.signVedic, girl: g.signVedic, note: pair });
  // Nadi
  const nb = NADI_OF_NAK[b.nakshatraIndex], ng = NADI_OF_NAK[g.nakshatraIndex];
  const nadiDosha = nb === ng;
  res.push({ koota: 'nadi', score: nadiDosha ? 0 : 8, max: 8, boy: NADI_NAMES[nb], girl: NADI_NAMES[ng] });
  const total = res.reduce((s, r) => s + r.score, 0);
  const band = total >= 28 ? 'excellent' : total >= 21 ? 'good' : total >= 18 ? 'average' : 'low';
  return { total, max: 36, kootas: res, nadiDosha, bhakootDosha, band };
}
/** When roles are not man/woman, average both orientations (only Varna, Vashya and Gana are direction-dependent). */
export function ashtakootNeutral(aMoonLon: number, bMoonLon: number): AshtakootResult & { averagedBothWays: true } {
  const x = ashtakoot(aMoonLon, bMoonLon), y = ashtakoot(bMoonLon, aMoonLon);
  const kootas = x.kootas.map((k, i) => ({ ...k, score: (k.score + y.kootas[i].score) / 2 }));
  const total = kootas.reduce((s, r) => s + r.score, 0);
  const band = total >= 28 ? 'excellent' : total >= 21 ? 'good' : total >= 18 ? 'average' : 'low';
  return { ...x, kootas, total, band, averagedBothWays: true };
}

/** Manglik (Kuja) check by whole-sign count from Lagna and from Moon: Mars in 1,2,4,7,8,12. Lagna is optional (needs birth time). */
export function manglik(marsLon: number, moonLon: number, lagnaLon: number | null): { fromLagna: boolean | null; fromMoon: boolean; houseFromLagna: number | null; houseFromMoon: number } {
  const ms = Math.floor(norm360(marsLon) / 30);
  const hFrom = (refLon: number): number => ((ms - Math.floor(norm360(refLon) / 30) + 12) % 12) + 1;
  const bad = [1, 2, 4, 7, 8, 12];
  const hm = hFrom(moonLon);
  const hl = lagnaLon === null ? null : hFrom(lagnaLon);
  return { fromLagna: hl === null ? null : bad.includes(hl), fromMoon: bad.includes(hm), houseFromLagna: hl, houseFromMoon: hm };
}
export const NAKSHATRA_SPAN = NAK_SPAN;
