// Twenty-one petals, one for each day of the plan. The lit ones are days that are done (or open).
export function PetalRing({ lit, label, className = '', rise = false }: { lit: number[] | number; label?: string; className?: string; rise?: boolean }) {
  const on = (n: number): boolean => (typeof lit === 'number' ? n <= lit : lit.includes(n));
  return (
    <svg viewBox="-110 -110 220 220" className={className} aria-hidden>
      {Array.from({ length: 21 }, (_, i) => (
        <g key={i} transform={`rotate(${(i * 360) / 21})`}>
          <path d="M0 -58C11 -74 11 -90 0 -104C-11 -90 -11 -74 0 -58Z" className={`mnf-petal ${on(i + 1) ? 'is-lit' : ''} ${rise ? 'is-rising' : ''}`} style={rise ? { animationDelay: `${0.25 + i * 0.07}s` } : undefined} />
        </g>
      ))}
      {label && <text textAnchor="middle" dominantBaseline="central" y="2" className="mnf-num">{label}</text>}
    </svg>
  );
}
