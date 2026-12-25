// Every report language has one script. The model is told which, and its answer is checked, so nobody gets Gujarati or Tamil in English letters.
import type { Lang } from './config.js';

const SCRIPT: Partial<Record<Lang, { name: string; range: RegExp }>> = {
  hi: { name: 'Devanagari', range: /[\u0900-\u097F]/g }, mr: { name: 'Devanagari', range: /[\u0900-\u097F]/g }, bn: { name: 'Bengali', range: /[\u0980-\u09FF]/g },
  gu: { name: 'Gujarati', range: /[\u0A80-\u0AFF]/g }, ta: { name: 'Tamil', range: /[\u0B80-\u0BFF]/g }, te: { name: 'Telugu', range: /[\u0C00-\u0C7F]/g },
};
export function scriptRule(lang: Lang): string {
  const s = SCRIPT[lang];
  return s
    ? `Write every word in ${s.name} script. Never write this language in English (Roman) letters; only tarot card names, "KP" and "PDF" may stay in English letters. Use natural spoken wording, the way a friend talks, not formal or literally translated language, but always use the respectful form of "you" (आप / तुम्ही / আপনি / તમે / நீங்கள் / మీరు), never the intimate one.`
    : 'Write only in English (Roman) letters.';
}
export function rightScript(lang: Lang, text: string): boolean {
  const s = SCRIPT[lang], latin = (text.match(/[A-Za-z]/g) ?? []).length, all = (text.match(/[A-Za-z\u0900-\u0C7F]/g) ?? []).length;
  if (!all) return false;
  return s ? (text.match(s.range) ?? []).length / all > 0.6 : latin / all > 0.9;
}
