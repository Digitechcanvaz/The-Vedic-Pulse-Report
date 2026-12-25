// Every report language has one script. The model is told which, and its answer is checked, so nobody gets Gujarati or Tamil in English letters.
import type { Lang } from './config.js';

const SCRIPT: Partial<Record<Lang, { name: string; you: string; range: RegExp }>> = {
  hi: { name: 'Devanagari', you: 'आप', range: /[\u0900-\u097F]/g }, mr: { name: 'Devanagari', you: 'तुम्ही', range: /[\u0900-\u097F]/g }, bn: { name: 'Bengali', you: 'আপনি', range: /[\u0980-\u09FF]/g },
  gu: { name: 'Gujarati', you: 'તમે', range: /[\u0A80-\u0AFF]/g }, ta: { name: 'Tamil', you: 'நீங்கள்', range: /[\u0B80-\u0BFF]/g }, te: { name: 'Telugu', you: 'మీరు', range: /[\u0C00-\u0C7F]/g },
};
export function scriptRule(lang: Lang): string {
  const s = SCRIPT[lang];
  return s
    ? `Write every word in ${s.name} script. Never write this language in English (Roman) letters; only tarot card names, "KP" and "PDF" may stay in English letters. Use natural spoken wording, the way a friend talks, not formal or literally translated language, but always use the respectful form of "you" (${s.you}), never the intimate one.`
    : 'Write only in English (Roman) letters.';
}
export function rightScript(lang: Lang, text: string): boolean {
  const s = SCRIPT[lang], latin = (text.match(/[A-Za-z]/g) ?? []).length, all = (text.match(/[A-Za-z\u0900-\u0C7F]/g) ?? []).length;
  if (!all) return false;
  // Letters of another Indian script (the full stop \u0964 is shared) mean the model mixed two languages.
  if (s && (text.match(/[\u0900-\u0963\u0966-\u0C7F]/g) ?? []).length - (text.match(s.range) ?? []).filter((c) => c !== '\u0964' && c !== '\u0965').length > 3) return false;
  return s ? (text.match(s.range) ?? []).length / all > 0.6 : latin / all > 0.9;
}
/** Gujarati answers sometimes slip into Hindi letters. The two alphabets line up one to one, so stray letters are simply rewritten. */
export const tidyScript = (lang: Lang, text: string): string => (lang === 'gu' ? text.replace(/[\u0901-\u0939\u093C-\u094D\u0966-\u096F]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x180)) : text);
