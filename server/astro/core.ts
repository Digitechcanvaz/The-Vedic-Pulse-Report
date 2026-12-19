// server/astro/core.ts
// The Vedic Pulse — KP astrology calculation core.
// Swiss Ephemeris (swisseph-wasm, AGPL-3.0) + KP (Krishnamurti) ayanamsa + Placidus houses.
// DO NOT let AI rewrite the maths in this file. It is tested by server/astro/selftest.ts.
import { DateTime } from 'luxon';

export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] as const;
export const SIGNS_VEDIC = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'] as const;
export const NAKSHATRAS = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'] as const;

export type Planet = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';
export const PLANETS: Planet[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
export const SIGN_LORDS: Planet[] = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
// Vimshottari order and years (also the KP star/sub lord order)
export const DASHA_ORDER: Planet[] = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
export const DASHA_YEARS: Record<Planet, number> = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };
export const NAK_SPAN = 360 / 27; // 13°20'
export const YEAR_DAYS = 365.25; // Vimshottari year length used by this engine
const EPS = 1e-9;

export type AyanamsaSystem = 'KP' | 'LAHIRI';

// ---------- Swiss Ephemeris (WASM) singleton ----------
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Swe = any;
let swePromise: Promise<Swe> | null = null;
export function getSwe(): Promise<Swe> {
  if (!swePromise) {
    swePromise = (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mod: any = await import('swisseph-wasm');
      const SwissEph = mod.default ?? mod;
      const swe = new SwissEph();
      await swe.initSwissEph();
      return swe;
    })().catch((err) => {
      swePromise = null; // allow retry on next call
      throw err;
    });
  }
  return swePromise;
}

const SE_PLANET_ID: Record<Exclude<Planet, 'Ketu'>, number> = { Sun: 0, Moon: 1, Mercury: 2, Venus: 3, Mars: 4, Jupiter: 5, Saturn: 6, Rahu: 10 /* mean node */ };

function sidMode(swe: Swe, system: AyanamsaSystem): void {
  swe.set_sid_mode(system === 'KP' ? swe.SE_SIDM_KRISHNAMURTI : swe.SE_SIDM_LAHIRI, 0, 0);
}
function flags(swe: Swe): number {
  return swe.SEFLG_SWIEPH | swe.SEFLG_SPEED | swe.SEFLG_SIDEREAL;
}
export const norm360 = (x: number): number => ((x % 360) + 360) % 360;
/** signed smallest difference a-b in (-180,180] */
export const angDiff = (a: number, b: number): number => {
  let d = norm360(a - b);
  if (d > 180) d -= 360;
  return d;
};

/** Sidereal longitude + speed of a planet. Synchronous after getSwe(). */
export function planetLon(swe: Swe, jdUt: number, planet: Planet, system: AyanamsaSystem): { lon: number; speed: number } {
  sidMode(swe, system);
  if (planet === 'Ketu') {
    const r = swe.calc_ut(jdUt, SE_PLANET_ID.Rahu, flags(swe));
    return { lon: norm360(r[0] + 180), speed: r[3] };
  }
  const r = swe.calc_ut(jdUt, SE_PLANET_ID[planet], flags(swe));
  return { lon: norm360(r[0]), speed: r[3] };
}

/** Sidereal Placidus cusps (index 1..12) and ascendant. */
export function siderealHouses(swe: Swe, jdUt: number, lat: number, lon: number, system: AyanamsaSystem): { cusps: number[]; asc: number; mc: number } {
  sidMode(swe, system);
  const h = swe.houses_ex(jdUt, swe.SEFLG_SIDEREAL, lat, lon, 'P');
  const cusps: number[] = [0];
  for (let i = 1; i <= 12; i++) cusps.push(norm360(h.cusps[i]));
  return { cusps, asc: norm360(h.ascmc[0]), mc: norm360(h.ascmc[1]) };
}

export function ayanamsaValue(swe: Swe, jdUt: number, system: AyanamsaSystem): number {
  sidMode(swe, system);
  return swe.get_ayanamsa_ut(jdUt);
}

// ---------- Time ----------
export interface TimeInput { date: string; time: string; tz: string } // date YYYY-MM-DD, time HH:mm or HH:mm:ss (local wall clock), IANA tz
export function localToUtc(t: TimeInput): { utc: DateTime; local: DateTime; offsetMinutes: number } {
  const time = /^\d{2}:\d{2}$/.test(t.time) ? `${t.time}:00` : t.time;
  const local = DateTime.fromISO(`${t.date}T${time}`, { zone: t.tz });
  if (!local.isValid) throw new Error(`Invalid date/time/timezone: ${t.date} ${t.time} ${t.tz} (${local.invalidExplanation ?? ''})`);
  return { utc: local.toUTC(), local, offsetMinutes: local.offset };
}
export function jdFromUtc(swe: Swe, utc: DateTime): number {
  const u = utc.toUTC();
  const hour = u.hour + u.minute / 60 + (u.second + u.millisecond / 1000) / 3600;
  return swe.julday(u.year, u.month, u.day, hour);
}
export function utcFromJd(jd: number): DateTime {
  // JD 2440587.5 = 1970-01-01T00:00:00Z
  return DateTime.fromMillis(Math.round((jd - 2440587.5) * 86400000), { zone: 'utc' });
}
export function jdToLocalISO(jd: number, tz: string): string {
  return utcFromJd(jd).setZone(tz).startOf('second').toISO({ suppressMilliseconds: true }) ?? '';
}

// ---------- KP lords ----------
export interface PointInfo {
  lon: number; // sidereal longitude 0..360
  signIndex: number; sign: string; signVedic: string; signLord: Planet;
  degInSign: number; dms: string; // e.g. 23°14'35"
  nakshatraIndex: number; nakshatra: string; pada: number;
  starLord: Planet; subLord: Planet; subSubLord: Planet;
}
export function formatDms(deg: number): string {
  let d = Math.floor(deg + EPS);
  let m = Math.floor((deg - d) * 60 + EPS);
  let s = Math.round(((deg - d) * 60 - m) * 60);
  if (s >= 60) { s -= 60; m += 1; }
  if (m >= 60) { m -= 60; d += 1; }
  return `${d}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}
function lordAt(spanStartLord: Planet, span: number, within: number): { lord: Planet; start: number; size: number } {
  const startIdx = DASHA_ORDER.indexOf(spanStartLord);
  let acc = 0;
  for (let k = 0; k < 9; k++) {
    const lord = DASHA_ORDER[(startIdx + k) % 9];
    const size = (span * DASHA_YEARS[lord]) / 120;
    if (within < acc + size - EPS || k === 8) return { lord, start: acc, size };
    acc += size;
  }
  throw new Error('unreachable');
}
export function describeLongitude(lonIn: number): PointInfo {
  const lon = norm360(lonIn);
  const signIndex = Math.min(11, Math.floor(lon / 30 + EPS));
  const degInSign = Math.max(0, lon - signIndex * 30);
  const nakshatraIndex = Math.min(26, Math.floor(lon / NAK_SPAN + EPS));
  const within = Math.max(0, lon - nakshatraIndex * NAK_SPAN);
  const pada = Math.min(4, Math.floor(within / (NAK_SPAN / 4) + EPS) + 1);
  const starLord = DASHA_ORDER[nakshatraIndex % 9];
  const sub = lordAt(starLord, NAK_SPAN, within);
  const subSub = lordAt(sub.lord, sub.size, within - sub.start);
  return {
    lon, signIndex, sign: SIGNS[signIndex], signVedic: SIGNS_VEDIC[signIndex], signLord: SIGN_LORDS[signIndex],
    degInSign, dms: formatDms(degInSign), nakshatraIndex, nakshatra: NAKSHATRAS[nakshatraIndex], pada,
    starLord, subLord: sub.lord, subSubLord: subSub.lord,
  };
}

// ---------- Vimshottari dasha ----------
export interface DashaPeriod { lord: Planet; level: 'MD' | 'AD' | 'PD'; startJd: number; endJd: number; parent?: string }
export function dashaStart(moonLon: number, birthJd: number): { firstLord: Planet; mdStartJd: number; balanceYears: number } {
  const lon = norm360(moonLon);
  const nak = Math.min(26, Math.floor(lon / NAK_SPAN + EPS));
  const frac = (lon - nak * NAK_SPAN) / NAK_SPAN;
  const firstLord = DASHA_ORDER[nak % 9];
  const elapsedYears = DASHA_YEARS[firstLord] * frac;
  return { firstLord, mdStartJd: birthJd - elapsedYears * YEAR_DAYS, balanceYears: DASHA_YEARS[firstLord] - elapsedYears };
}
function subPeriods(lord: Planet, startJd: number, endJd: number, level: 'AD' | 'PD', parent: string): DashaPeriod[] {
  const total = endJd - startJd;
  const out: DashaPeriod[] = [];
  let s = startJd;
  const i0 = DASHA_ORDER.indexOf(lord);
  for (let k = 0; k < 9; k++) {
    const l = DASHA_ORDER[(i0 + k) % 9];
    const len = (total * DASHA_YEARS[l]) / 120;
    out.push({ lord: l, level, startJd: s, endJd: s + len, parent });
    s += len;
  }
  return out;
}
export function mahadashas(moonLon: number, birthJd: number, count = 12): DashaPeriod[] {
  const { firstLord, mdStartJd } = dashaStart(moonLon, birthJd);
  const out: DashaPeriod[] = [];
  let s = mdStartJd;
  const i0 = DASHA_ORDER.indexOf(firstLord);
  for (let k = 0; k < count; k++) {
    const l = DASHA_ORDER[(i0 + k) % 9];
    const len = DASHA_YEARS[l] * YEAR_DAYS;
    out.push({ lord: l, level: 'MD', startJd: s, endJd: s + len });
    s += len;
  }
  return out;
}
/** All MD/AD/PD periods overlapping [fromJd, toJd]. */
export function dashaPeriodsBetween(moonLon: number, birthJd: number, fromJd: number, toJd: number): DashaPeriod[] {
  const out: DashaPeriod[] = [];
  for (const md of mahadashas(moonLon, birthJd, 18)) {
    if (md.endJd <= fromJd || md.startJd >= toJd) continue;
    out.push(md);
    for (const ad of subPeriods(md.lord, md.startJd, md.endJd, 'AD', md.lord)) {
      if (ad.endJd <= fromJd || ad.startJd >= toJd) continue;
      out.push(ad);
      for (const pd of subPeriods(ad.lord, ad.startJd, ad.endJd, 'PD', `${md.lord}/${ad.lord}`)) {
        if (pd.endJd <= fromJd || pd.startJd >= toJd) continue;
        out.push(pd);
      }
    }
  }
  return out;
}
export function dashaAt(moonLon: number, birthJd: number, jd: number): { md: Planet; ad: Planet; pd: Planet; mdEndJd: number; adEndJd: number; pdEndJd: number } {
  const ps = dashaPeriodsBetween(moonLon, birthJd, jd, jd + 1e-6);
  const md = ps.find((p) => p.level === 'MD');
  const ad = ps.find((p) => p.level === 'AD');
  const pd = ps.find((p) => p.level === 'PD');
  if (!md || !ad || !pd) throw new Error('dasha lookup failed');
  return { md: md.lord, ad: ad.lord, pd: pd.lord, mdEndJd: md.endJd, adEndJd: ad.endJd, pdEndJd: pd.endJd };
}

// ---------- Chart ----------
export interface Place { lat: number; lon: number; tz: string; label?: string }
export interface ChartPlanet extends PointInfo { name: Planet; speed: number; retrograde: boolean; house: number; ownedHouses: number[]; signifies: number[] }
export interface ChartCusp extends PointInfo { house: number; subLordSignifies: number[] }
export interface Chart {
  meta: { system: AyanamsaSystem; ayanamsaDeg: number; houseSystem: 'Placidus'; jdUt: number; utcISO: string; localISO: string; tz: string; offsetMinutes: number; place: Place; timeKnown: boolean };
  lagna: PointInfo; moon: PointInfo; sun: PointInfo;
  planets: ChartPlanet[]; cusps: ChartCusp[];
  houseSignificators: Record<number, { a: Planet[]; b: Planet[]; c: Planet[]; d: Planet[]; all: Planet[] }>;
  dasha: { birthLord: Planet; balanceYears: number; current: { md: Planet; ad: Planet; pd: Planet; mdEndsISO: string; adEndsISO: string; pdEndsISO: string } };
  windows: { lagnaSign: { fromISO: string; toISO: string } | null; moonSign: { fromISO: string; toISO: string }; moonNakshatra: { fromISO: string; toISO: string } };
  warnings: string[];
}

function houseOf(lon: number, cusps: number[]): number {
  for (let i = 1; i <= 12; i++) {
    const a = cusps[i];
    const b = cusps[i === 12 ? 1 : i + 1];
    const span = norm360(b - a);
    if (norm360(lon - a) < span - EPS) return i;
  }
  return 12;
}

/** Time window (UTC JDs) around jd during which keyFn(jd) stays the same. Searches up to maxHours each way. */
function stableWindow(jd: number, keyFn: (j: number) => number, maxHours: number, stepMinutes: number): { from: number; to: number; fromCapped: boolean; toCapped: boolean } {
  const key = keyFn(jd);
  const step = stepMinutes / 1440;
  const edge = (dir: 1 | -1): { t: number; capped: boolean } => {
    let inside = jd;
    let probe = jd;
    const limit = jd + dir * (maxHours / 24);
    while (dir > 0 ? probe < limit : probe > limit) {
      probe = inside + dir * step;
      if (keyFn(probe) !== key) {
        let lo = inside, hi = probe; // lo inside, hi outside
        for (let k = 0; k < 40; k++) {
          const mid = (lo + hi) / 2;
          if (keyFn(mid) === key) lo = mid; else hi = mid;
        }
        return { t: dir > 0 ? hi : lo, capped: false };
      }
      inside = probe;
    }
    return { t: limit, capped: true };
  };
  const f = edge(-1), t = edge(1);
  return { from: f.t, to: t.t, fromCapped: f.capped, toCapped: t.capped };
}

export interface BirthInput { date: string; time?: string | null; place: Place }

export async function computeChart(input: BirthInput, opts: { system?: AyanamsaSystem; asOfISO?: string } = {}): Promise<Chart> {
  const swe = await getSwe();
  const system: AyanamsaSystem = opts.system ?? 'KP';
  const timeKnown = !!input.time;
  const t = localToUtc({ date: input.date, time: input.time || '12:00', tz: input.place.tz });
  const jd = jdFromUtc(swe, t.utc);
  const { lat, lon } = input.place;
  const h = siderealHouses(swe, jd, lat, lon, system);
  const planetsRaw = PLANETS.map((p) => ({ name: p, ...planetLon(swe, jd, p, system) }));
  const occupants: Record<number, Planet[]> = {};
  for (let i = 1; i <= 12; i++) occupants[i] = [];
  const pl: ChartPlanet[] = planetsRaw.map((p) => {
    const info = describeLongitude(p.lon);
    const house = houseOf(p.lon, h.cusps);
    occupants[house].push(p.name);
    return { ...info, name: p.name, speed: p.speed, retrograde: p.name === 'Rahu' || p.name === 'Ketu' ? true : p.speed < 0, house, ownedHouses: [], signifies: [] };
  });
  const cuspInfo = h.cusps.slice(1).map((c, i) => ({ house: i + 1, ...describeLongitude(c) }));
  const owner = (house: number): Planet => cuspInfo[house - 1].signLord;
  for (const p of pl) p.ownedHouses = cuspInfo.filter((c) => c.signLord === p.name).map((c) => c.house);
  const byName = (n: Planet): ChartPlanet => pl.find((x) => x.name === n) as ChartPlanet;
  // KP planet significations: star lord's occupied+owned houses, own occupied house, own owned houses; nodes also act for sign lord.
  const signifiesOf = (n: Planet): number[] => {
    const p = byName(n);
    const sl = byName(p.starLord);
    const set = new Set<number>([sl.house, ...sl.ownedHouses, p.house, ...p.ownedHouses]);
    if (n === 'Rahu' || n === 'Ketu') {
      const lord = byName(p.signLord);
      set.add(lord.house);
      lord.ownedHouses.forEach((x) => set.add(x));
    }
    return [...set].sort((a, b) => a - b);
  };
  for (const p of pl) p.signifies = signifiesOf(p.name);
  const houseSignificators: Chart['houseSignificators'] = {};
  for (let i = 1; i <= 12; i++) {
    const b = occupants[i];
    const a = pl.filter((p) => b.includes(p.starLord)).map((p) => p.name);
    const d = [owner(i)];
    const c = pl.filter((p) => p.starLord === owner(i)).map((p) => p.name);
    const all = [...new Set([...a, ...b, ...c, ...d])];
    houseSignificators[i] = { a, b, c, d, all };
  }
  const cusps: ChartCusp[] = cuspInfo.map((c) => ({ ...c, subLordSignifies: signifiesOf(c.subLord) }));
  const moon = byName('Moon');
  const asOfJd = opts.asOfISO ? jdFromUtc(swe, DateTime.fromISO(opts.asOfISO, { zone: 'utc' })) : jdFromUtc(swe, DateTime.utc());
  const ds = dashaStart(moon.lon, jd);
  const cur = dashaAt(moon.lon, jd, asOfJd);
  const tz = input.place.tz;
  const iso = (j: number): string => jdToLocalISO(j, tz);
  // Stability windows (how much the birth time could change without changing the sign/nakshatra)
  const lagnaKey = (j: number): number => Math.floor(siderealHouses(swe, j, lat, lon, system).asc / 30 + EPS);
  const moonSignKey = (j: number): number => Math.floor(planetLon(swe, j, 'Moon', system).lon / 30 + EPS);
  const moonNakKey = (j: number): number => Math.floor(planetLon(swe, j, 'Moon', system).lon / NAK_SPAN + EPS);
  const lw = timeKnown ? stableWindow(jd, lagnaKey, 4, 2) : null;
  const mw = stableWindow(jd, moonSignKey, 72, 30);
  const nw = stableWindow(jd, moonNakKey, 36, 15);
  const warnings: string[] = [];
  const lagna = describeLongitude(h.asc);
  if (timeKnown && lw) {
    const minsBefore = (jd - lw.from) * 1440, minsAfter = (lw.to - jd) * 1440;
    if (minsBefore < 10 || minsAfter < 10) warnings.push(`LAGNA_NEAR_CHANGE: Lagna ${lagna.signVedic} holds only from ${iso(lw.from)} to ${iso(lw.to)}. A birth-time error of a few minutes changes the Lagna.`);
  } else {
    warnings.push('TIME_UNKNOWN: Birth time not given; Lagna, houses and cusp sub lords are not reliable. Use Moon-based (Chandra) analysis only.');
  }
  const moonInfo = describeLongitude(moon.lon);
  if (!timeKnown) {
    const day0 = jdFromUtc(swe, localToUtc({ date: input.date, time: '00:00', tz }).utc);
    const day1 = day0 + 1 - 1 / 86400;
    if (moonSignKey(day0) !== moonSignKey(day1)) warnings.push('MOON_SIGN_CHANGES_THIS_DAY: Moon changes sign on this date; Rashi is uncertain without birth time.');
    if (moonNakKey(day0) !== moonNakKey(day1)) warnings.push('MOON_NAKSHATRA_CHANGES_THIS_DAY: Moon changes nakshatra on this date; nakshatra is uncertain without birth time.');
  }
  return {
    meta: { system, ayanamsaDeg: ayanamsaValue(swe, jd, system), houseSystem: 'Placidus', jdUt: jd, utcISO: t.utc.toISO({ suppressMilliseconds: true }) ?? '', localISO: t.local.toISO({ suppressMilliseconds: true }) ?? '', tz, offsetMinutes: t.offsetMinutes, place: input.place, timeKnown },
    lagna, moon: moonInfo, sun: describeLongitude(byName('Sun').lon),
    planets: pl, cusps, houseSignificators,
    dasha: { birthLord: ds.firstLord, balanceYears: ds.balanceYears, current: { md: cur.md, ad: cur.ad, pd: cur.pd, mdEndsISO: iso(cur.mdEndJd), adEndsISO: iso(cur.adEndJd), pdEndsISO: iso(cur.pdEndJd) } },
    windows: { lagnaSign: lw ? { fromISO: iso(lw.from), toISO: iso(lw.to) } : null, moonSign: { fromISO: iso(mw.from), toISO: iso(mw.to) }, moonNakshatra: { fromISO: iso(nw.from), toISO: iso(nw.to) } },
    warnings,
  };
}

// ---------- Partner with date of birth only ----------
export const TIME_BUCKETS: Record<string, [string, string]> = {
  late_night: ['00:00', '04:00'], early_morning: ['04:00', '08:00'], morning: ['08:00', '12:00'],
  afternoon: ['12:00', '16:00'], evening: ['16:00', '20:00'], night: ['20:00', '23:59:59'], unknown: ['00:00', '23:59:59'],
};
export interface MoonSegment { nakshatraIndex: number; nakshatra: string; pada: number; signIndex: number; signVedic: string; fromISO: string; toISO: string; share: number; midLon: number }
/** Moon's possible positions for someone born on `date` in timezone `tz` within an optional local time window. Place does not matter for the Moon (only the time zone). */
export async function moonRange(date: string, tz: string, bucket: keyof typeof TIME_BUCKETS = 'unknown', system: AyanamsaSystem = 'KP'): Promise<{ segments: MoonSegment[]; rashiCertain: boolean; nakshatraCertain: boolean; mostLikely: MoonSegment }> {
  const swe = await getSwe();
  const [from, to] = TIME_BUCKETS[bucket] ?? TIME_BUCKETS.unknown;
  const j0 = jdFromUtc(swe, localToUtc({ date, time: from, tz }).utc);
  const j1 = jdFromUtc(swe, localToUtc({ date, time: to, tz }).utc);
  const keyOf = (j: number): number => { const l = planetLon(swe, j, 'Moon', system).lon; return Math.floor(l / (NAK_SPAN / 4) + EPS); }; // pada index 0..107
  const segs: MoonSegment[] = [];
  let s = j0;
  while (s < j1 - 1e-7) {
    const k = keyOf(s);
    let e = Math.min(j1, s + 1 / 24);
    while (e < j1 && keyOf(e) === k) e = Math.min(j1, e + 1 / 24);
    if (keyOf(e) !== k) { let lo = s, hi = e; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (keyOf(m) === k) lo = m; else hi = m; } e = hi; }
    const mid = planetLon(swe, (s + e) / 2, 'Moon', system).lon;
    const info = describeLongitude(mid);
    segs.push({ nakshatraIndex: info.nakshatraIndex, nakshatra: info.nakshatra, pada: info.pada, signIndex: info.signIndex, signVedic: info.signVedic, fromISO: jdToLocalISO(s, tz), toISO: jdToLocalISO(e, tz), share: (e - s) / (j1 - j0), midLon: mid });
    s = e;
  }
  const rashiCertain = new Set(segs.map((x) => x.signIndex)).size === 1;
  const nakshatraCertain = new Set(segs.map((x) => x.nakshatraIndex)).size === 1;
  const mostLikely = [...segs].sort((a, b) => b.share - a.share)[0];
  return { segments: segs, rashiCertain, nakshatraCertain, mostLikely };
}
