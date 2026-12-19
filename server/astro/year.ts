// server/astro/year.ts
// Varshphal / Year-ahead data: Varsha Pravesh (sidereal solar return), Varsha Lagna, Muntha,
// calendar-year transits of Jupiter/Saturn/Rahu/Ketu and the Vimshottari periods running in the year.
import {
  type AyanamsaSystem, type Chart, type Planet, angDiff, dashaPeriodsBetween, describeLongitude, getSwe, jdFromUtc,
  jdToLocalISO, localToUtc, planetLon, siderealHouses, NAK_SPAN, type PointInfo,
} from './core.js';

export interface Ingress { planet: Planet; jd: number; dateISO: string; fromSign: string; toSign: string; retrograde: boolean; houseFromMoon: number; houseFromLagna: number | null }
export interface YearData {
  year: number;
  varshaPravesh: { dateISO: string; varshaLagna: PointInfo | null; munthaSign: string; munthaHouseFromVarshaLagna: number | null; ageCompleted: number };
  startPositions: { planet: Planet; sign: string; houseFromMoon: number; houseFromLagna: number | null; retrograde: boolean }[];
  ingresses: Ingress[];
  saturnFromMoon: { phase: 'sade_sati_rising' | 'sade_sati_peak' | 'sade_sati_setting' | 'ashtama' | 'kantaka' | 'none'; note: string }[];
  periods: { level: 'MD' | 'AD' | 'PD'; lord: Planet; parent?: string; startISO: string; endISO: string; lordSignifies: number[] }[];
  months: { month: string; md: Planet; ad: Planet; pd: Planet; jupiterSign: string; saturnSign: string }[];
}

const SLOW: Planet[] = ['Jupiter', 'Saturn', 'Rahu', 'Ketu'];

export async function yearAhead(chart: Chart, year: number, place?: { lat: number; lon: number; tz: string }): Promise<YearData> {
  const swe = await getSwe();
  const system: AyanamsaSystem = chart.meta.system;
  const tz = chart.meta.tz;
  const birthJd = chart.meta.jdUt;
  const natalSun = chart.sun.lon;
  const moonSign = chart.moon.signIndex;
  const lagnaSign = chart.meta.timeKnown ? chart.lagna.signIndex : null;
  const hFrom = (signIdx: number, ref: number): number => ((signIdx - ref + 12) % 12) + 1;

  // Varsha Pravesh: Sun returns to natal sidereal longitude near the birthday in `year`
  const birthLocal = chart.meta.localISO.slice(5, 10); // MM-DD
  const approx = jdFromUtc(swe, localToUtc({ date: `${year}-${birthLocal === '02-29' ? '02-28' : birthLocal}`, time: '12:00', tz }).utc);
  const f = (j: number): number => angDiff(planetLon(swe, j, 'Sun', system).lon, natalSun);
  let lo = approx - 4, hi = approx + 4;
  if (f(lo) > 0 || f(hi) < 0) { lo = approx - 8; hi = approx + 8; }
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
  const vpJd = (lo + hi) / 2;
  const p = place ?? chart.meta.place;
  const vLagna = chart.meta.timeKnown ? describeLongitude(siderealHouses(swe, vpJd, p.lat, p.lon, system).asc) : null;
  const birthYear = Number(chart.meta.localISO.slice(0, 4));
  const ageCompleted = year - birthYear;
  const natalLagnaSign = chart.lagna.signIndex;
  const munthaSignIdx = (natalLagnaSign + ageCompleted) % 12;
  const munthaSign = describeLongitude(munthaSignIdx * 30 + 1).signVedic;

  // Calendar-year transits
  const jStart = jdFromUtc(swe, localToUtc({ date: `${year}-01-01`, time: '00:00', tz }).utc);
  const jEnd = jdFromUtc(swe, localToUtc({ date: `${year + 1}-01-01`, time: '00:00', tz }).utc);
  const signOf = (pl: Planet, j: number): number => Math.floor(planetLon(swe, j, pl, system).lon / 30);
  const startPositions = SLOW.map((pl) => {
    const pos = planetLon(swe, jStart, pl, system);
    const s = Math.floor(pos.lon / 30);
    return { planet: pl, sign: describeLongitude(pos.lon).signVedic, houseFromMoon: hFrom(s, moonSign), houseFromLagna: lagnaSign === null ? null : hFrom(s, lagnaSign), retrograde: pl === 'Rahu' || pl === 'Ketu' ? true : pos.speed < 0 };
  });
  const ingresses: Ingress[] = [];
  for (const pl of SLOW) {
    let prev = signOf(pl, jStart);
    for (let j = jStart + 1; j <= jEnd; j += 1) {
      const cur = signOf(pl, j);
      if (cur !== prev) {
        let a = j - 1, b = j;
        for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (signOf(pl, m) === prev) a = m; else b = m; }
        const sp = planetLon(swe, b, pl, system).speed;
        ingresses.push({ planet: pl, jd: b, dateISO: jdToLocalISO(b, tz), fromSign: describeLongitude(prev * 30 + 1).signVedic, toSign: describeLongitude(cur * 30 + 1).signVedic, retrograde: pl === 'Rahu' || pl === 'Ketu' ? true : sp < 0, houseFromMoon: hFrom(cur, moonSign), houseFromLagna: lagnaSign === null ? null : hFrom(cur, lagnaSign) });
        prev = cur;
      }
    }
  }
  ingresses.sort((x, y) => x.jd - y.jd);
  // Saturn relative to natal Moon (stated neutrally in the report)
  const satPhases = new Map<string, { phase: YearData['saturnFromMoon'][number]['phase']; note: string }>();
  for (const j of [jStart, ...ingresses.filter((i) => i.planet === 'Saturn').map((i) => i.jd + 0.01)]) {
    const h = hFrom(signOf('Saturn', j), moonSign);
    const phase = h === 12 ? 'sade_sati_rising' : h === 1 ? 'sade_sati_peak' : h === 2 ? 'sade_sati_setting' : h === 8 ? 'ashtama' : h === 4 ? 'kantaka' : 'none';
    satPhases.set(phase, { phase, note: `Saturn in house ${h} from natal Moon from ${jdToLocalISO(j, tz).slice(0, 10)}` });
  }

  const periods = dashaPeriodsBetween(chart.moon.lon, birthJd, jStart, jEnd).map((pp) => ({
    level: pp.level, lord: pp.lord, parent: pp.parent, startISO: jdToLocalISO(pp.startJd, tz), endISO: jdToLocalISO(pp.endJd, tz),
    lordSignifies: chart.planets.find((x) => x.name === pp.lord)?.signifies ?? [],
  }));
  const months: YearData['months'] = [];
  for (let m = 1; m <= 12; m++) {
    const j = jdFromUtc(swe, localToUtc({ date: `${year}-${String(m).padStart(2, '0')}-15`, time: '12:00', tz }).utc);
    const ps = dashaPeriodsBetween(chart.moon.lon, birthJd, j, j + 1e-6);
    const get = (lvl: 'MD' | 'AD' | 'PD'): Planet => (ps.find((x) => x.level === lvl)?.lord ?? 'Sun');
    months.push({ month: `${year}-${String(m).padStart(2, '0')}`, md: get('MD'), ad: get('AD'), pd: get('PD'), jupiterSign: describeLongitude(planetLon(swe, j, 'Jupiter', system).lon).signVedic, saturnSign: describeLongitude(planetLon(swe, j, 'Saturn', system).lon).signVedic });
  }
  void NAK_SPAN;
  return {
    year,
    varshaPravesh: { dateISO: jdToLocalISO(vpJd, tz), varshaLagna: vLagna, munthaSign, munthaHouseFromVarshaLagna: vLagna ? hFrom(munthaSignIdx, vLagna.signIndex) : null, ageCompleted },
    startPositions, ingresses, saturnFromMoon: [...satPhases.values()], periods, months,
  };
}
