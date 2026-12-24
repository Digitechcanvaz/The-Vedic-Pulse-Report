// Original card art for the tarot page: one engraved gold frame, a line emblem per Major card, and suit pips for the Minor cards.
import { useId } from 'react';
import {
  Anchor, BellRing, BookOpen, CircleDot, Crown, Feather, Flower2, Globe, Heart, HeartHandshake, Infinity as InfinityIcon, KeyRound,
  Lamp, Link2, Moon, Scale, Shield, Sparkles, Star, Sun, Sunrise, Waves, Zap, type LucideIcon,
} from 'lucide-react';
import type { TarotCardInfo } from '../lib/api';

const MAJOR_ICON: LucideIcon[] = [Feather, InfinityIcon, BookOpen, Flower2, Crown, KeyRound, HeartHandshake, Shield, Heart, Lamp, CircleDot, Scale, Anchor, Sunrise, Waves, Link2, Zap, Star, Moon, Sun, BellRing, Globe];
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
const COURT: Record<number, string> = { 1: 'A', 11: 'P', 12: 'Kn', 13: 'Q', 14: 'K' };
const TONE = { major: ['#4A1942', '#1B0B2E'], cups: ['#12414F', '#081A2B'], swords: ['#2C3566', '#0D1030'], wands: ['#6A2A1B', '#230A12'], pentacles: ['#2C4A2A', '#0C1C17'] } as const;
const GOLD = '#F2C879';

function SuitMark({ suit, x, y, s }: { suit: NonNullable<TarotCardInfo['suit']>; x: number; y: number; s: number }) {
  const p = { fill: 'none', stroke: GOLD, strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <g transform={`translate(${x - s / 2} ${y - s / 2}) scale(${s / 24})`} {...p}>
      {suit === 'cups' && <path d="M5 4h14c0 6-2.6 10-7 10S5 10 5 4zM12 14v5M8 20.500h8M8.5 7.500c1.5 1.2 5.5 1.2 7 0" />}
      {suit === 'swords' && <path d="M12 2l1.8 3v10h-3.600V5zM7 15.500h10M12 15.500V20M10.5 21.500h3" />}
      {suit === 'wands' && <path d="M8 21.500L15 4M15 4c1.5-2 3.5-1.8 4-1.5-.2 1.5-1.3 3-4 1.500zM12.6 10c2-.8 3.6 0 4.2 1-1.2 1-3 1-4.2-1zM10.8 14.500c-2-.7-3.3-.200-4.1.8 1.2 1 2.7 1 4.1-.8z" />}
      {suit === 'pentacles' && <><circle cx="12" cy="12" r="9.5" /><path d="M12 4.500l4.4 13.300L5 9.600h14L7.6 17.800z" /></>}
    </g>
  );
}

/** Pip centres inside the 200×330 card, laid out in the usual two- and three-column pattern. */
function pips(n: number): [number, number][] {
  const L = 66, R = 134, C = 100, col = (x: number, ys: number[]): [number, number][] => ys.map((y) => [x, y]);
  const T: Record<number, [number, number][]> = {
    2: col(C, [110, 200]), 3: col(C, [90, 155, 220]), 4: [...col(L, [110, 200]), ...col(R, [110, 200])],
    5: [...col(L, [100, 212]), ...col(R, [100, 212]), [C, 156]], 6: [...col(L, [92, 156, 220]), ...col(R, [92, 156, 220])],
    7: [...col(L, [92, 156, 220]), ...col(R, [92, 156, 220]), [C, 124]], 8: [...col(L, [92, 156, 220]), ...col(R, [92, 156, 220]), [C, 124], [C, 188]],
    9: [...col(L, [84, 132, 180, 228]), ...col(R, [84, 132, 180, 228]), [C, 156]], 10: [...col(L, [84, 132, 180, 228]), ...col(R, [84, 132, 180, 228]), [C, 108], [C, 204]],
  };
  return T[n] ?? [];
}

export function TarotFace({ card, className = '' }: { card: TarotCardInfo; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const tone = TONE[card.suit ?? 'major'];
  const Icon = MAJOR_ICON[card.arcana === 'major' ? card.number : 0];
  const court = card.arcana === 'minor' ? COURT[card.number] : undefined;
  const long = card.name.length > 16;
  return (
    <svg viewBox="0 0 200 330" className={className} role="img" aria-label={card.name}>
      <defs>
        <radialGradient id={`g${id}`} cx="50%" cy="42%" r="75%"><stop offset="0" stopColor={tone[0]} /><stop offset="1" stopColor={tone[1]} /></radialGradient>
      </defs>
      <rect x="1" y="1" width="198" height="328" rx="14" fill={`url(#g${id})`} stroke={GOLD} strokeWidth="2" />
      <rect x="10" y="10" width="180" height="310" rx="8" fill="none" stroke={GOLD} strokeOpacity=".55" />
      <path d="M22 268V96c0-44 35-74 78-74s78 30 78 74v172z" fill="none" stroke={GOLD} strokeOpacity=".8" strokeWidth="1.4" />
      {(card.arcana === 'major' || court) && (
        <g stroke={GOLD} strokeOpacity=".38">
          {Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12, r = i % 2 ? 66 : 74; return <line key={i} x1={100 + Math.cos(a) * 54} y1={150 + Math.sin(a) * 54} x2={100 + Math.cos(a) * r} y2={150 + Math.sin(a) * r} />; })}
          <circle cx="100" cy="150" r="49" fill="none" strokeOpacity=".75" />
        </g>
      )}
      {card.arcana === 'major' && <Icon x={68} y={118} width={64} height={64} color={GOLD} strokeWidth={1.3} />}
      {card.suit && court && <SuitMark suit={card.suit} x={100} y={150} s={62} />}
      {card.suit && court && card.number > 10 && <Crown x={86} y={62} width={28} height={28} color={GOLD} strokeWidth={1.4} />}
      {card.suit && !court && pips(card.number).map(([x, y], i) => <SuitMark key={i} suit={card.suit!} x={x} y={y} s={card.number > 6 ? 32 : 40} />)}
      <text x="100" y={card.arcana === 'major' ? 50 : 52} textAnchor="middle" fill={GOLD} fontSize="17" fontFamily="Georgia, serif">{card.arcana === 'major' ? ROMAN[card.number] : court ?? card.number}</text>
      <text x="100" y="298" textAnchor="middle" fill="#FFF3D9" fontSize={long ? 15.5 : 19} fontFamily="Georgia, serif">{card.name}</text>
    </svg>
  );
}

export function TarotBack({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`trt-back ${className}`} />;
}
