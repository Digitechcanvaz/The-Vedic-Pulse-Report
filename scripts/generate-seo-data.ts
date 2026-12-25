// scripts/generate-seo-data.ts
// Generates accurate 2027 Muhurat & Panchang SEO datasets for New Delhi
// directly from our Swiss Ephemeris engine in server/astro/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DateTime } from 'luxon';
import {
  LUNAR_MONTHS,
  dailyPanchang,
  findMuhurats,
  type MuhuratEvent,
  type MuhuratWindow,
} from '../server/astro/muhurat.js';
import { angDiff, getSwe, jdFromUtc, localToUtc, planetLon } from '../server/astro/core.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'src/data/seo');

const DELHI = { lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata', label: 'New Delhi' };
const YEAR = 2027;
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const EVENT_META: Record<MuhuratEvent, { file: string; slug: string; label: string }> = {
  griha_pravesh: { file: 'griha-pravesh-2027.json', slug: '/griha-pravesh-muhurat-2027', label: 'Griha Pravesh Muhurat 2027' },
  vehicle: { file: 'vehicle-2027.json', slug: '/gaadi-kharidne-ka-shubh-muhurat-2027', label: 'Gaadi Kharidne ka Shubh Muhurat 2027' },
  business: { file: 'business-2027.json', slug: '/business-shuru-karne-ka-muhurat-2027', label: 'Business Shuru Karne ka Muhurat 2027' },
  marriage: { file: 'marriage-2027.json', slug: '/shaadi-muhurat-2027', label: 'Shaadi Muhurat 2027' },
  engagement: { file: 'engagement-2027.json', slug: '/sagai-engagement-muhurat-2027', label: 'Sagai & Engagement Muhurat 2027' },
};

function fmtTime(iso: string): string {
  return DateTime.fromISO(iso, { zone: DELHI.tz }).toFormat('h:mm a');
}

function fmtDateShort(iso: string): string {
  return DateTime.fromISO(iso, { zone: DELHI.tz }).toFormat('d LLL yyyy');
}

function makeNoteEn(w: MuhuratWindow, event: MuhuratEvent): string {
  const hrs = (w.minutes / 60).toFixed(1).replace(/\.0$/, '');
  const pakshaNote = w.paksha === 'Shukla' ? 'Shukla Paksha' : 'Krishna Paksha';
  const yogaNote = w.yoga ? `${w.yoga} yoga` : '';
  const eventTag: Record<MuhuratEvent, string> = {
    griha_pravesh: 'good for griha pravesh',
    vehicle: 'good for buying a vehicle',
    business: 'good for a business opening',
    marriage: 'passes the vivah panchang checks',
    engagement: 'good for an engagement or roka',
  };
  return `${pakshaNote}, ${yogaNote}, window of about ${hrs} hours (${eventTag[event]}).`;
}

function makeNote(w: MuhuratWindow, event: MuhuratEvent): string {
  const hrs = (w.minutes / 60).toFixed(1).replace(/\.0$/, '');
  const pakshaNote = w.paksha === 'Shukla' ? 'Shukla Paksha' : 'Krishna Paksha';
  const yogaNote = w.yoga ? `${w.yoga} yoga` : '';
  const eventTag: Record<MuhuratEvent, string> = {
    griha_pravesh: 'Griha Pravesh ke liye shubh',
    vehicle: 'Gaadi kharidne ke liye uttam',
    business: 'Business shuruat ke liye anukool',
    marriage: 'Vivah panchang-shuddhi',
    engagement: 'Sagai/Roka ke liye shubh',
  };
  return `${pakshaNote}, ${yogaNote}, lagbhag ${hrs} ghante ka window (${eventTag[event]}).`;
}

interface RangeItem {
  type: 'kharmas' | 'chaturmas' | 'guru_asta' | 'shukra_asta' | 'adhik_maas';
  title: string;
  fromDate: string;
  toDate: string;
  fromLabel: string;
  toLabel: string;
  days: number;
  note: string;
  titleEn: string;
  noteEn: string;
}

function pushRange(
  list: RangeItem[],
  type: RangeItem['type'],
  title: string,
  date: string,
  noteEn: string,
  note: string,
  titleHn = title,
) {
  const last = [...list].reverse().find((b) => b.type === type);
  const nextExpected = last ? (DateTime.fromISO(last.toDate).plus({ days: 1 }).toISODate() as string) : '';
  if (last && (last.toDate === date || nextExpected === date)) {
    last.toDate = date;
    last.toLabel = fmtDateShort(date);
    last.days = Math.floor(DateTime.fromISO(last.toDate).diff(DateTime.fromISO(last.fromDate), 'days').days) + 1;
  } else {
    list.push({
      type,
      title: titleHn,
      titleEn: title,
      fromDate: date,
      toDate: date,
      fromLabel: fmtDateShort(date),
      toLabel: fmtDateShort(date),
      days: 1,
      note,
      noteEn,
    });
  }
}

async function generateBlockedPeriods(updatedOn: string) {
  const swe = await getSwe();
  const periods: RangeItem[] = [];
  const start = DateTime.fromObject({ year: YEAR, month: 1, day: 1 }, { zone: DELHI.tz });

  for (let d = 0; d < 365; d++) {
    const dt = start.plus({ days: d });
    const date = dt.toISODate() as string;
    const p = await dailyPanchang(date, DELHI.lat, DELHI.lon, DELHI.tz);

    // Sun sign index at sunrise (Lahiri): 8 = Dhanu, 11 = Meena
    if (p.atSunrise.sunSignIndex === 8 || p.atSunrise.sunSignIndex === 11) {
      const signName = p.atSunrise.sunSignIndex === 8 ? 'Dhanu' : 'Meena';
      pushRange(
        periods,
        'kharmas',
        `Kharmas (Sun in ${signName})`,
        date,
        'Weddings, engagements, griha pravesh and new business openings are avoided in this period.',
        'Is period mein shaadi, sagai, griha pravesh aur naya business shuru karna taala jaata hai.',
      );
    }

    // Adhik Maas (extra lunar month with no solar sankranti)
    if (p.adhikMaas) {
      pushRange(
        periods,
        'adhik_maas',
        `Adhik Maas (${p.lunarMonth})`,
        date,
        'Adhik Maas (Malmaas/Purushottam Maas) is considered good for religious work, but not for weddings or griha pravesh.',
        'Adhik Maas (Malmaas/Purushottam Maas) dharmik kaam ke liye shubh mana jaata hai, par shaadi aur griha pravesh ke liye nahi.',
      );
    }

    // Chaturmas: Ashadha Shukla Ekadashi (Devshayani) to Kartika Shukla Ekadashi (Devutthana), non-adhik
    const lmIdx = LUNAR_MONTHS.indexOf(p.lunarMonth);
    const inChaturmas =
      (lmIdx === 3 && !p.adhikMaas && p.atSunrise.tithi >= 11) ||
      [4, 5, 6].includes(lmIdx) ||
      (lmIdx === 7 && p.atSunrise.tithi <= 11);
    if (inChaturmas) {
      pushRange(
        periods,
        'chaturmas',
        'Chaturmas (Devshayani to Devutthana Ekadashi)',
        date,
        'Ceremonies such as weddings, engagements and griha pravesh are not held during this time.',
        'Is dauran vivah, sagai aur griha pravesh jaise manglik sanskar nahi kiye jaate.',
        'Chaturmas (Devshayani se Devutthana Ekadashi)',
      );
    }

    // Guru Asta & Shukra Asta at sunrise (same rules as server/astro/muhurat.ts)
    const srUtc = localToUtc({ date, time: DateTime.fromISO(p.sunriseISO, { zone: DELHI.tz }).toFormat('HH:mm'), tz: DELHI.tz }).utc;
    const srJd = jdFromUtc(swe, srUtc);
    const sunL = planetLon(swe, srJd, 'Sun', 'LAHIRI').lon;
    const jupL = planetLon(swe, srJd, 'Jupiter', 'LAHIRI').lon;
    const ven = planetLon(swe, srJd, 'Venus', 'LAHIRI');

    if (Math.abs(angDiff(jupL, sunL)) < 11) {
      pushRange(
        periods,
        'guru_asta',
        'Guru Asta (Jupiter combust)',
        date,
        'Muhurats for weddings, engagements and griha pravesh are not taken during Guru Asta.',
        'Guru Asta ke samay vivah, sagai aur griha pravesh ke shubh muhurat nahi liye jaate.',
      );
    }
    if (Math.abs(angDiff(ven.lon, sunL)) < (ven.speed < 0 ? 8 : 10)) {
      pushRange(
        periods,
        'shukra_asta',
        'Shukra Asta (Venus combust)',
        date,
        'Muhurats for weddings, engagements and griha pravesh are avoided during Shukra Asta.',
        'Shukra Asta ke dauran shaadi, sagai aur griha pravesh ke muhurat avoid kiye jaate hain.',
      );
    }
  }

  periods.sort((a, b) => a.fromDate.localeCompare(b.fromDate));

  const payload = {
    year: YEAR,
    city: DELHI.label,
    coords: { lat: DELHI.lat, lon: DELHI.lon, tz: DELHI.tz },
    ayanamsa: 'Lahiri',
    updatedOn,
    periods,
  };

  fs.writeFileSync(path.join(OUT_DIR, 'blocked-2027.json'), JSON.stringify(payload, null, 2), 'utf8');
  console.log(`[seo-data] blocked-2027.json -> ${periods.length} periods`);
}

async function generateEvent(event: MuhuratEvent, updatedOn: string) {
  const meta = EVENT_META[event];
  const months: {
    month: number;
    monthName: string;
    label: string;
    dates: {
      date: string;
      dateLabel: string;
      weekday: string;
      fromTime: string;
      toTime: string;
      windowLabel: string;
      minutes: number;
      tithi: string;
      nakshatra: string;
      yoga: string;
      paksha: string;
      note: string;
      noteEn: string;
    }[];
  }[] = [];

  let totalDates = 0;

  for (let m = 1; m <= 12; m++) {
    const start = DateTime.fromObject({ year: YEAR, month: m, day: 1 }, { zone: DELHI.tz });
    const end = start.endOf('month');
    const fromDate = start.toISODate() as string;
    const toDate = end.toISODate() as string;

    const res = await findMuhurats({
      event,
      fromDate,
      toDate,
      lat: DELHI.lat,
      lon: DELHI.lon,
      tz: DELHI.tz,
      person: null,
      maxResults: 31,
    });

    const dates = res.windows.map((w) => ({
      date: w.date,
      dateLabel: fmtDateShort(w.date),
      weekday: w.weekday,
      fromTime: fmtTime(w.fromISO),
      toTime: fmtTime(w.toISO),
      windowLabel: `${fmtTime(w.fromISO)} – ${fmtTime(w.toISO)}`,
      minutes: w.minutes,
      tithi: w.tithi,
      nakshatra: w.nakshatra,
      yoga: w.yoga,
      paksha: w.paksha,
      note: makeNote(w, event),
      noteEn: makeNoteEn(w, event),
    }));

    totalDates += dates.length;
    months.push({
      month: m,
      monthName: MONTH_NAMES[m - 1],
      label: `${MONTH_NAMES[m - 1]} ${YEAR}`,
      dates,
    });
  }

  const payload = {
    event,
    slug: meta.slug,
    label: meta.label,
    year: YEAR,
    city: DELHI.label,
    coords: { lat: DELHI.lat, lon: DELHI.lon, tz: DELHI.tz },
    ayanamsa: 'Lahiri',
    updatedOn,
    totalDates,
    months,
  };

  fs.writeFileSync(path.join(OUT_DIR, meta.file), JSON.stringify(payload, null, 2), 'utf8');
  console.log(`[seo-data] ${meta.file} -> ${totalDates} dates across 12 months`);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const updatedOn = DateTime.now().setZone(DELHI.tz).toISODate() as string;
  await generateBlockedPeriods(updatedOn);
  const events: MuhuratEvent[] = ['griha_pravesh', 'vehicle', 'business', 'marriage', 'engagement'];
  for (const ev of events) {
    await generateEvent(ev, updatedOn);
  }
}

main().catch((err) => {
  console.error('[seo-data] Failed:', err);
  process.exit(1);
});
