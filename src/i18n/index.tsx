import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Lang } from '../lib/api';
import { store } from '../lib/browser';
import en from './en.json';
import hn from './hn.json';
import type hiPack from './regional/hi.json';
import type mrPack from './regional/mr.json';

/** Everything a regional language adds: landing-page copy, and (for the newer languages) kundli words and a partial dictionary. */
export type Pack = typeof hiPack & Partial<Pick<typeof mrPack, 'kundli' | 'short' | 'terms' | 'dict'>>;
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'hn', label: 'Hinglish' }, { id: 'hi', label: 'हिन्दी' }, { id: 'bn', label: 'বাংলা' }, { id: 'mr', label: 'मराठी' }, { id: 'gu', label: 'ગુજરાતી' }, { id: 'ta', label: 'தமிழ்' }, { id: 'te', label: 'తెలుగు' }, { id: 'en', label: 'English' },
];

type DictNode = string | string[] | { [key: string]: unknown };
// The regional languages load only when needed, so ad visitors (Hinglish by default) download less before the page works.
const DICTS: Partial<Record<Lang, Record<string, unknown>>> = { en, hn };
const PACKS: Partial<Record<Lang, Pack>> = {};
const LOADERS: Partial<Record<Lang, () => Promise<[Pack, Record<string, unknown>]>>> = {
  hi: async () => { const [p, d] = await Promise.all([import('./regional/hi.json'), import('./hi.json')]); return [p.default as Pack, d.default]; },
  bn: async () => { const [p, d] = await Promise.all([import('./regional/bn.json'), import('./bn.json')]); return [p.default as Pack, d.default]; },
  mr: async () => { const p = (await import('./regional/mr.json')).default as Pack; return [p, p.dict!]; },
  gu: async () => { const p = (await import('./regional/gu.json')).default as Pack; return [p, p.dict!]; },
  ta: async () => { const p = (await import('./regional/ta.json')).default as Pack; return [p, p.dict!]; },
  te: async () => { const p = (await import('./regional/te.json')).default as Pack; return [p, p.dict!]; },
};
/** Copy for a regional language, or undefined while it loads (and for Hinglish and English, which are built in). */
export function pack(lang: Lang): Pack | undefined { if (LOADERS[lang]) dict(lang); return PACKS[lang]; }
const loading = new Set<Lang>();
const listeners = new Set<() => void>();
function dict(lang: Lang): Record<string, unknown> {
  const have = DICTS[lang];
  if (have) return have;
  if (!loading.has(lang)) {
    loading.add(lang);
    LOADERS[lang]?.().then(([p, d]) => { PACKS[lang] = p; DICTS[lang] = d; listeners.forEach((f) => f()); }).catch(() => loading.delete(lang));
  }
  return hn;
}
/** Text a language does not have yet: Hinglish for Hindi-belt neighbours, English for Tamil and Telugu. */
function find(lang: Lang, key: string): unknown {
  return lookup(dict(lang), key) ?? (lang === 'mr' || lang === 'gu' ? lookup(hn, key) : undefined) ?? lookup(en, key);
}
export const LOCALES: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', hn: 'en-IN', mr: 'mr-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn', ta: 'ta-IN-u-nu-latn', te: 'te-IN-u-nu-latn' };
const FONTS: Partial<Record<Lang, string>> = { hi: 'Devanagari', mr: 'Devanagari', bn: 'Bengali', gu: 'Gujarati', ta: 'Tamil', te: 'Telugu' };

function lookup(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, k) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[k] : undefined), obj);
}

function interpolate(str: string, vars?: Record<string, string | number>): string {
  if (!vars) return str;
  return str.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

function ensureScriptFont(lang: Lang): void {
  const script = FONTS[lang];
  if (!script) return;
  const id = `vp-font-${script}`;
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href =
    `https://fonts.googleapis.com/css2?family=Noto+Sans+${script}:wght@400;600&display=swap`;
  document.head.appendChild(link);
}

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  tList: <T = string>(key: string) => T[];
}

const Ctx = createContext<I18nCtx>({
  lang: 'hn',
  setLang: () => undefined,
  t: (k) => k,
  tList: () => [],
});

export function translateIn(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const val = find(lang, key);
  if (typeof val === 'string') return interpolate(val, vars);
  return key;
}

const isLang = (v: unknown): v is Lang => LANGS.some((l) => l.id === v);
/** Hinglish unless the visitor chose another language, or the link asks for one (?lang=mr, useful for regional ads). */
function startLang(): Lang {
  const asked = new URLSearchParams(window.location.search).get('lang');
  if (isLang(asked)) { store.set('vp_lang2', asked); return asked; }
  const chosen = store.get<string>('vp_lang2', '');
  if (isLang(chosen)) return chosen;
  // The old key was saved for everyone, so 'hn' there only meant "the default". Hindi and Bengali were real choices.
  const old = store.get<string>('vp_lang', '');
  return old === 'hi' || old === 'bn' ? old : 'hn';
}
/** Resolves when the visitor's language is ready, so the page never flashes in another one first. Gives up after 2.5 s. */
export function startReady(): Promise<unknown> | null {
  const lang = startLang();
  if (!LOADERS[lang] || pack(lang)) return null;
  return Promise.race([new Promise<void>((ok) => { const f = (): void => { if (PACKS[lang]) { listeners.delete(f); ok(); } }; listeners.add(f); }), new Promise((ok) => setTimeout(ok, 2500))]);
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(startLang);

  const [, refresh] = useState(0);
  useEffect(() => { const f = (): void => refresh((n) => n + 1); listeners.add(f); return () => { listeners.delete(f); }; }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'hn' ? 'hi-Latn' : lang;
    ensureScriptFont(lang);
  }, [lang]);

  const t = (key: string, vars?: Record<string, string | number>): string => translateIn(lang, key, vars);

  const tList = <T = string>(key: string): T[] => {
    const val = find(lang, key);
    return Array.isArray(val) ? (val as T[]) : [];
  };

  return <Ctx.Provider value={{ lang, setLang: (l: Lang) => { store.set('vp_lang2', l); setLangState(l); }, t, tList }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);

/** Parse wall-clock date/time from an API ISO string (never shifts to viewer timezone). */
export function formatWallDate(isoOrDate: string, lang: Lang, withYear = true): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoOrDate);
  if (!m) return isoOrDate;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0));
  return new Intl.DateTimeFormat(LOCALES[lang], {
    day: 'numeric',
    month: 'short',
    year: withYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  }).format(d);
}

export function formatWallTime(iso: string, lang: Lang): string {
  const m = /T(\d{2}):(\d{2})/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(2020, 0, 1, Number(m[1]), Number(m[2]), 0));
  return new Intl.DateTimeFormat(LOCALES[lang], {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC',
  }).format(d);
}

export function formatWallDateTime(iso: string, lang: Lang): string {
  return `${formatWallDate(iso, lang)}, ${formatWallTime(iso, lang)}`;
}

export function formatMonthYear(ym: string, lang: Lang): string {
  const m = /^(\d{4})-(\d{2})/.exec(ym);
  if (!m) return ym;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 15, 12, 0, 0));
  return new Intl.DateTimeFormat(LOCALES[lang], { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
}

export function monthName(month1to12: number, lang: Lang): string {
  const d = new Date(Date.UTC(2024, month1to12 - 1, 15, 12, 0, 0));
  return new Intl.DateTimeFormat(LOCALES[lang], { month: 'long', timeZone: 'UTC' }).format(d);
}

export type DictLookup = DictNode;
