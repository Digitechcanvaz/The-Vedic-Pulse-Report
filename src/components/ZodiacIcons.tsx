import type { SVGProps } from 'react';

export type ZodiacKey =
  | 'mesha'
  | 'vrishabha'
  | 'mithuna'
  | 'karka'
  | 'simha'
  | 'kanya'
  | 'tula'
  | 'vrishchika'
  | 'dhanu'
  | 'makara'
  | 'kumbha'
  | 'meena';

export const ZODIAC_ORDER: ZodiacKey[] = [
  'mesha',
  'vrishabha',
  'mithuna',
  'karka',
  'simha',
  'kanya',
  'tula',
  'vrishchika',
  'dhanu',
  'makara',
  'kumbha',
  'meena',
];

const PATHS: Record<ZodiacKey, string> = {
  // Aries — ram horns
  mesha: 'M12 20V11C12 7.5 9.8 5 7 5C5 5 3.8 6.4 3.8 8.2M12 11C12 7.5 14.2 5 17 5C19 5 20.2 6.4 20.2 8.2',
  // Taurus — bull horns + circle
  vrishabha: 'M6 5C6 8.3 8.7 10 12 10C15.3 10 18 8.3 18 5M12 10A5.2 5.2 0 1 0 12 20.4A5.2 5.2 0 1 0 12 10Z',
  // Gemini — twin pillars
  mithuna: 'M5.5 5C9.5 6.8 14.5 6.8 18.5 5M5.5 19C9.5 17.2 14.5 17.2 18.5 19M9 6.2V17.8M15 6.2V17.8',
  // Cancer — twin spirals
  karka: 'M8 10A2.5 2.5 0 1 0 8 15A2.5 2.5 0 1 0 8 10ZM10.2 11C13 9 17.2 9.2 19.5 12M16 9A2.5 2.5 0 1 0 16 14A2.5 2.5 0 1 0 16 9ZM13.8 13C11 15 6.8 14.8 4.5 12',
  // Leo — lion tail curve
  simha: 'M7 13A2.8 2.8 0 1 0 7 18.6A2.8 2.8 0 1 0 7 13ZM9.4 14.2C10.5 9.8 12.2 5.5 15 5.5C17.4 5.5 18 7.8 16.7 10.6C15.5 13.2 14.8 16.5 16.4 18C17.4 18.9 18.8 18.5 19.4 17',
  // Virgo — M loop
  kanya: 'M4.5 7.5V16.5M4.5 9.5C4.5 7.2 8.2 7.2 8.2 9.5V16.5M8.2 9.5C8.2 7.2 12 7.2 12 9.5V16.5M12 9.5C12 7.2 15.8 7.2 15.8 9.5V16C15.8 18.2 17 19.3 18.8 19.3M15.8 11.2C18.5 9.5 20.2 11.5 18.5 14.2C17.2 16.2 14.8 17.8 12.6 19.3',
  // Libra — balanced scales
  tula: 'M4.5 18.5H19.5M4.5 14.5H8.5C8.5 11.2 10 9 12 9C14 9 15.5 11.2 15.5 14.5H19.5',
  // Scorpio — M with stinger arrow
  vrishchika: 'M4 7.5V16.5M4 9.5C4 7.2 7.8 7.2 7.8 9.5V16.5M7.8 9.5C7.8 7.2 11.6 7.2 11.6 9.5V16.5M11.6 9.5C11.6 7.2 15.4 7.2 15.4 9.5V16.5C15.4 18.2 16.8 19 18.5 17.5L20.5 15.5M17.8 15.5H20.5V18.2',
  // Sagittarius — diagonal arrow
  dhanu: 'M5.5 18.5L18.5 5.5M13 5.5H18.5V11M8 10.5L13.5 16',
  // Capricorn — sea-goat loop
  makara: 'M4.5 7.5C6.5 7.5 7.5 9 8.2 12L10 17.5L13 8.5C13.8 6.5 16.2 6.5 16.8 9C17.3 11 16 12.8 14.6 13.8C13.4 14.8 13.8 17 15.5 17.8C17.2 18.6 19.2 17.5 19.4 15.6C19.6 13.8 18 12.6 16.4 13',
  // Aquarius — twin waves
  kumbha: 'M3.8 10L6.8 7L9.8 10L12.8 7L15.8 10L18.8 7L20.4 8.6M3.8 16L6.8 13L9.8 16L12.8 13L15.8 16L18.8 13L20.4 14.6',
  // Pisces — paired arcs with bar
  meena: 'M7 4.8C10.8 8.8 10.8 15.2 7 19.2M17 4.8C13.2 8.8 13.2 15.2 17 19.2M5.5 12H18.5',
};

export interface ZodiacIconProps extends SVGProps<SVGSVGElement> {
  sign: ZodiacKey;
  size?: number | string;
}

export function ZodiacIcon({ sign, size = 24, strokeWidth = 1.6, ...props }: ZodiacIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={PATHS[sign]} />
    </svg>
  );
}

/** Return the raw SVG path string for use inside composed SVGs like the zodiac wheel. */
export function zodiacPath(sign: ZodiacKey): string {
  return PATHS[sign];
}
