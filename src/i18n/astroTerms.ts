// src/i18n/astroTerms.ts — names of signs, nakshatras, planets etc. in English, Hindi and Bengali.
// Keys are the exact strings returned by the API.
import type { Lang } from '../lib/api';
import { pack } from './index';
type Dict = Record<string, Record<'en' | 'hi' | 'bn', string>>;
const SIGNS: Dict = {
  Mesha: { en: 'Mesha (Aries)', hi: 'मेष', bn: 'মেষ' }, Vrishabha: { en: 'Vrishabha (Taurus)', hi: 'वृषभ', bn: 'বৃষ' },
  Mithuna: { en: 'Mithuna (Gemini)', hi: 'मिथुन', bn: 'মিথুন' }, Karka: { en: 'Karka (Cancer)', hi: 'कर्क', bn: 'কর্কট' },
  Simha: { en: 'Simha (Leo)', hi: 'सिंह', bn: 'সিংহ' }, Kanya: { en: 'Kanya (Virgo)', hi: 'कन्या', bn: 'কন্যা' },
  Tula: { en: 'Tula (Libra)', hi: 'तुला', bn: 'তুলা' }, Vrishchika: { en: 'Vrishchika (Scorpio)', hi: 'वृश्चिक', bn: 'বৃশ্চিক' },
  Dhanu: { en: 'Dhanu (Sagittarius)', hi: 'धनु', bn: 'ধনু' }, Makara: { en: 'Makara (Capricorn)', hi: 'मकर', bn: 'মকর' },
  Kumbha: { en: 'Kumbha (Aquarius)', hi: 'कुंभ', bn: 'কুম্ভ' }, Meena: { en: 'Meena (Pisces)', hi: 'मीन', bn: 'মীন' },
};
const NAKSHATRAS: Dict = {
  Ashwini: { en: 'Ashwini', hi: 'अश्विनी', bn: 'অশ্বিনী' }, Bharani: { en: 'Bharani', hi: 'भरणी', bn: 'ভরণী' }, Krittika: { en: 'Krittika', hi: 'कृत्तिका', bn: 'কৃত্তিকা' },
  Rohini: { en: 'Rohini', hi: 'रोहिणी', bn: 'রোহিণী' }, Mrigashira: { en: 'Mrigashira', hi: 'मृगशिरा', bn: 'মৃগশিরা' }, Ardra: { en: 'Ardra', hi: 'आर्द्रा', bn: 'আর্দ্রা' },
  Punarvasu: { en: 'Punarvasu', hi: 'पुनर्वसु', bn: 'পুনর্বসু' }, Pushya: { en: 'Pushya', hi: 'पुष्य', bn: 'পুষ্যা' }, Ashlesha: { en: 'Ashlesha', hi: 'आश्लेषा', bn: 'অশ্লেষা' },
  Magha: { en: 'Magha', hi: 'मघा', bn: 'মঘা' }, 'Purva Phalguni': { en: 'Purva Phalguni', hi: 'पूर्वा फाल्गुनी', bn: 'পূর্বফাল্গুনী' }, 'Uttara Phalguni': { en: 'Uttara Phalguni', hi: 'उत्तरा फाल्गुनी', bn: 'উত্তরফাল্গুনী' },
  Hasta: { en: 'Hasta', hi: 'हस्त', bn: 'হস্তা' }, Chitra: { en: 'Chitra', hi: 'चित्रा', bn: 'চিত্রা' }, Swati: { en: 'Swati', hi: 'स्वाति', bn: 'স্বাতী' },
  Vishakha: { en: 'Vishakha', hi: 'विशाखा', bn: 'বিশাখা' }, Anuradha: { en: 'Anuradha', hi: 'अनुराधा', bn: 'অনুরাধা' }, Jyeshtha: { en: 'Jyeshtha', hi: 'ज्येष्ठा', bn: 'জ্যেষ্ঠা' },
  Mula: { en: 'Mula', hi: 'मूल', bn: 'মূলা' }, 'Purva Ashadha': { en: 'Purva Ashadha', hi: 'पूर्वाषाढ़ा', bn: 'পূর্বাষাঢ়া' }, 'Uttara Ashadha': { en: 'Uttara Ashadha', hi: 'उत्तराषाढ़ा', bn: 'উত্তরাষাঢ়া' },
  Shravana: { en: 'Shravana', hi: 'श्रवण', bn: 'শ্রবণা' }, Dhanishta: { en: 'Dhanishta', hi: 'धनिष्ठा', bn: 'ধনিষ্ঠা' }, Shatabhisha: { en: 'Shatabhisha', hi: 'शतभिषा', bn: 'শতভিষা' },
  'Purva Bhadrapada': { en: 'Purva Bhadrapada', hi: 'पूर्वा भाद्रपद', bn: 'পূর্বভাদ্রপদ' }, 'Uttara Bhadrapada': { en: 'Uttara Bhadrapada', hi: 'उत्तरा भाद्रपद', bn: 'উত্তরভাদ্রপদ' }, Revati: { en: 'Revati', hi: 'रेवती', bn: 'রেবতী' },
};
const PLANETS: Dict = {
  Sun: { en: 'Sun', hi: 'सूर्य', bn: 'সূর্য' }, Moon: { en: 'Moon', hi: 'चंद्र', bn: 'চন্দ্র' }, Mars: { en: 'Mars', hi: 'मंगल', bn: 'মঙ্গল' },
  Mercury: { en: 'Mercury', hi: 'बुध', bn: 'বুধ' }, Jupiter: { en: 'Jupiter', hi: 'गुरु', bn: 'বৃহস্পতি' }, Venus: { en: 'Venus', hi: 'शुक्र', bn: 'শুক্র' },
  Saturn: { en: 'Saturn', hi: 'शनि', bn: 'শনি' }, Rahu: { en: 'Rahu', hi: 'राहु', bn: 'রাহু' }, Ketu: { en: 'Ketu', hi: 'केतु', bn: 'কেতু' },
};
const KOOTAS: Dict = {
  varna: { en: 'Varna', hi: 'वर्ण', bn: 'বর্ণ' }, vashya: { en: 'Vashya', hi: 'वश्य', bn: 'বশ্য' }, tara: { en: 'Tara', hi: 'तारा', bn: 'তারা' },
  yoni: { en: 'Yoni', hi: 'योनि', bn: 'যোনি' }, grahaMaitri: { en: 'Graha Maitri', hi: 'ग्रह मैत्री', bn: 'গ্রহ মৈত্রী' }, gana: { en: 'Gana', hi: 'गण', bn: 'গণ' },
  bhakoot: { en: 'Bhakoot', hi: 'भकूट', bn: 'ভকূট' }, nadi: { en: 'Nadi', hi: 'नाड़ी', bn: 'নাড়ী' },
};
const EVENTS: Dict = {
  griha_pravesh: { en: 'Griha Pravesh (housewarming)', hi: 'गृह प्रवेश', bn: 'গৃহপ্রবেশ' }, vehicle: { en: 'Vehicle purchase', hi: 'वाहन खरीद', bn: 'গাড়ি কেনা' },
  business: { en: 'Business / shop opening', hi: 'व्यापार / दुकान का शुभारंभ', bn: 'ব্যবসা / দোকান শুরু' }, engagement: { en: 'Engagement (Sagai)', hi: 'सगाई', bn: 'বাগদান' },
  marriage: { en: 'Marriage (Vivah)', hi: 'विवाह', bn: 'বিবাহ' },
};
const WEEKDAYS: Dict = {
  Sunday: { en: 'Sunday', hi: 'रविवार', bn: 'রবিবার' }, Monday: { en: 'Monday', hi: 'सोमवार', bn: 'সোমবার' }, Tuesday: { en: 'Tuesday', hi: 'मंगलवार', bn: 'মঙ্গলবার' },
  Wednesday: { en: 'Wednesday', hi: 'बुधवार', bn: 'বুধবার' }, Thursday: { en: 'Thursday', hi: 'गुरुवार', bn: 'বৃহস্পতিবার' }, Friday: { en: 'Friday', hi: 'शुक्रवार', bn: 'শুক্রবার' },
  Saturday: { en: 'Saturday', hi: 'शनिवार', bn: 'শনিবার' },
};
const TITHIS: Dict = {
  Pratipada: { en: 'Pratipada', hi: 'प्रतिपदा', bn: 'প্রতিপদ' },
  Dwitiya: { en: 'Dwitiya', hi: 'द्वितीया', bn: 'দ্বিতীয়া' },
  Tritiya: { en: 'Tritiya', hi: 'तृतीया', bn: 'তৃতীয়া' },
  Chaturthi: { en: 'Chaturthi', hi: 'चतुर्थी', bn: 'চতুর্থী' },
  Panchami: { en: 'Panchami', hi: 'पंचमी', bn: 'পঞ্চমী' },
  Shashthi: { en: 'Shashthi', hi: 'षष्ठी', bn: 'ষষ্ঠী' },
  Saptami: { en: 'Saptami', hi: 'सप्तमी', bn: 'সপ্তমী' },
  Ashtami: { en: 'Ashtami', hi: 'अष्टमी', bn: 'অষ্টমী' },
  Navami: { en: 'Navami', hi: 'नवमी', bn: 'নবমী' },
  Dashami: { en: 'Dashami', hi: 'दशमी', bn: 'দশমী' },
  Ekadashi: { en: 'Ekadashi', hi: 'एकादशी', bn: 'একাদশী' },
  Dwadashi: { en: 'Dwadashi', hi: 'द्वादशी', bn: 'দ্বাদশী' },
  Trayodashi: { en: 'Trayodashi', hi: 'त्रयोदशी', bn: 'ত্রয়োদশী' },
  Chaturdashi: { en: 'Chaturdashi', hi: 'चतुर्दशी', bn: 'চতুর্দশী' },
  Purnima: { en: 'Purnima', hi: 'पूर्णिमा', bn: 'পূর্ণিমা' },
  Amavasya: { en: 'Amavasya', hi: 'अमावस्या', bn: 'অমাবস্যা' },
  Shukla: { en: 'Shukla', hi: 'शुक्ल', bn: 'শুক্লা' },
  Krishna: { en: 'Krishna', hi: 'कृष्ण', bn: 'কৃষ্ণা' },
};
const ALL: Dict = { ...TITHIS, ...SIGNS, ...NAKSHATRAS, ...PLANETS, ...KOOTAS, ...EVENTS, ...WEEKDAYS };
/** One word in a language, or undefined if we do not have it. */
const word = (s: string, lang: Lang): string | undefined => (lang === 'hi' || lang === 'bn' || lang === 'en' ? ALL[s]?.[lang] : lang === 'hn' ? ALL[s]?.en : (pack(lang)?.terms as Record<string, string> | undefined)?.[s] ?? ALL[s]?.en);
/** Translate an API term; unknown strings are returned unchanged. */
export const term = (s: string, lang: Lang): string => word(s, lang) ?? s;
/** Translate "Shukla Saptami", "Mula pada 2 (Dhanu)" etc. word by word where possible. */
export const phrase = (s: string, lang: Lang): string => (lang === 'en' || lang === 'hn' ? s : s.replace(/Purva Phalguni|Uttara Phalguni|Purva Ashadha|Uttara Ashadha|Purva Bhadrapada|Uttara Bhadrapada|[A-Z][a-z]+/g, (w) => word(w, lang) ?? w));
