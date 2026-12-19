import React, { useEffect, useId, useRef, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { api, type Place } from '../lib/api';
import { useI18n } from '../i18n';

interface Props {
  label: string;
  hint?: string;
  value: Place | null;
  onChange: (place: Place | null) => void;
  placeholder?: string;
  error?: string;
}

export function PlaceAutocomplete({ label, hint, value, onChange, placeholder, error }: Props) {
  const { t } = useI18n();
  const inputId = useId();
  const listId = useId();
  const [query, setQuery] = useState(value?.label ?? '');
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value) setQuery(value.label);
  }, [value]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (value && query === value.label) {
      setResults([]);
      return;
    }
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .places(trimmed)
        .then((res) => {
          if (cancelled) return;
          setResults(res.results);
          setActiveIdx(res.results.length ? 0 : -1);
          setOpen(true);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, value]);

  const select = (p: Place) => {
    onChange(p);
    setQuery(p.label);
    setOpen(false);
    setResults([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === 'Enter' && activeIdx >= 0 && results[activeIdx]) {
      e.preventDefault();
      select(results[activeIdx]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-night">
        {label}
      </label>
      <div className="relative">
        <MapPin className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && activeIdx >= 0 ? `${listId}-${activeIdx}` : undefined}
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (value) onChange(null);
            setOpen(true);
          }}
          onFocus={() => {
            if (query.trim().length >= 2 && !value) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder ?? t('flow.placePlaceholder')}
          className={`w-full min-h-[48px] pl-10 pr-10 py-2.5 rounded-xl bg-space-900/65 border text-base text-cosmic-text placeholder:text-muted/70 transition-colors focus:border-gold focus:outline-none ${
            error ? 'border-red-400' : value ? 'border-gold/60 bg-violet/15' : 'border-cosmic-text/20'
          }`}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear place"
            onClick={() => {
              setQuery('');
              onChange(null);
              setResults([]);
              setOpen(false);
            }}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-muted hover:text-night cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {hint && <p className="text-sm text-muted [overflow-wrap:anywhere]">{hint}</p>}
      {error && <p className="text-sm text-red-300 font-medium [overflow-wrap:anywhere]">{error}</p>}

      {open && !value && query.trim().length >= 2 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-1 max-h-72 overflow-y-auto rounded-xl border border-cosmic-text/20 shadow-xl divide-y divide-cosmic-text/10"
          style={{ backgroundColor: 'rgba(17, 13, 51, 0.96)' }}
        >
          {loading && results.length === 0 && (
            <li className="px-4 py-3 text-sm text-muted">Searching...</li>
          )}
          {!loading && results.length === 0 && (
            <li className="px-4 py-3 text-sm text-muted">{t('flow.placeNoResults')}</li>
          )}
          {results.map((p, idx) => {
            const sub = [p.state, p.country].filter(Boolean).join(', ');
            const isActive = idx === activeIdx;
            return (
              <li
                key={p.id}
                id={`${listId}-${idx}`}
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  e.preventDefault();
                  select(p);
                }}
                className={`px-4 py-3 min-h-[48px] flex flex-col justify-center cursor-pointer transition-colors ${
                  isActive ? 'bg-violet/30' : 'hover:bg-space-900/60'
                }`}
              >
                <span className="font-semibold text-night text-sm sm:text-base">{p.name}</span>
                {sub && <span className="text-xs text-muted">{sub}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
