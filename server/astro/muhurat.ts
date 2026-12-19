// server/astro/muhurat.ts
// Panchang (Lahiri / Chitrapaksha ayanamsa, as used by Indian panchangs) and rule-based Shubh Muhurat search.
// Rules follow common Muhurta Chintamani-style lists. Regional traditions differ: the report must say so
// and suggest confirming wedding dates with the family pandit.
import { DateTime } from 'luxon';
import { NAKSHATRAS, NAK_SPAN, angDiff, getSwe, jdFromUtc, jdToLocalISO, localToUtc, norm360, planetLon } from './core.js';

export const TITHI_NAMES = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima/Amavasya'];
export const YOGA_NAMES = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyana', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
const BAD_YOGAS = new Set([0, 5, 8, 9, 12, 14, 16, 18, 26]);
const MOVABLE_KARANAS = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const LUNAR_MONTHS = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwin', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'];
// Rahu Kaal part (1..8 of daytime) by weekday Sun..Sat
const RAHU_PART = [8, 2, 7, 5, 6, 4, 3];

export type MuhuratEvent = 'griha_pravesh' | 'vehicle' | 'business' | 'engagement' | 'marriage';
interface Rule { naks: number[]; tithis: number[]; weekdays: number[]; avoidKharmas: boolean; avoidChaturmas: boolean; avoidAdhik: boolean; avoidCombust: boolean; preferDaytime: boolean }
// nakshatra indices 0..26, tithi = number within paksha 1..15 (15 = Purnima in Shukla only), weekdays 0=Sun
export const RULES: Record<MuhuratEvent, Rule> = {
  griha_pravesh: { naks: [3, 4, 11, 13, 16, 20, 22, 23, 25, 26], tithis: [2, 3, 5, 6, 7, 10, 11, 12, 13], weekdays: [1, 3, 4, 5, 6], avoidKharmas: true, avoidChaturmas: true, avoidAdhik: true, avoidCombust: true, preferDaytime: true },
  vehicle: { naks: [0, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26], tithis: [1, 2, 3, 5, 6, 7, 10, 11, 12, 13, 15], weekdays: [0, 1, 3, 4, 5], avoidKharmas: false, avoidChaturmas: false, avoidAdhik: false, avoidCombust: false, preferDaytime: true },
  business: { naks: [0, 3, 7, 11, 12, 13, 16, 20, 21, 22, 25, 26], tithis: [2, 3, 5, 6, 7, 10, 11, 12, 13], weekdays: [1, 3, 4, 5], avoidKharmas: true, avoidChaturmas: false, avoidAdhik: true, avoidCombust: false, preferDaytime: true },
  // Marriage/engagement follow the panchang-shuddhi approach used by popular panchangs: auspicious nakshatra + clean yoga/karana,
  // outside Kharmas, Chaturmas, Adhik Maas and Guru/Shukra Asta. All weekdays and tithis except Amavasya are allowed.
  engagement: { naks: [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26], tithis: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], weekdays: [0, 1, 2, 3, 4, 5, 6], avoidKharmas: true, avoidChaturmas: true, avoidAdhik: true, avoidCombust: true, preferDaytime: true },
  marriage: { naks: [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26], tithis: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], weekdays: [0, 1, 2, 3, 4, 5, 6], avoidKharmas: true, avoidChaturmas: true, avoidAdhik: true, avoidCombust: true, preferDaytime: false },
};

export interface Panchang { tithi: number; tithiName: string; paksha: 'Shukla' | 'Krishna'; nakshatraIndex: number; nakshatra: string; yogaIndex: number; yoga: string; karana: string; vishti: boolean; sunSignIndex: number; moonSignIndex: number }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function panchangAtJd(swe: any, jd: number): Panchang {
  const sun = planetLon(swe, jd, 'Sun', 'LAHIRI').lon;
  const moon = planetLon(swe, jd, 'Moon', 'LAHIRI').lon;
  const elong = norm360(moon - sun);
  const tithi = Math.floor(elong / 12) + 1; // 1..30
  const k = Math.floor(elong / 6); // 0..59
  const karana = k === 0 ? 'Kimstughna' : k >= 57 ? ['Shakuni', 'Chatushpada', 'Naga'][k - 57] : MOVABLE_KARANAS[(k - 1) % 7];
  const nak = Math.floor(moon / NAK_SPAN);
  const yoga = Math.floor(norm360(sun + moon) / NAK_SPAN);
  const inPaksha = ((tithi - 1) % 15) + 1;
  return {
    tithi, tithiName: tithi === 30 ? 'Amavasya' : tithi === 15 ? 'Purnima' : TITHI_NAMES[inPaksha - 1], paksha: tithi <= 15 ? 'Shukla' : 'Krishna',
    nakshatraIndex: nak, nakshatra: NAKSHATRAS[nak], yogaIndex: yoga, yoga: YOGA_NAMES[yoga], karana, vishti: karana === 'Vishti',
    sunSignIndex: Math.floor(sun / 30), moonSignIndex: Math.floor(moon / 30),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sunEvent(swe: any, jdStart: number, lat: number, lon: number, rise: boolean): number {
  const r = swe.rise_trans(jdStart, swe.SE_SUN, '', swe.SEFLG_SWIEPH, rise ? swe.SE_CALC_RISE : swe.SE_CALC_SET, [lon, lat, 0], 1013.25, 15);
  if (!r) throw new Error('Sunrise/sunset not found for this location');
  return r[0];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function signedElong(swe: any, j: number): number {
  return angDiff(planetLon(swe, j, 'Moon', 'LAHIRI').lon, planetLon(swe, j, 'Sun', 'LAHIRI').lon);
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function refineNewMoon(swe: any, guess: number): number {
  let a = guess - 3, b = guess + 3; // signedElong(a) < 0 < signedElong(b)
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (signedElong(swe, m) < 0) a = m; else b = m; }
  return (a + b) / 2;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function newMoonBefore(swe: any, jd: number): number {
  const el = norm360(planetLon(swe, jd, 'Moon', 'LAHIRI').lon - planetLon(swe, jd, 'Sun', 'LAHIRI').lon);
  let nm = refineNewMoon(swe, jd - el / 12.19);
  if (nm > jd) nm = refineNewMoon(swe, nm - 29.53);
  return nm;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lunarMonth(swe: any, jd: number): { index: number; name: string; adhik: boolean } {
  const nm1 = newMoonBefore(swe, jd);
  const nm2 = refineNewMoon(swe, nm1 + 29.53);
  const s1 = Math.floor(planetLon(swe, nm1, 'Sun', 'LAHIRI').lon / 30);
  const s2 = Math.floor(planetLon(swe, nm2, 'Sun', 'LAHIRI').lon / 30);
  const index = (s1 + 1) % 12;
  return { index, name: LUNAR_MONTHS[index], adhik: s1 === s2 };
}

export interface DayPanchang { date: string; weekday: string; sunriseISO: string; sunsetISO: string; rahuKaal: { fromISO: string; toISO: string }; atSunrise: Panchang; lunarMonth: string; adhikMaas: boolean }

export async function dailyPanchang(date: string, lat: number, lon: number, tz: string): Promise<DayPanchang> {
  const swe = await getSwe();
  const midnight = jdFromUtc(swe, localToUtc({ date, time: '00:00', tz }).utc);
  const sr = sunEvent(swe, midnight, lat, lon, true);
  const ss = sunEvent(swe, sr, lat, lon, false);
  const wd = DateTime.fromISO(date, { zone: tz }).weekday % 7; // luxon: 1=Mon..7=Sun
  const part = (ss - sr) / 8;
  const rk0 = sr + part * (RAHU_PART[wd] - 1);
  const lm = lunarMonth(swe, sr);
  return { date, weekday: WEEKDAYS[wd], sunriseISO: jdToLocalISO(sr, tz), sunsetISO: jdToLocalISO(ss, tz), rahuKaal: { fromISO: jdToLocalISO(rk0, tz), toISO: jdToLocalISO(rk0 + part, tz) }, atSunrise: panchangAtJd(swe, sr), lunarMonth: lm.name, adhikMaas: lm.adhik };
}

export interface MuhuratWindow { date: string; weekday: string; fromISO: string; toISO: string; minutes: number; nakshatra: string; tithi: string; paksha: string; yoga: string; taraBalaOk: boolean | null; chandraBalaOk: boolean | null; score: number }
export interface MuhuratResult { event: MuhuratEvent; place: { lat: number; lon: number; tz: string }; fromDate: string; toDate: string; windows: MuhuratWindow[]; blockedPeriods: { reason: string; fromDate: string; toDate: string }[]; daysChecked: number }

/**
 * Search [fromDate, toDate] (local dates, inclusive, max 120 days) for auspicious windows.
 * person: optional janma nakshatra index (0..26) and Moon sign index (0..11) by LAHIRI, for Tara Bala and Chandra Bala.
 */
export async function findMuhurats(opts: { event: MuhuratEvent; fromDate: string; toDate: string; lat: number; lon: number; tz: string; person?: { nakshatraIndex: number; moonSignIndex: number } | null; maxResults?: number }): Promise<MuhuratResult> {
  const swe = await getSwe();
  const rule = RULES[opts.event];
  const start = DateTime.fromISO(opts.fromDate, { zone: opts.tz });
  const end = DateTime.fromISO(opts.toDate, { zone: opts.tz });
  if (!start.isValid || !end.isValid || end < start) throw new Error('Invalid date range');
  const days = Math.min(120, Math.floor(end.diff(start, 'days').days) + 1);
  const STEP = 5 / 1440; // 5-minute sampling
  const windows: MuhuratWindow[] = [];
  const blocked: { reason: string; from: string; to: string }[] = [];
  const block = (reason: string, date: string): void => {
    const last = [...blocked].reverse().find((b) => b.reason === reason);
    const nextDay = last ? (DateTime.fromISO(last.to).plus({ days: 1 }).toISODate() as string) : '';
    if (last && (last.to === date || nextDay === date)) last.to = date; else blocked.push({ reason, from: date, to: date });
  };
  for (let d = 0; d < days; d++) {
    const date = start.plus({ days: d }).toISODate() as string;
    const midnight = jdFromUtc(swe, localToUtc({ date, time: '00:00', tz: opts.tz }).utc);
    const sr = sunEvent(swe, midnight, opts.lat, opts.lon, true);
    const ss = sunEvent(swe, sr, opts.lat, opts.lon, false);
    const nextSr = sunEvent(swe, sr + 0.5, opts.lat, opts.lon, true);
    const wd = DateTime.fromISO(date, { zone: opts.tz }).weekday % 7; // Vedic day (from sunrise) weekday
    const part = (ss - sr) / 8;
    const rk0 = sr + part * (RAHU_PART[wd] - 1), rk1 = rk0 + part;
    // Day-level exclusions (checked at sunrise)
    const p0 = panchangAtJd(swe, sr);
    const sunSign = p0.sunSignIndex;
    if (rule.avoidKharmas && (sunSign === 8 || sunSign === 11)) { block('Kharmas (Sun in Dhanu/Meena)', date); continue; }
    if (!rule.weekdays.includes(wd)) continue;
    const lm = lunarMonth(swe, sr);
    if (rule.avoidAdhik && lm.adhik) { block('Adhik Maas', date); continue; }
    if (rule.avoidChaturmas) {
      const inCh = (lm.index === 3 && !lm.adhik && p0.tithi >= 11) || [4, 5, 6].includes(lm.index) || (lm.index === 7 && p0.tithi <= 11);
      if (inCh) { block('Chaturmas', date); continue; }
    }
    if (rule.avoidCombust) {
      const sunL = planetLon(swe, sr, 'Sun', 'LAHIRI').lon;
      const jup = planetLon(swe, sr, 'Jupiter', 'LAHIRI').lon;
      const ven = planetLon(swe, sr, 'Venus', 'LAHIRI');
      if (Math.abs(angDiff(jup, sunL)) < 11) { block('Guru Asta (Jupiter combust)', date); continue; }
      if (Math.abs(angDiff(ven.lon, sunL)) < (ven.speed < 0 ? 8 : 10)) { block('Shukra Asta (Venus combust)', date); continue; }
    }
    // Sample the Vedic day
    const endJ = rule.preferDaytime ? Math.min(nextSr, ss + 3 / 24) : nextSr;
    let cur: { s: number; e: number; p: Panchang; tara: boolean | null; chandra: boolean | null } | null = null;
    const flush = (): void => {
      if (!cur) return;
      const minutes = Math.round((cur.e - cur.s) * 1440);
      if (minutes >= 30) {
        const shukla = cur.p.paksha === 'Shukla';
        const score = Math.min(minutes, 240) / 240 * 60 + (shukla ? 20 : 0) + (cur.tara === true ? 10 : 0) + (cur.chandra === true ? 10 : 0);
        windows.push({ date, weekday: WEEKDAYS[wd], fromISO: jdToLocalISO(cur.s, opts.tz), toISO: jdToLocalISO(cur.e, opts.tz), minutes, nakshatra: cur.p.nakshatra, tithi: `${cur.p.paksha} ${cur.p.tithiName}`, paksha: cur.p.paksha, yoga: cur.p.yoga, taraBalaOk: cur.tara, chandraBalaOk: cur.chandra, score: Math.round(score) });
      }
      cur = null;
    };
    for (let j = sr; j < endJ; j += STEP) {
      const p = panchangAtJd(swe, j);
      const inPaksha = ((p.tithi - 1) % 15) + 1;
      let ok = rule.naks.includes(p.nakshatraIndex) && rule.tithis.includes(inPaksha) && !(inPaksha === 15 && p.paksha === 'Krishna') && p.tithi !== 30;
      if (inPaksha === 15 && p.paksha === 'Shukla' && !rule.tithis.includes(15)) ok = false;
      ok = ok && !p.vishti && !BAD_YOGAS.has(p.yogaIndex) && !(j >= rk0 && j < rk1);
      let tara: boolean | null = null, chandra: boolean | null = null;
      if (ok && opts.person) {
        const count = ((p.nakshatraIndex - opts.person.nakshatraIndex + 27) % 27) + 1;
        const t = ((count - 1) % 9) + 1;
        tara = ![3, 5, 7].includes(t);
        const house = ((p.moonSignIndex - opts.person.moonSignIndex + 12) % 12) + 1;
        chandra = ![4, 8, 12].includes(house);
        ok = tara && chandra;
      }
      if (ok) {
        if (cur) cur.e = j + STEP;
        else cur = { s: j, e: j + STEP, p, tara, chandra };
      } else flush();
    }
    flush();
  }
  // best window per date, then top N by score (returned in date order)
  const bestPerDate = new Map<string, MuhuratWindow>();
  for (const w of windows) { const b = bestPerDate.get(w.date); if (!b || w.score > b.score) bestPerDate.set(w.date, w); }
  const top = [...bestPerDate.values()].sort((a, b) => b.score - a.score).slice(0, opts.maxResults ?? 6).sort((a, b) => a.date.localeCompare(b.date));
  return {
    event: opts.event, place: { lat: opts.lat, lon: opts.lon, tz: opts.tz }, fromDate: opts.fromDate, toDate: opts.toDate, windows: top,
    blockedPeriods: blocked.map((b) => ({ reason: b.reason, fromDate: b.from, toDate: b.to })), daysChecked: days,
  };
}
