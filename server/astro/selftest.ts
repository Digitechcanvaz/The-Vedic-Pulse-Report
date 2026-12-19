// server/astro/selftest.ts — run with: npm run selftest   (must print "ALL ASTRO TESTS PASSED")
// Expected values were produced independently with the Swiss Ephemeris C library (pyswisseph), KP ayanamsa, Placidus.
import { computeChart, moonRange, describeLongitude } from './core.js';
import { ashtakoot } from './matching.js';
import { dailyPanchang, findMuhurats } from './muhurat.js';
import { yearAhead } from './year.js';
import { searchPlaces } from './places.js';

let failures = 0;
function check(name: string, cond: boolean, got?: unknown): void {
  if (cond) console.log(`  ok   ${name}`);
  else { failures++; console.error(`  FAIL ${name} -> got ${JSON.stringify(got)}`); }
}

export async function runSelfTest(): Promise<{ passed: boolean; failures: number }> {
  failures = 0;
  console.log('KP chart 1: 12 Dec 1995, 13:00, Mumbai');
  const c1 = await computeChart({ date: '1995-12-12', time: '13:00', place: { lat: 19.076, lon: 72.8777, tz: 'Asia/Kolkata' } }, { asOfISO: '2026-12-18T12:00:00Z' });
  check('lagna Meena 1°03\'21"', c1.lagna.signVedic === 'Meena' && c1.lagna.dms === '1°03\'21"', c1.lagna);
  check('lagna Purva Bhadrapada pada 4, star Jupiter, sub Mars', c1.lagna.nakshatra === 'Purva Bhadrapada' && c1.lagna.pada === 4 && c1.lagna.starLord === 'Jupiter' && c1.lagna.subLord === 'Mars', c1.lagna);
  check('moon Karka 23°14\'35" Ashlesha 2, star Mercury, sub Moon', c1.moon.signVedic === 'Karka' && c1.moon.dms === '23°14\'35"' && c1.moon.nakshatra === 'Ashlesha' && c1.moon.pada === 2 && c1.moon.starLord === 'Mercury' && c1.moon.subLord === 'Moon', c1.moon);
  check('sun Vrishchika 26°04\'58"', c1.sun.signVedic === 'Vrishchika' && c1.sun.dms === '26°04\'58"', c1.sun);
  check('KP ayanamsa 23.7036', Math.abs(c1.meta.ayanamsaDeg - 23.7036) < 0.0005, c1.meta.ayanamsaDeg);
  check('lagna window starts 12:56:42', c1.windows.lagnaSign?.fromISO.startsWith('1995-12-12T12:56:4') === true, c1.windows.lagnaSign);
  check('lagna-near-change warning', c1.warnings.some((w) => w.startsWith('LAGNA_NEAR_CHANGE')), c1.warnings);
  check('dasha at birth Mercury, balance 8.61y', c1.dasha.birthLord === 'Mercury' && Math.abs(c1.dasha.balanceYears - 8.615) < 0.01, c1.dasha);
  check('dasha on 2026-12-18 Venus/Saturn/Rahu', c1.dasha.current.md === 'Venus' && c1.dasha.current.ad === 'Saturn' && c1.dasha.current.pd === 'Rahu', c1.dasha.current);
  check('7th cusp Kanya, sub Rahu', c1.cusps[6].signVedic === 'Kanya' && c1.cusps[6].subLord === 'Rahu', c1.cusps[6]);

  console.log('KP chart 2: 4 Jul 1988, 06:45, New York (daylight saving time)');
  const c2 = await computeChart({ date: '1988-07-04', time: '06:45', place: { lat: 40.7128, lon: -74.006, tz: 'America/New_York' } });
  check('UTC 10:45', c2.meta.utcISO.startsWith('1988-07-04T10:45:00'), c2.meta.utcISO);
  check('lagna Karka 3°19\'08" Jupiter/Rahu', c2.lagna.signVedic === 'Karka' && c2.lagna.dms === '3°19\'08"' && c2.lagna.starLord === 'Jupiter' && c2.lagna.subLord === 'Rahu', c2.lagna);
  check('moon Kumbha 22°12\'38" PBh 1 Jupiter/Saturn', c2.moon.signVedic === 'Kumbha' && c2.moon.dms === '22°12\'38"' && c2.moon.pada === 1 && c2.moon.subLord === 'Saturn', c2.moon);

  console.log('KP chart 3: 28 Feb 2001, 23:50, Delhi');
  const c3 = await computeChart({ date: '2001-02-28', time: '23:50', place: { lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' } });
  check('lagna Tula 28°58\'42" Jupiter/Sun', c3.lagna.signVedic === 'Tula' && c3.lagna.dms === '28°58\'42"' && c3.lagna.subLord === 'Sun', c3.lagna);
  check('moon Mesha 18°05\'12" Bharani 2 Venus/Mars', c3.moon.signVedic === 'Mesha' && c3.moon.dms === '18°05\'12"' && c3.moon.nakshatra === 'Bharani' && c3.moon.subLord === 'Mars', c3.moon);

  console.log('Partner with date of birth only: 21 Mar 1998, India');
  const mr = await moonRange('1998-03-21', 'Asia/Kolkata');
  check('rashi not certain (Vrishchika -> Dhanu at 00:24)', !mr.rashiCertain && mr.segments[0].signVedic === 'Vrishchika' && mr.segments[1].fromISO.startsWith('1998-03-21T00:24:5'), mr.segments.slice(0, 2));
  check('most likely Mula', mr.mostLikely.nakshatra === 'Mula', mr.mostLikely);
  const mrM = await moonRange('1998-03-21', 'Asia/Kolkata', 'morning');
  check('morning bucket -> Dhanu certain', mrM.rashiCertain && mrM.segments.every((s) => s.signVedic === 'Dhanu'), mrM.segments);

  console.log('Ashtakoot');
  let zeroTara = 0;
  for (let a = 0; a < 27; a++) for (let b = 0; b < 27; b++) { const r = ashtakoot(a * (360 / 27) + 1, b * (360 / 27) + 1); if (r.kootas[2].score === 0) zeroTara++; }
  check('no pair scores 0 in Tara', zeroTara === 0, zeroTara);
  const same = ashtakoot(c1.moon.lon, c1.moon.lon);
  check('same nakshatra -> Nadi dosha, 0 of 8', same.nadiDosha && same.kootas[7].score === 0, same);
  const ex = ashtakoot(c1.moon.lon, c3.moon.lon); // boy Ashlesha/Karka, girl Bharani/Mesha
  check('example total is 24.5 of 36 (hand-checked koota by koota)', ex.total === 24.5 && ex.kootas[5].score === 0, ex);

  console.log('Panchang (Lahiri), Kolkata');
  const p = await dailyPanchang('2027-01-15', 22.5726, 88.3639, 'Asia/Kolkata');
  check('15 Jan 2027: Shukla Saptami, Revati, Friday', p.atSunrise.paksha === 'Shukla' && p.atSunrise.tithiName === 'Saptami' && p.atSunrise.nakshatra === 'Revati' && p.weekday === 'Friday', p);
  const p2 = await dailyPanchang('2027-01-03', 22.5726, 88.3639, 'Asia/Kolkata');
  check('3 Jan 2027: Krishna Ekadashi (Saphala)', p2.atSunrise.paksha === 'Krishna' && p2.atSunrise.tithiName === 'Ekadashi', p2.atSunrise);
  const m = await findMuhurats({ event: 'marriage', fromDate: '2027-01-01', toDate: '2027-01-31', lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata', maxResults: 10 });
  check('no marriage muhurat before Kharmas ends (14 Jan)', m.windows.every((w) => w.date >= '2027-01-15'), m.windows.map((w) => w.date));
  check('15 Jan 2027 is a marriage date', m.windows.some((w) => w.date === '2027-01-15'), m.windows.map((w) => w.date));

  console.log('Year ahead 2027 (chart 1)');
  const y = await yearAhead(c1, 2027);
  check('varsha pravesh on 12 Dec 2027', y.varshaPravesh.dateISO.startsWith('2027-12-1'), y.varshaPravesh);
  check('periods cover the year', y.periods.some((x) => x.level === 'AD') && y.months.length === 12, y.months[0]);

  console.log('Places');
  check('Howrah found', searchPlaces('howrah', 3).some((x) => x.state === 'West Bengal'), searchPlaces('howrah', 3));
  check('describeLongitude 0° = Ashwini Ketu/Ketu', describeLongitude(0).starLord === 'Ketu' && describeLongitude(0).subLord === 'Ketu', describeLongitude(0));

  console.log(failures === 0 ? 'ALL ASTRO TESTS PASSED' : `${failures} ASTRO TEST(S) FAILED`);
  return { passed: failures === 0, failures };
}

if (process.argv[1] && /selftest\.(ts|js)$/.test(process.argv[1])) {
  runSelfTest().then((r) => process.exit(r.passed ? 0 : 1)).catch((e) => { console.error(e); process.exit(1); });
}
