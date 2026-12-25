// server/report/generate.ts — builds deterministic report data with the engine, then asks Gemini to write the text.
import { rightScript, scriptRule, tidyScript } from '../script.js';
import { DateTime } from 'luxon';
import { IS_PROD, env, forecastYear, type Lang, type ProductId } from '../config.js';
import { computeChart, dashaPeriodsBetween, getSwe, jdFromUtc, jdToLocalISO, moonRange, planetLon, localToUtc, TIME_BUCKETS, type Chart, type Place } from '../astro/core.js';
import { ashtakoot, ashtakootNeutral, manglik, type AshtakootResult } from '../astro/matching.js';
import { yearAhead } from '../astro/year.js';
import { findMuhurats, type MuhuratEvent } from '../astro/muhurat.js';
import { placeById } from '../astro/places.js';
import { chartLines, partnerProfile, withChartLine } from './partnerProfile.js';
import { DECK, TAROT_TOPICS, positionTitle, publicCard, type TarotTopic } from '../tarot/deck.js';
import { calendar, type ManifestInput } from '../manifest/plan.js';
import { REPORT_SCHEMA, SECTION_PLAN, mindTitle, systemInstruction, userPrompt, type AiReport } from './prompts.js';

export type Gender = 'male' | 'female' | 'other';
export interface PersonIn { name: string; gender: Gender; date: string; time: string | null; placeId: string }
export interface PartnerIn { name: string; gender: Gender; date: string; timeMode: 'exact' | 'approx' | 'unknown'; time?: string | null; bucket?: string | null; placeId?: string | null }
export type ReportInput =
  | { product: 'varshphal'; person: PersonIn }
  | { product: 'love'; person: PersonIn; partner: PartnerIn; relationship: string }
  | { product: 'muhurat'; person: PersonIn; event: MuhuratEvent; eventPlaceId: string; fromDate: string; toDate: string }
  | { product: 'mind'; person: PersonIn; status: 'relationship' | 'single'; duration?: { years: number; months: number; days: number }; crush?: boolean; about?: 'he' | 'she'; question: MindQuestion; teaser?: { title: string; body: string }[] }
  | { product: 'tarot'; person: { name: string }; topic: TarotTopic; question: string; cards: number[]; readings: string[] }
  | ManifestInput;
export type MindQuestion = 'thinking_of_me' | 'loves_me' | 'will_marry' | 'will_unite' | 'why_distant' | 'serious' | 'meet_someone';
const QUESTION_TEXT: Record<MindQuestion, string> = { thinking_of_me: 'Is my partner/crush thinking about me?', loves_me: 'Do they truly love me?', will_marry: 'Will we end up together in marriage?', will_unite: 'Will we get together (or reconcile)?', why_distant: 'Why do they feel distant?', serious: 'Are they serious about me?', meet_someone: 'When could love come into my life?' };

export class InputError extends Error {}
const firstName = (n: string): string => n.trim().split(/\s+/)[0] || n;

export function resolvePlace(id: string | null | undefined): Place & { label: string } {
  const p = id ? placeById(id) : null;
  if (!p) throw new InputError('Please choose the place from the list.');
  return { lat: p.lat, lon: p.lon, tz: p.tz, label: p.label };
}
function chartFor(p: PersonIn, system: 'KP' | 'LAHIRI' = 'KP'): Promise<Chart> {
  return computeChart({ date: p.date, time: p.time, place: resolvePlace(p.placeId) }, { system });
}

/** Compact chart for the AI prompt (keeps tokens low, keeps every fact the writer needs). */
export function compactChart(c: Chart): Record<string, unknown> {
  return {
    timeKnown: c.meta.timeKnown, place: c.meta.place.label, birthLocal: c.meta.localISO, system: 'KP (Krishnamurti ayanamsa), Placidus houses',
    lagna: { sign: c.lagna.signVedic, degree: c.lagna.dms, nakshatra: `${c.lagna.nakshatra} pada ${c.lagna.pada}`, starLord: c.lagna.starLord, subLord: c.lagna.subLord },
    rashi: c.moon.signVedic, moonNakshatra: `${c.moon.nakshatra} pada ${c.moon.pada}`, sunSign: c.sun.signVedic,
    planets: c.planets.map((p) => ({ planet: p.name, sign: p.signVedic, degree: p.dms, nakshatra: p.nakshatra, starLord: p.starLord, subLord: p.subLord, house: c.meta.timeKnown ? p.house : undefined, retro: p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu', signifies: c.meta.timeKnown ? p.signifies : undefined })),
    cusps: c.meta.timeKnown ? c.cusps.map((x) => ({ house: x.house, sign: x.signVedic, degree: x.dms, starLord: x.starLord, subLord: x.subLord, subLordSignifies: x.subLordSignifies })) : 'not available (birth time unknown)',
    currentDasha: c.dasha.current,
    warnings: c.warnings,
  };
}
export function chartSummary(c: Chart): Record<string, unknown> {
  return {
    timeKnown: c.meta.timeKnown, place: c.meta.place.label, birthLocal: c.meta.localISO, ayanamsaDeg: c.meta.ayanamsaDeg,
    lagna: c.lagna, moon: c.moon, sun: c.sun,
    planets: c.planets.map((p) => ({ name: p.name, sign: p.signVedic, dms: p.dms, nakshatra: p.nakshatra, pada: p.pada, starLord: p.starLord, subLord: p.subLord, house: p.house, retrograde: p.retrograde, signifies: p.signifies })),
    cusps: c.cusps.map((x) => ({ house: x.house, sign: x.signVedic, dms: x.dms, starLord: x.starLord, subLord: x.subLord, subLordSignifies: x.subLordSignifies })),
    dasha: c.dasha, windows: c.windows, warnings: c.warnings,
  };
}

async function loveData(input: Extract<ReportInput, { product: 'love' }>): Promise<{ display: Record<string, unknown>; ai: Record<string, unknown> }> {
  const me = await chartFor(input.person);
  const pt = input.partner;
  let partnerChart: Chart | null = null;
  let segments: { label: string; share: number; moonLon: number; nakshatra: string; pada: number; sign: string; from: string; to: string }[] = [];
  let partnerTz = 'Asia/Kolkata';
  if (pt.placeId) partnerTz = resolvePlace(pt.placeId).tz;
  if (pt.timeMode === 'exact' && pt.time && pt.placeId) {
    partnerChart = await computeChart({ date: pt.date, time: pt.time, place: resolvePlace(pt.placeId) });
    segments = [{ label: 'exact', share: 1, moonLon: partnerChart.moon.lon, nakshatra: partnerChart.moon.nakshatra, pada: partnerChart.moon.pada, sign: partnerChart.moon.signVedic, from: partnerChart.meta.localISO, to: partnerChart.meta.localISO }];
  } else {
    const bucket = (pt.timeMode === 'approx' && pt.bucket && pt.bucket in TIME_BUCKETS ? pt.bucket : 'unknown') as keyof typeof TIME_BUCKETS;
    const mr = await moonRange(pt.date, partnerTz, bucket);
    segments = mr.segments.map((s) => ({ label: `${s.nakshatra} ${s.pada}`, share: s.share, moonLon: s.midLon, nakshatra: s.nakshatra, pada: s.pada, sign: s.signVedic, from: s.fromISO, to: s.toISO }));
  }
  const roles = input.person.gender === 'male' && pt.gender === 'female' ? 'me_boy' : input.person.gender === 'female' && pt.gender === 'male' ? 'partner_boy' : 'neutral';
  const score = (partnerMoon: number): AshtakootResult =>
    roles === 'me_boy' ? ashtakoot(me.moon.lon, partnerMoon) : roles === 'partner_boy' ? ashtakoot(partnerMoon, me.moon.lon) : ashtakootNeutral(me.moon.lon, partnerMoon);
  const options = segments.map((s) => ({ ...s, result: score(s.moonLon) }));
  const best = [...options].sort((a, b) => b.share - a.share)[0];
  const totals = options.map((o) => o.result.total);
  const swe = await getSwe();
  const partnerNoon = jdFromUtc(swe, localToUtc({ date: pt.date, time: pt.time || '12:00', tz: partnerTz }).utc);
  const partnerMars = partnerChart ? partnerChart.planets.find((p) => p.name === 'Mars')!.lon : planetLon(swe, partnerNoon, 'Mars', 'KP').lon;
  const meMars = me.planets.find((p) => p.name === 'Mars')!.lon;
  const manglikMe = manglik(meMars, me.moon.lon, me.meta.timeKnown ? me.lagna.lon : null);
  const manglikPartner = manglik(partnerMars, best.moonLon, partnerChart ? partnerChart.lagna.lon : null);
  // Favourable periods (next 36 months) when the period lord signifies at least two of 2, 5, 7, 11
  const now = jdFromUtc(swe, DateTime.utc());
  const sig = (lord: string): number[] => me.planets.find((p) => p.name === lord)?.signifies ?? [];
  const fav = dashaPeriodsBetween(me.moon.lon, me.meta.jdUt, now, now + 3 * 365.25)
    .filter((p) => p.level === 'PD' && p.endJd > now && sig(p.lord).filter((h) => [2, 5, 7, 11].includes(h)).length >= 2)
    .slice(0, 8)
    .map((p) => ({ period: `${p.parent}/${p.lord}`, from: jdToLocalISO(Math.max(p.startJd, now), me.meta.tz).slice(0, 10), to: jdToLocalISO(p.endJd, me.meta.tz).slice(0, 10), lordSignifies: sig(p.lord) }));
  const kpHouses = (c: Chart): unknown => c.meta.timeKnown ? [5, 7, 11].map((h) => ({ house: h, subLord: c.cusps[h - 1].subLord, subLordSignifies: c.cusps[h - 1].subLordSignifies })) : 'not available (birth time unknown)';
  const matching = {
    roles, partnerMoonCertain: options.length === 1 || new Set(options.map((o) => o.nakshatra)).size === 1,
    scoreMin: Math.min(...totals), scoreMax: Math.max(...totals), mostLikely: { moon: `${best.nakshatra} pada ${best.pada} (${best.sign})`, share: best.share, total: best.result.total, band: best.result.band, kootas: best.result.kootas, nadiDosha: best.result.nadiDosha, bhakootDosha: best.result.bhakootDosha },
    options: options.map((o) => ({ moon: `${o.nakshatra} pada ${o.pada} (${o.sign})`, from: o.from, to: o.to, share: Math.round(o.share * 100), total: o.result.total })),
  };
  const display = { me: chartSummary(me), partner: partnerChart ? chartSummary(partnerChart) : null, partnerInput: { name: pt.name, date: pt.date, timeMode: pt.timeMode, bucket: pt.bucket ?? null }, matching, manglik: { me: manglikMe, partner: manglikPartner }, favourablePeriods: fav, relationship: input.relationship };
  const ai = { person: { name: firstName(input.person.name), gender: input.person.gender, chart: compactChart(me), kpRelationshipCusps: kpHouses(me) }, partner: { name: firstName(pt.name), gender: pt.gender, birthTimeKnown: pt.timeMode === 'exact', chart: partnerChart ? compactChart(partnerChart) : null, kpRelationshipCusps: partnerChart ? kpHouses(partnerChart) : 'not available' }, relationship: input.relationship, matching, manglik: display.manglik, favourablePeriods: fav };
  return { display, ai };
}

/** Just the facts a person can compare with their own kundli. */
function kundliFacts(c: Chart): Record<string, unknown> {
  const w = (k: string): boolean => c.warnings.some((x) => x.startsWith(k)), known = c.meta.timeKnown;
  return {
    timeKnown: known, birthLocal: c.meta.localISO, place: c.meta.place.label ?? '',
    lagna: known ? { sign: c.lagna.signVedic, signIndex: c.lagna.signIndex, dms: c.lagna.dms } : null,
    moon: { sign: c.moon.signVedic, signIndex: c.moon.signIndex, dms: c.moon.dms, nakshatra: c.moon.nakshatra, pada: c.moon.pada },
    moonUncertain: known ? null : w('MOON_SIGN_CHANGES') ? 'sign' : w('MOON_NAKSHATRA_CHANGES') ? 'nakshatra' : null,
    dasha: known ? { md: c.dasha.current.md, ad: c.dasha.current.ad } : null,
    planets: c.planets.map((p) => ({ name: p.name, signIndex: p.signIndex })),
  };
}

async function mindData(input: Extract<ReportInput, { product: 'mind' }>): Promise<{ display: Record<string, unknown>; ai: Record<string, unknown> }> {
  const me = await chartFor(input.person);
  const swe = await getSwe();
  const now = jdFromUtc(swe, DateTime.utc());
  const sig = (lord: string): number[] => me.planets.find((p) => p.name === lord)?.signifies ?? [];
  const fav = dashaPeriodsBetween(me.moon.lon, me.meta.jdUt, now, now + 3 * 365.25)
    .filter((p) => p.level === 'PD' && p.endJd > now && sig(p.lord).filter((h) => [2, 5, 7, 11].includes(h)).length >= 2)
    .slice(0, 6)
    .map((p) => ({ period: `${p.parent}/${p.lord}`, from: jdToLocalISO(Math.max(p.startJd, now), me.meta.tz).slice(0, 10), to: jdToLocalISO(p.endJd, me.meta.tz).slice(0, 10), lordSignifies: sig(p.lord) }));
  const cusps = me.meta.timeKnown ? [5, 7, 11].map((h) => ({ house: h, subLord: me.cusps[h - 1].subLord, subLordSignifies: me.cusps[h - 1].subLordSignifies })) : 'not available (birth time unknown) — rely on Moon, Venus and dasha only';
  const situation = input.status === 'relationship'
    ? `in a relationship for ${input.duration?.years ?? 0} years, ${input.duration?.months ?? 0} months, ${input.duration?.days ?? 0} days`
    : input.crush ? 'single, with a crush on someone' : 'single, not currently attached to anyone';
  const noOne = input.status === 'single' && !input.crush && input.question !== 'will_unite';
  const ai = { name: firstName(input.person.name), gender: input.person.gender, partnerPronoun: noOne ? 'none' : input.about ?? 'they', situation, question: QUESTION_TEXT[input.question], partnerProfile: partnerProfile(me, noOne), chart: compactChart(me), kpRelationshipCusps: cusps, favourablePeriods: fav, chartLines: chartLines(me), ...(input.teaser?.length ? { alreadyShownToUser: input.teaser } : {}) };
  return { display: { chart: chartSummary(me), kundli: kundliFacts(me), favourablePeriods: fav }, ai };
}

async function varshphalData(input: Extract<ReportInput, { product: 'varshphal' }>): Promise<{ display: Record<string, unknown>; ai: Record<string, unknown> }> {
  const c = await chartFor(input.person);
  const year = forecastYear();
  const y = await yearAhead(c, year);
  const periodsAI = y.periods.filter((p) => p.level !== 'MD').map((p) => ({ level: p.level, lord: p.lord, under: p.parent, from: p.startISO.slice(0, 10), to: p.endISO.slice(0, 10), signifies: p.lordSignifies }));
  const display = { chart: chartSummary(c), year: y };
  const ai = { name: firstName(input.person.name), year, chart: compactChart(c), mahadashaThisYear: y.periods.filter((p) => p.level === 'MD').map((p) => ({ lord: p.lord, from: p.startISO.slice(0, 10), to: p.endISO.slice(0, 10), signifies: p.lordSignifies })), periods: periodsAI, transitsStart: y.startPositions, ingresses: y.ingresses.map((i) => ({ planet: i.planet, date: i.dateISO.slice(0, 10), from: i.fromSign, to: i.toSign, houseFromMoon: i.houseFromMoon, houseFromLagna: i.houseFromLagna })), saturnFromMoon: y.saturnFromMoon, months: y.months, varshaPravesh: { date: y.varshaPravesh.dateISO, varshaLagna: y.varshaPravesh.varshaLagna?.signVedic ?? 'not available (birth time unknown)', muntha: y.varshaPravesh.munthaSign, munthaHouse: y.varshaPravesh.munthaHouseFromVarshaLagna, ageCompleted: y.varshaPravesh.ageCompleted } };
  return { display, ai };
}

async function muhuratData(input: Extract<ReportInput, { product: 'muhurat' }>): Promise<{ display: Record<string, unknown>; ai: Record<string, unknown> }> {
  const today = DateTime.now().setZone('Asia/Kolkata').startOf('day');
  const from = DateTime.fromISO(input.fromDate, { zone: 'Asia/Kolkata' }), to = DateTime.fromISO(input.toDate, { zone: 'Asia/Kolkata' });
  if (!from.isValid || !to.isValid || from < today || to < from || to.diff(from, 'days').days > 120 || from.diff(today, 'days').days > 365) throw new InputError('Choose a date range that starts today or later and is at most 120 days long.');
  const place = resolvePlace(input.eventPlaceId);
  const lahiri = await chartFor(input.person, 'LAHIRI');
  const uncertain = lahiri.warnings.some((w) => w.startsWith('MOON_NAKSHATRA_CHANGES_THIS_DAY') || w.startsWith('MOON_SIGN_CHANGES_THIS_DAY'));
  const person = uncertain ? null : { nakshatraIndex: lahiri.moon.nakshatraIndex, moonSignIndex: lahiri.moon.signIndex };
  const res = await findMuhurats({ event: input.event, fromDate: input.fromDate, toDate: input.toDate, lat: place.lat, lon: place.lon, tz: place.tz, person, maxResults: 6 });
  const display = { event: input.event, place: place.label, personMoon: { nakshatra: lahiri.moon.nakshatra, rashi: lahiri.moon.signVedic, usedForFilters: !!person }, result: res };
  const ai = { name: firstName(input.person.name), event: input.event, place: place.label, range: { from: input.fromDate, to: input.toDate }, personalFilters: person ? `Tara Bala and Chandra Bala applied for janma nakshatra ${lahiri.moon.nakshatra}, Moon sign ${lahiri.moon.signVedic}` : 'not applied: birth-time unknown and the Moon changed nakshatra/sign that day', windows: res.windows.map((w) => ({ weekday: w.weekday, date: w.date, from: w.fromISO.slice(11, 16), to: w.toISO.slice(11, 16), endsNextDay: w.toISO.slice(0, 10) !== w.date, nakshatra: w.nakshatra, tithi: w.tithi, yoga: w.yoga })), blockedPeriods: res.blockedPeriods, noDatesFound: res.windows.length === 0 };
  return { display, ai };
}

function tarotData(input: Extract<ReportInput, { product: 'tarot' }>): { display: Record<string, unknown>; ai: Record<string, unknown> } {
  const cards = input.cards.map((id) => DECK[id]);
  if (cards.length !== 6 || cards.some((c) => !c)) throw new InputError('Please draw your cards again.');
  return {
    display: { topic: input.topic, question: input.question, cards: cards.map(publicCard) },
    ai: { name: firstName(input.person.name), topic: TAROT_TOPICS[input.topic], question: input.question || '(none given: read for the topic)', cards: cards.map((c, i) => ({ number: i + 1, position: positionTitle('en', i), card: c.name, meaning: c.meaning, ...(input.readings[i] ? { alreadyRead: input.readings[i] } : {}) })) },
  };
}

/** Titles come from the real cards, and the three free readings stay exactly as the person first saw them. */
export function finishTarot(ai: AiReport, lang: Lang, input: Extract<ReportInput, { product: 'tarot' }>): AiReport {
  // The three newly opened cards come first: that is what the person paid to see.
  const order = ['card4', 'card5', 'card6', 'together', 'next_steps', 'card1', 'card2', 'card3'];
  const have = new Set(ai.sections.map((s) => s.id));
  const free = [1, 2, 3].filter((n) => !have.has(`card${n}`)).map((n) => ({ id: `card${n}`, title: '', body: input.readings[n - 1] ?? '', keyPoints: [] as string[] }));
  return { ...ai, sections: [...ai.sections, ...free].filter((s) => order.includes(s.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)).map((s) => {
    const i = /^card[1-6]$/.test(s.id) ? Number(s.id.slice(4)) - 1 : -1;
    if (i < 0) return s;
    return { ...s, title: `${positionTitle(lang, i)}: ${DECK[input.cards[i]].name}`, body: input.readings[i] ?? s.body, keyPoints: [] };
  }) };
}

export async function buildReportData(input: ReportInput): Promise<{ display: Record<string, unknown>; ai: Record<string, unknown> }> {
  try {
    if (input.product === 'varshphal') return await varshphalData(input);
    if (input.product === 'love') return await loveData(input);
    if (input.product === 'mind') return await mindData(input);
    if (input.product === 'tarot') return tarotData(input);
    if (input.product === 'manifest') { const p = input.plan; return { display: { goal: p.goal, wish: p.wish, startDate: p.startDate, minutes: p.minutes, moment: p.moment, block: p.block, note: p.note ?? '', days: await calendar(p.startDate) }, ai: {} }; }
    return await muhuratData(input);
  } catch (e) {
    if (e instanceof InputError) throw e;
    const msg = (e as Error)?.message ?? '';
    if (/Invalid date|Invalid DateTime|Sunrise\/sunset not found|Invalid date range/i.test(msg)) throw new InputError('Please check the date, time and place you entered.');
    throw e;
  }
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
function normalise(product: ProductId, raw: unknown): AiReport {
  const r = raw as Partial<AiReport>;
  if (!r || typeof r.headline !== 'string' || !Array.isArray(r.sections) || r.sections.length === 0) throw new Error('AI response missing fields');
  const order = SECTION_PLAN[product].map((s) => s.id);
  const sections = r.sections
    .filter((s) => s && typeof s.body === 'string')
    .map((s) => ({ id: String(s.id), title: String(s.title ?? ''), body: String(s.body).replace(/[*#]{1,3}/g, ''), keyPoints: Array.isArray(s.keyPoints) ? s.keyPoints.map(String) : [] }))
    .sort((a, b) => (order.indexOf(a.id) + 100) % 100 - (order.indexOf(b.id) + 100) % 100);
  return { headline: r.headline, summary: String(r.summary ?? ''), sections, closing: String(r.closing ?? '') };
}
function mockReport(product: ProductId, name: string): AiReport {
  return {
    headline: `${name}, your ${product} report (preview text)`, summary: 'This is placeholder text because GEMINI_API_KEY is not set. The charts and tables below are real calculations.',
    sections: SECTION_PLAN[product].map((s) => ({ id: s.id, title: s.title, body: `Preview text for "${s.title}".\n\nSet GEMINI_API_KEY to generate the real personalised text.`, keyPoints: ['Preview point'] })),
    closing: 'With warm wishes from The Vedic Pulse.',
  };
}

export async function writeReport(product: ProductId, lang: Lang, name: string, aiData: Record<string, unknown>): Promise<{ ai: AiReport; model: string }> {
  const mindLines = (aiData.chartLines as Record<Lang, Record<string, string>> | undefined)?.[lang];
  if (mindLines) aiData = Object.fromEntries(Object.entries(aiData).filter(([k]) => k !== 'chartLines'));
  const key = env('GEMINI_API_KEY');
  if (!key) {
    if (IS_PROD) throw new Error('GEMINI_API_KEY missing');
    return { ai: mockReport(product, firstName(name)), model: 'mock' };
  }
  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey: key });
  const models = [env('GEMINI_MODEL', 'gemini-3.8-flash'), env('GEMINI_FALLBACK_MODEL', 'gemini-3.5-flash-lite')];
  const sys = systemInstruction(lang, product), user = userPrompt(product, firstName(name), aiData);
  let last: unknown = null;
  const started = Date.now();
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (Date.now() - started > 150000) throw new Error(`Report writing timed out: ${(last as Error)?.message ?? 'no response'}`);
      try {
        const res = await ai.models.generateContent({ model, contents: user, config: { abortSignal: AbortSignal.timeout(70000), systemInstruction: sys, responseMimeType: 'application/json', responseJsonSchema: REPORT_SCHEMA, temperature: 0.7, maxOutputTokens: 24000 } });
        const out = normalise(product, JSON.parse(tidyScript(lang, res.text ?? '')));
        if (product === 'mind') out.sections = out.sections.map((s) => { const shown = (aiData.alreadyShownToUser as { body: string }[] | undefined)?.[['first_glimpse', 'hidden_signal'].indexOf(s.id)]; return { ...s, body: shown ? shown.body : withChartLine(s.body, mindLines?.[s.id]), title: mindTitle(lang, s.id, aiData.partnerPronoun) }; });
        if (product === 'tarot' && SECTION_PLAN.tarot.slice(3).some((p) => !out.sections.some((s) => s.id === p.id && s.body.length > 5))) throw new Error('tarot report incomplete');
        if (!rightScript(lang, out.sections.map((x) => x.body).join(' '))) throw new Error('wrong script');
        return { ai: out, model };
      } catch (e) {
        last = e;
        console.warn(`[gemini] ${model} attempt ${attempt + 1} failed:`, (e as Error).message);
        await sleep(1500 * (attempt + 1));
      }
    }
  }
  throw new Error(`Report writing failed: ${(last as Error)?.message ?? 'unknown'}`);
}

/** Free first ~30% of the Partner Mind Reading. Only two short sections are written here; the rest stays on the server until payment. */
/** Shortens text only at the end of a sentence, never in the middle of a word. */
function trimToSentence(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max && /[.!?।…]["'”’)]*$/.test(t)) return t;
  const cut = t.slice(0, max);
  const end = Math.max(...['.', '!', '?', '।', '…'].map((c) => cut.lastIndexOf(c)));
  return end > 40 ? cut.slice(0, end + 1) : `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 40))}…`;
}

export async function writeMindTeaser(lang: Lang, name: string, aiData: Record<string, unknown>): Promise<{ title: string; body: string }[]> {
  const { chartLines: allLines, ...data } = aiData, lines = (allLines as Record<Lang, Record<string, string>>)[lang];
  const plan = SECTION_PLAN.mind.slice(0, 2);
  const mk = (): { title: string; body: string }[] => plan.map((s) => ({ title: mindTitle(lang, s.id, aiData.partnerPronoun), body: `${firstName(name)}, set GEMINI_API_KEY to see the real personalised preview text.` }));
  const key = env('GEMINI_API_KEY');
  if (!key) { if (IS_PROD) throw new Error('GEMINI_API_KEY missing'); return mk(); }
  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey: key });
  const user = `Write ONLY the two free preview sections of the Partner Mind Reading for ${firstName(name)}. Translate the section titles into the report language.\n\nSECTIONS (in this order):\n${plan.map((s, i) => `${i + 1}. id="${s.id}" — title suggestion "${s.title}" — ${s.guide}`).join('\n')}\n\nReturn JSON {"sections":[{"id","title","body"},{"id","title","body"}]}. No markdown symbols. Keep each body under 900 characters, split it into 2 short paragraphs with a blank line between them, and always finish the last sentence.\n\nPRE-CALCULATED DATA (JSON):\n${JSON.stringify(data)}\n\n${scriptRule(lang)} The chart only describes tendencies: never write as a fact that the partner loves her or feels something; use the words for "may", "seems" or "tends to". Do not call the partner a husband or spouse unless the data says so.`;
  // The visitor is waiting on this one, so the fast model always goes first, whatever the paid-report models are set to.
  const models = [...new Set([env('GEMINI_TEASER_MODEL', 'gemini-3.5-flash-lite'), env('GEMINI_MODEL', 'gemini-3.8-flash'), 'gemini-3.8-flash'])];
  models.splice(1, 0, models[0]); // the fast model gets a second try before a slower one is asked
  let last: unknown = null;
  for (const model of models) {
    try {
      const res = await ai.models.generateContent({ model, contents: user, config: { abortSignal: AbortSignal.timeout(model.includes('lite') ? 12000 : 25000), systemInstruction: systemInstruction(lang, 'mind'), responseMimeType: 'application/json',
        responseSchema: { type: 'object', properties: { sections: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, title: { type: 'string' }, body: { type: 'string' } }, required: ['id', 'title', 'body'] } } }, required: ['sections'] } } });
      const j = JSON.parse(tidyScript(lang, res.text ?? '')) as { sections?: { id: string; title: string; body: string }[] };
      const out = (j.sections ?? []).filter((x) => x && typeof x.body === 'string' && x.body.length > 40).slice(0, 2).map((x, i) => ({ title: mindTitle(lang, plan[i].id, aiData.partnerPronoun), body: withChartLine(trimToSentence(String(x.body).split('✦')[0].replace(/[*#]{1,3}/g, ''), 1150), lines[plan[i].id]) }));
      if (out.length === 2 && !rightScript(lang, out.map((x) => x.body).join(' '))) throw new Error('wrong script');
      if (out.length === 2) return out;
      last = new Error('teaser incomplete');
    } catch (e) { last = e; console.warn(`[gemini-teaser] ${model} failed:`, (e as Error).message); }
  }
  throw new Error(`Teaser failed: ${(last as Error)?.message ?? 'unknown'}`);
}
