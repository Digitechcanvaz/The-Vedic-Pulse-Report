import { useI18n, monthName } from '../i18n';

export interface DateParts {
  day: string;
  month: string;
  year: string;
}

export interface TimeParts {
  hour: string;
  minute: string;
  ampm: 'AM' | 'PM' | '';
}

/** True once hour, minute and AM/PM have all been chosen. */
export function timeComplete(t: TimeParts): boolean {
  return t.hour !== '' && t.minute !== '' && t.ampm !== '';
}

export function datePartsToISO(p: DateParts): string | null {
  if (!p.day || !p.month || !p.year) return null;
  const y = Number(p.year);
  const m = Number(p.month);
  const d = Number(p.day);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function timePartsTo24(t: TimeParts): string {
  let h = Number(t.hour);
  if (t.ampm === 'AM') {
    if (h === 12) h = 0;
  } else if (h !== 12) {
    h += 12;
  }
  return `${String(h).padStart(2, '0')}:${String(Number(t.minute)).padStart(2, '0')}`;
}

export function DateSelects({
  label,
  value,
  onChange,
  minYear = 1900,
  maxYear = new Date().getFullYear(),
  ascendingYears = false,
  error,
}: {
  label: string;
  value: DateParts;
  onChange: (v: DateParts) => void;
  minYear?: number;
  maxYear?: number;
  ascendingYears?: boolean;
  error?: string;
}) {
  const { lang, t } = useI18n();
  const years: number[] = [];
  if (ascendingYears) {
    for (let y = minYear; y <= maxYear; y++) years.push(y);
  } else {
    for (let y = maxYear; y >= minYear; y--) years.push(y);
  }
  const days = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
  const months = Array.from({ length: 12 }, (_, i) => ({
    val: String(i + 1).padStart(2, '0'),
    label: monthName(i + 1, lang),
  }));

  const cls =
    'w-full min-w-0 min-h-[48px] px-1.5 sm:px-2.5 rounded-xl bg-space-900/65 border border-cosmic-text/20 text-base text-cosmic-text focus:border-gold focus:outline-none truncate';

  return (
    <div className="space-y-1.5 min-w-0">
      <span className="block text-sm font-medium text-night">{label}</span>
      <div className="grid grid-cols-[minmax(0,0.78fr)_minmax(0,1.32fr)_minmax(0,0.9fr)] gap-1.5 sm:gap-2 min-w-0">
        <select
          aria-label={t('flow.day')}
          value={value.day}
          onChange={(e) => onChange({ ...value, day: e.target.value })}
          className={cls}
        >
          <option value="">{t('flow.day')}</option>
          {days.map((d) => (
            <option key={d} value={d}>
              {Number(d)}
            </option>
          ))}
        </select>

        <select
          aria-label={t('flow.month')}
          value={value.month}
          onChange={(e) => onChange({ ...value, month: e.target.value })}
          className={cls}
        >
          <option value="">{t('flow.month')}</option>
          {months.map((m) => (
            <option key={m.val} value={m.val}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          aria-label={t('flow.year')}
          value={value.year}
          onChange={(e) => onChange({ ...value, year: e.target.value })}
          className={cls}
        >
          <option value="">{t('flow.year')}</option>
          {years.map((y) => (
            <option key={y} value={String(y)}>
              {y}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="text-sm text-red-300 font-medium [overflow-wrap:anywhere]">{error}</p>}
    </div>
  );
}

export function TimeSelects({
  label,
  value,
  onChange,
  unknown,
  onUnknownChange,
  showUnknownToggle = true,
  dateValue,
  hint,
  error,
}: {
  label: string;
  value: TimeParts;
  onChange: (v: TimeParts) => void;
  unknown: boolean;
  onUnknownChange?: (u: boolean) => void;
  showUnknownToggle?: boolean;
  dateValue?: DateParts;
  hint?: string;
  error?: string;
}) {
  const { lang, t } = useI18n();
  const hours = Array.from({ length: 12 }, (_, i) => String(i + 1));
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
  const cls =
    'w-full min-w-0 min-h-[48px] px-1.5 sm:px-2.5 rounded-xl bg-space-900/65 border border-cosmic-text/20 text-base text-cosmic-text focus:border-gold focus:outline-none disabled:opacity-50';

  const isoDate = dateValue ? datePartsToISO(dateValue) : null;
  const formattedDate = isoDate
    ? new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : lang === 'bn' ? 'bn-IN' : 'en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${isoDate}T12:00:00Z`))
    : '';

  const t24 = timePartsTo24(value);
  const h24 = Number(t24.slice(0, 2));
  const partKey =
    h24 < 4
      ? 'flow.partLateNight'
      : h24 < 8
        ? 'flow.partEarlyMorning'
        : h24 < 12
          ? 'flow.partMorning'
          : h24 < 16
            ? 'flow.partAfternoon'
            : h24 < 20
              ? 'flow.partEvening'
              : 'flow.partNight';

  const readBack = unknown
    ? formattedDate
      ? t('flow.readBackUnknown', { date: formattedDate })
      : ''
    : !timeComplete(value)
    ? ''
    : formattedDate
      ? t('flow.readBackKnown', {
          time: `${value.hour}:${value.minute} ${value.ampm}`,
          part: t(partKey),
          date: formattedDate,
        })
      : `${value.hour}:${value.minute} ${value.ampm} (${t(partKey)})`;

  return (
    <div className="space-y-2 min-w-0">
      <span className="block text-sm font-medium text-night">{label}</span>

      <div className="grid grid-cols-[minmax(0,0.75fr)_minmax(0,0.85fr)_minmax(0,1.4fr)] gap-1.5 sm:gap-2 min-w-0">
        <select
          aria-label={t('flow.hour')}
          disabled={unknown}
          value={value.hour}
          onChange={(e) => onChange({ ...value, hour: e.target.value })}
          className={cls}
        >
          {value.hour === '' && <option value="">HH</option>}
          {hours.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>

        <select
          aria-label={t('flow.minute')}
          disabled={unknown}
          value={value.minute}
          onChange={(e) => onChange({ ...value, minute: e.target.value })}
          className={cls}
        >
          {value.minute === '' && <option value="">MM</option>}
          {minutes.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 rounded-xl border border-night/20 bg-cream p-0.5 min-w-0">
          {(['AM', 'PM'] as const).map((ap) => {
            const active = value.ampm === ap;
            return (
              <button
                key={ap}
                type="button"
                disabled={unknown}
                onClick={() => onChange({ ...value, ampm: ap })}
                aria-pressed={active}
                className={`min-h-[44px] sm:min-h-[48px] px-1 rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                  active ? 'bg-violet text-cosmic-text shadow-xs' : 'text-muted hover:text-cosmic-text'
                }`}
              >
                {t(`flow.${ap.toLowerCase()}`)}
              </button>
            );
          })}
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-red-300 font-medium">{error}</p>}

      {readBack && (
        <p className="text-sm text-indigo font-medium bg-sky/35 rounded-lg px-3 py-1.5 [overflow-wrap:anywhere]">
          {readBack}
        </p>
      )}

      {showUnknownToggle && onUnknownChange && (
        <label className="flex items-center gap-2.5 min-h-[48px] cursor-pointer select-none pt-0.5">
          <input
            type="checkbox"
            checked={unknown}
            onChange={(e) => onUnknownChange(e.target.checked)}
            className="w-5 h-5 rounded accent-violet shrink-0"
          />
          <span className="text-sm text-ink min-w-0">{t('flow.timeUnknown')}</span>
        </label>
      )}

      {hint && <p className="text-sm text-muted [overflow-wrap:anywhere]">{hint}</p>}
    </div>
  );
}
