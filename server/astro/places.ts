// server/astro/places.ts
// Offline city search (GeoNames data via the `all-the-cities` package, CC BY 4.0) + IANA time zone lookup.
// Credit "City data: GeoNames (CC BY 4.0)" in the site footer.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

export interface PlaceResult { id: string; name: string; state: string; country: string; countryCode: string; lat: number; lon: number; tz: string; population: number; label: string }

const IN_STATES: Record<string, string> = {
  '01': 'Andaman and Nicobar Islands', '02': 'Andhra Pradesh', '03': 'Assam', '05': 'Chandigarh', '06': 'Dadra and Nagar Haveli', '07': 'Delhi',
  '09': 'Gujarat', '10': 'Haryana', '11': 'Himachal Pradesh', '12': 'Jammu and Kashmir', '13': 'Kerala', '14': 'Lakshadweep', '16': 'Maharashtra',
  '17': 'Manipur', '18': 'Meghalaya', '19': 'Karnataka', '20': 'Nagaland', '21': 'Odisha', '22': 'Puducherry', '23': 'Punjab', '24': 'Rajasthan',
  '25': 'Tamil Nadu', '26': 'Tripura', '28': 'West Bengal', '29': 'Sikkim', '30': 'Arunachal Pradesh', '31': 'Mizoram', '32': 'Daman and Diu',
  '33': 'Goa', '34': 'Bihar', '35': 'Madhya Pradesh', '36': 'Uttar Pradesh', '37': 'Chhattisgarh', '38': 'Jharkhand', '39': 'Uttarakhand',
  '40': 'Telangana', '41': 'Ladakh',
};
// Common old/English names that GeoNames stores differently
const ALIASES: Record<string, string> = {
  howrah: 'haora', bombay: 'mumbai', calcutta: 'kolkata', madras: 'chennai', bangalore: 'bengaluru', poona: 'pune', gurgaon: 'gurugram',
  burdwan: 'barddhaman', bardhaman: 'barddhaman', baroda: 'vadodara', benares: 'varanasi', banaras: 'varanasi', trivandrum: 'thiruvananthapuram',
  cochin: 'cochin', kochi: 'cochin', mysuru: 'mysore', prayagraj: 'allahabad', calicut: 'kozhikode', pondicherry: 'puducherry', orissa: 'odisha',
};
const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

interface Row { id: string; name: string; key: string; alt: string; cc: string; admin: string; pop: number; lat: number; lon: number }
let rows: Row[] | null = null;
let regionNames: Intl.DisplayNames | null = null;
function load(): Row[] {
  if (rows) return rows;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cities: any[] = require('all-the-cities');
  rows = cities
    .filter((c) => c.country === 'IN' || c.population >= 15000)
    .map((c) => ({ id: String(c.cityId), name: String(c.name).normalize('NFD').replace(/[\u0300-\u036f]/g, ''), key: fold(c.name), alt: fold(c.altName || ''), cc: c.country, admin: c.adminCode, pop: c.population, lat: c.loc.coordinates[1], lon: c.loc.coordinates[0] }));
  return rows;
}
function tzFor(cc: string, lat: number, lon: number): string {
  if (cc === 'IN') return 'Asia/Kolkata';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tzlookup: any = require('tz-lookup');
  return tzlookup(lat, lon);
}
function countryName(cc: string): string {
  try { regionNames = regionNames ?? new Intl.DisplayNames(['en'], { type: 'region' }); return regionNames.of(cc) ?? cc; } catch { return cc; }
}
/** Prefix search, India first, then by population. q must be >= 2 chars. */
export function searchPlaces(qRaw: string, limit = 8): PlaceResult[] {
  let q = fold(qRaw).replace(/[^a-z0-9 \-]/g, '');
  if (q.length < 2) return [];
  if (ALIASES[q]) q = ALIASES[q];
  const all = load();
  const hits = all.filter((r) => r.key.startsWith(q) || (r.alt && r.alt.split(',').some((a) => a.trim().startsWith(q))));
  hits.sort((a, b) => (a.cc === 'IN' ? 0 : 1) - (b.cc === 'IN' ? 0 : 1) || (a.key === q ? 0 : 1) - (b.key === q ? 0 : 1) || b.pop - a.pop);
  return hits.slice(0, limit).map((r) => {
    const state = r.cc === 'IN' ? IN_STATES[r.admin] ?? '' : '';
    const country = countryName(r.cc);
    return { id: r.id, name: r.name, state, country, countryCode: r.cc, lat: r.lat, lon: r.lon, tz: tzFor(r.cc, r.lat, r.lon), population: r.pop, label: [r.name, state, country].filter(Boolean).join(', ') };
  });
}
export function placeById(id: string): PlaceResult | null {
  const r = load().find((x) => x.id === id);
  if (!r) return null;
  const state = r.cc === 'IN' ? IN_STATES[r.admin] ?? '' : '';
  return { id: r.id, name: r.name, state, country: countryName(r.cc), countryCode: r.cc, lat: r.lat, lon: r.lon, tz: tzFor(r.cc, r.lat, r.lon), population: r.pop, label: [r.name, state, countryName(r.cc)].filter(Boolean).join(', ') };
}
