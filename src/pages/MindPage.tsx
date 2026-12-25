import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Heart, Lock, Sparkles, ShieldCheck, Clock, Star, X, Loader2, ChevronRight, FileText } from 'lucide-react';
import { api, ApiError, type Lang, type MindQuestion, type MindTeaser, type Place, type ReportInput } from '../lib/api';
import { clearEarlyTap, store, tappedEarly, trackingForOrder } from '../lib/browser';
import { track, trackLeadOnce } from '../lib/pixel';
import { openCheckout } from '../lib/razorpay';
import { pack, useI18n } from '../i18n';
import { Reviews } from '../components/Reviews';
import { phrase } from '../i18n/astroTerms';
import { useConfig } from '../context/ConfigContext';
import { DateSelects, TimeSelects, datePartsToISO, timeComplete, timePartsTo24, type DateParts, type TimeParts } from '../components/BirthInputs';
import { Field, useFlag } from '../components/Field';
import { KundliCard } from '../components/KundliCard';
import { PlaceAutocomplete } from '../components/PlaceAutocomplete';
import { PolicyModal, type PolicyType } from '../components/PolicyModal';

type Stage = 'hero' | 'details' | 'status' | 'question' | 'loading' | 'teaser';
interface Draft {
  stage: Stage;
  name: string; about: 'he' | 'she'; dob: DateParts; tob: TimeParts; timeUnknown: boolean; place: Place | null;
  inRelationship: boolean | null; years: number; months: number; days: number; crush: boolean | null;
  question: MindQuestion | null;
  teaser: MindTeaser | null;
  email: string; phone: string;
}
const blank = (): Draft => ({
  stage: 'hero', name: '', about: 'he', dob: { day: '', month: '', year: '' }, tob: { hour: '', minute: '', ampm: '' }, timeUnknown: false, place: null,
  inRelationship: null, years: 0, months: 0, days: 0, crush: null, question: null, teaser: null, email: '', phone: '',
});

/* ---- copy (Hinglish default, English; Hindi/Bengali visitors see Hinglish for this page) ---- */
const COPY = {
  hn: {
    badge: 'KP Astrology · Birth chart se',
    h1a: 'Jaaniye chupke se —', h1b: 'woh aapke baare mein sach mein kya sochta hai?',
    sub: 'Uske message ka intezaar? Uski khamoshi ka matlab? Aapki janm kundli pyaar, lagaav aur rishte ke chhupe signal dikhati hai.',
    cta: 'Abhi jaaniye', ctaNote: '2 minute · bilkul private · turant result',
    trust: ['Use kabhi pata nahi chalega. Hum kisi se contact nahi karte', 'Sirf aapki janm details chahiye', 'Na dar, na mehenge upay'],
    howT: 'Kaise kaam karta hai', how: [['Apni janm details daalein', 'Sirf aapki date, time aur jagah. Uski koi detail nahi chahiye.'], ['2 chhote sawaal', 'Rishte ki sthiti aur aapka sabse bada sawaal.'], ['Apna reading dekhein', 'Pehla hissa turant free. Poori reading ek chhote payment ke baad.']],
    seeT: 'Reading mein kya milta hai', see: ['Woh kaisa insaan hai, aapki kundli ke hisaab se', 'Aap dono ke beech abhi kya chal raha hai', 'Jab aap saath nahi hoti, woh kya sochta hai', 'Uske dil ka sapna, aur beech ki rukawat', 'Aapke sawaal ka jawab', 'Aap dono ke beech aage kya ho sakta hai, tareekhon ke saath', 'Aap abhi kya kar sakte hain — 5 steps'],
    faqT: 'Aksar poochhe jaane wale sawaal', faq: [
      ['Kya yeh sach mein uska dimaag padh leta hai?', 'Nahi — koi bhi nahi padh sakta. Yeh aapki birth details ke KP chart ka reading hai: aapke chart ke love houses aur dasha batate hain ki rishta kaisa mehsoos hota hai aur kis taraf ja sakta hai. Yeh guidance aur reflection ke liye hai, guarantee nahi.'],
      ['Free mein kya milta hai?', 'Aapke chart ke hisaab se personalised pehla hissa (~30%) free hai. Baaki hissa ek baar ke payment ke baad khulta hai. Price aapko payment se pehle saaf dikhega.'],
      ['Payment ke baad kya milta hai?', 'Poori reading turant khulti hai, email par link aata hai aur PDF download kar sakte hain.'],
      ['Kya use pata chalega?', 'Nahi. Hum uska naam ya number nahi maangte aur kabhi contact nahi karte. Aapki reading sirf aapke private link se khulti hai.'],
      ['Mera data safe hai?', 'Aapki details sirf aapka chart banane ke liye use hoti hain. Payment Razorpay se hota hai (UPI, card, netbanking).'],
    ],
    disc: 'Yeh service astrology par aadharit guidance aur manoranjan ke liye hai. Yeh kisi ke vichaar ya bhavishya ki guarantee nahi deti, aur medical, legal ya financial salah nahi hai.',
    d_title: 'Pehle aapka chart banate hain', d_sub: 'Sirf aapki details chahiye. Uski koi detail nahi chahiye.',
    name: 'Aapka naam', about: 'Yeh reading kiske baare mein hai?', he: 'Woh ladka', she: 'Woh ladki',
    dob: 'Aapki janm tithi', tob: 'Aapka janm samay', place: 'Aapka janm sthan', placeHint: 'Apna shehar list se chunein',
    next: 'Aage badhein', back: 'Peeche',
    s_title: 'Apne dil ki baat bataiye', s_q: 'Kya aap abhi kisi rishte mein hain?', yes: 'Haan', no: 'Nahi',
    dur_t: 'Aap kitne waqt se saath hain?', dur_sub: 'Anumaan bhi chalega.', years: 'Saal', months: 'Mahine', days: 'Din',
    crush_t: 'Kya aapko kisi par crush hai?', crush_sub: 'Is se reading aapke liye aur personal banti hai.', cont: 'Jaari rakhein',
    q_title: 'Aapka sabse bada sawaal kaun sa hai?', q_sub: 'Reading mein isi ka jawab milega.',
    qs: {
      he: { thinking_of_me: 'Kya woh abhi mere baare mein soch raha hai?', loves_me: 'Kya woh sach mein mujhse pyaar karta hai?', likes_me: 'Kya use bhi main pasand hoon?', serious: 'Kya woh mujhe lekar serious hai?', will_marry: 'Kya hum shaadi ki taraf badh rahe hain?', will_unite: 'Kya hum saath honge, ya woh wapas aayega?', why_distant: 'Woh door-door kyun ho gaya hai?', meet_someone: 'Meri zindagi mein pyaar kab aa sakta hai?', marriage_me: 'Meri kundli shaadi ke baare mein kya kehti hai?' },
      she: { thinking_of_me: 'Kya woh abhi mere baare mein soch rahi hai?', loves_me: 'Kya woh sach mein mujhse pyaar karti hai?', likes_me: 'Kya use bhi main pasand hoon?', serious: 'Kya woh mujhe lekar serious hai?', will_marry: 'Kya hum shaadi ki taraf badh rahe hain?', will_unite: 'Kya hum saath honge, ya woh wapas aayegi?', why_distant: 'Woh door-door kyun ho gayi hai?', meet_someone: 'Meri zindagi mein pyaar kab aa sakta hai?', marriage_me: 'Meri kundli shaadi ke baare mein kya kehti hai?' },
    },
    reveal: 'Meri reading dikhaiye',
    load: ['Aapka KP chart ban raha hai…', 'Venus aur Chandra ki sthiti dekh rahe hain…', '5th, 7th aur 11th house ke sub lord padh rahe hain…', 'Aapki reading likh rahe hain…'],
    t_ready: 'aapki reading ready hai', t_free: 'Free hissa', t_pct: '30% khula hai — baaki 70% locked',
    t_locked: 'Poori reading mein — locked', unlock: 'Poori reading kholein — ₹{p}', unlockSub: 'Ek baar ka payment · turant access · PDF + email link',
    lockHead: 'Yahin ruk gaye?', lockText: 'Ek baar ₹{p} ka payment karein, aur baaki reading aapke hi chart se turant likhi jayegi.',
    chart: 'Aapka chart', moon: 'Chandra rashi', nak: 'Nakshatra', lagna: 'Lagna',
    pay_t: 'Poori reading kholein', pay_sub: 'Email par link bhi milega, taaki reading kabhi kho na jaye.',
    email: 'Aapka email', phone: 'Aapka mobile number (10 digit)', age: 'Main 18+ hoon', agree: 'Main Terms, Privacy aur Refund policy se sehmat hoon', terms: 'Terms', privacy: 'Privacy', refund: 'Refund',
    payBtn: 'Secure payment — ₹{p}', paying: 'Payment khul raha hai…', secure: 'Razorpay se secure · UPI, card, netbanking',
    errName: 'Aapka naam daalein (kam se kam 2 letters).', errQuestion: 'Pehle apna sawaal chuniye.', errDob: 'Aapki sahi janm tithi chunein.', errTime: 'Aapka janm samay chunein (ghanta, minute, AM/PM), ya "exact birth time nahi pata" tick karein.', errPlace: 'Aapka janm sthan list se chunein.', errEmail: 'Aapka sahi email daalein.', errPhone: 'Aapka sahi 10-digit mobile number daalein.', errConsent: 'Please 18+ aur policies ki sehmati dein.',
    errGeneric: 'Kuch gadbad hui. Please dobara koshish karein.', retry: 'Dobara koshish karein',
    resume: 'apni reading phir se dekhein', editD: 'Details badlein', fresh: 'Nayi reading', sample: 'Sample reading dekhein', other: 'Aur reports dekhein', tapOpen: 'Chrome mein kholein',
  },
  en: {
    badge: 'KP Astrology · From your birth chart',
    h1a: 'Secretly find out —', h1b: 'what is he really thinking about you?',
    sub: 'Waiting for his text? Trying to understand his silence? Your own birth chart shows the hidden signals of love, attraction and connection.',
    cta: 'Reveal it now', ctaNote: '2 minutes · completely private · instant result',
    trust: ['He will never know. We contact no one', 'Only your birth details are needed', 'No fear, no expensive remedies'],
    howT: 'How it works', how: [['Enter your birth details', 'Only your date, time and place. Nothing about him.'], ['Two quick questions', 'Your relationship status and your biggest question.'], ['See your reading', 'The first part is free. The full reading opens after a small payment.']],
    seeT: 'What your reading includes', see: ['What he is like, from your chart', 'What is going on between you two', 'What he may think about you when you are apart', 'The dream he may carry, and what holds you back', 'An answer to your question', 'What may happen between you two next, with dates', 'What you can do now — 5 steps'],
    faqT: 'Frequently asked questions', faq: [
      ['Can this really read his mind?', 'No — nobody can. This is an astrological reading of your own birth chart: its love houses and running periods describe how the connection tends to feel and where it may head. It is guidance for reflection, not a guarantee.'],
      ['What do I get for free?', 'A personalised first part (about 30%) is free. The rest unlocks after a one-time payment. You see the price before you pay.'],
      ['What do I get after paying?', 'The full reading opens instantly, a link is emailed to you and you can download a PDF.'],
      ['Will he find out?', 'No. We never ask for his name or number and never contact him. Your reading opens only through your own private link.'],
      ['Is my data safe?', 'Your details are used only to build your chart. Payment is handled by Razorpay (UPI, card, netbanking).'],
    ],
    disc: 'This service is astrology-based guidance and entertainment. It does not guarantee anyone’s thoughts or your future, and it is not medical, legal or financial advice.',
    d_title: 'First, let us build your chart', d_sub: 'We only need your details. Nothing about him.',
    name: 'Your name', about: 'Who is on your mind?', he: 'Him', she: 'Her',
    dob: 'Your date of birth', tob: 'Your time of birth', place: 'Your place of birth', placeHint: 'Pick your city from the list',
    next: 'Continue', back: 'Back',
    s_title: 'Tell us about your heart', s_q: 'Are you in a relationship right now?', yes: 'Yes', no: 'No',
    dur_t: 'How long have you been together?', dur_sub: 'An estimate is fine.', years: 'Years', months: 'Months', days: 'Days',
    crush_t: 'Do you have a crush on someone?', crush_sub: 'This makes your reading more personal.', cont: 'Continue',
    q_title: 'What is your biggest question?', q_sub: 'Your reading will answer this.',
    qs: {
      he: { thinking_of_me: 'Is he thinking about me right now?', loves_me: 'Does he truly love me?', likes_me: 'Does he like me too?', serious: 'Is he serious about me?', will_marry: 'Are we moving towards marriage?', will_unite: 'Will we be together, or will he come back?', why_distant: 'Why has he become distant?', meet_someone: 'When could love come into my life?', marriage_me: 'What does my chart say about marriage?' },
      she: { thinking_of_me: 'Is she thinking about me right now?', loves_me: 'Does she truly love me?', likes_me: 'Does she like me too?', serious: 'Is she serious about me?', will_marry: 'Are we moving towards marriage?', will_unite: 'Will we be together, or will she come back?', why_distant: 'Why has she become distant?', meet_someone: 'When could love come into my life?', marriage_me: 'What does my chart say about marriage?' },
    },
    reveal: 'Show my reading',
    load: ['Building your KP chart…', 'Checking Venus and Moon…', 'Reading the 5th, 7th and 11th house sub lords…', 'Writing your reading…'],
    t_ready: 'your reading is ready', t_free: 'Free part', t_pct: '30% unlocked — 70% locked',
    t_locked: 'In the full reading — locked', unlock: 'Unlock full reading — ₹{p}', unlockSub: 'One-time payment · instant access · PDF + email link',
    lockHead: 'Stopped here?', lockText: 'Pay ₹{p} once and the rest of your reading is written from your own chart right away.',
    chart: 'Your chart', moon: 'Moon sign', nak: 'Nakshatra', lagna: 'Lagna',
    pay_t: 'Unlock your full reading', pay_sub: 'We also email you the link so you never lose your reading.',
    email: 'Your email', phone: 'Your mobile number (10 digits)', age: 'I am 18 or older', agree: 'I agree to the Terms, Privacy and Refund policy', terms: 'Terms', privacy: 'Privacy', refund: 'Refund',
    payBtn: 'Pay securely — ₹{p}', paying: 'Opening payment…', secure: 'Secured by Razorpay · UPI, card, netbanking',
    errName: 'Enter your name (at least 2 letters).', errQuestion: 'Choose your question first.', errDob: 'Choose a valid date of birth.', errTime: 'Choose your birth time (hour, minute, AM/PM), or tick the box if you don’t know it.', errPlace: 'Pick your birth place from the list.', errEmail: 'Enter a valid email.', errPhone: 'Enter a valid 10-digit mobile number.', errConsent: 'Please confirm you are 18+ and agree to the policies.',
    errGeneric: 'Something went wrong. Please try again.', retry: 'Try again',
    resume: 'see your reading again', editD: 'Edit details', fresh: 'New reading', sample: 'See a sample reading', other: 'See more reports', tapOpen: 'Open in Chrome',
  },
} as const;
type Copy = (typeof COPY)['hn'];
type Label = MindQuestion | 'likes_me' | 'marriage_me';
/** The questions that fit her situation: [what the server is asked, how it is worded]. */
function questionsFor(inRelationship: boolean | null, crush: boolean | null): [MindQuestion, Label][] {
  if (inRelationship) return [['thinking_of_me', 'thinking_of_me'], ['loves_me', 'loves_me'], ['serious', 'serious'], ['will_marry', 'will_marry'], ['why_distant', 'why_distant']];
  if (crush === false) return [['meet_someone', 'meet_someone'], ['will_marry', 'marriage_me'], ['will_unite', 'will_unite']];
  return [['thinking_of_me', 'thinking_of_me'], ['loves_me', 'likes_me'], ['will_unite', 'will_unite'], ['why_distant', 'why_distant'], ['will_marry', 'will_marry']];
}
const FILLER_EN = 'The rest of your reading opens here after the unlock. It looks at your love houses, Venus and Moon, and the period you are in now, and then turns to the question you asked. The dates of your favourable periods and the next steps are also part of this section.';
const FILLER = 'Aapke chart ke saatve ghar ka sub lord is baat ka saaf ishara deta hai ki woh aapke baare mein tab kya mehsoos karte hain jab aap saath nahi hote. Dasha ki yeh avadhi unke vichaaron mein ek khaas badlaav dikhati hai aur isi se aapke sawaal ka jawab judta hai. Is hisse mein exact tareekhein aur aage ke kadam bhi likhe hain.';

const sel = 'w-full min-h-[48px] px-3 rounded-xl bg-space-900/65 border border-cosmic-text/20 text-base text-cosmic-text';
const inp = 'w-full min-h-[48px] px-3.5 rounded-xl bg-space-900/65 border text-base text-cosmic-text placeholder:text-muted/70';

function Hearts() {
  const items = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ left: 4 + i * 11, size: 14 + (i % 4) * 7, dur: 9 + (i % 5) * 2.2, delay: (i * 1.3) % 7 })), []);
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none">
      {items.map((h, i) => (
        <Heart key={i} className="vp-heart fill-current" style={{ left: `${h.left}%`, width: h.size, height: h.size, animationDuration: `${h.dur}s`, animationDelay: `${h.delay}s` }} />
      ))}
    </div>
  );
}

export function Sheet({ title, sub, onClose, children }: { title: string; sub?: string; onClose?: () => void; children: React.ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-space-900/85 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-space-800 border border-pink-400/25 shadow-2xl p-5 space-y-4 text-cosmic-text" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold">{title}</h2>
            {sub && <p className="text-sm text-muted mt-1">{sub}</p>}
          </div>
          {onClose && (
            <button type="button" aria-label="Close" onClick={onClose} className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 inline-flex items-center justify-center text-muted cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

function restoreDraft(): Draft {
    const saved = store.get<(Draft & { savedAt?: number }) | null>('vp_mind2', null);
  // Drafts from when "I don't know my birth time" was ticked by default: ask for the time again.
  if (saved && saved.savedAt && Date.now() - saved.savedAt < 6 * 3600 * 1000 && saved.stage !== 'teaser' && saved.timeUnknown && saved.tob.hour === '12' && saved.tob.minute === '00') return { ...blank(), ...saved, tob: blank().tob, timeUnknown: false, stage: saved.stage === 'hero' ? 'hero' : 'details' };
  if (saved && saved.savedAt && Date.now() - saved.savedAt < 6 * 3600 * 1000 && (saved.stage === 'teaser' ? saved.teaser : true)) return { ...blank(), ...saved, stage: saved.stage === 'loading' ? 'question' : saved.stage };
  return blank();
}

// History key of the page the visitor loaded or refreshed. Any other key means they tapped a link (logo, "home"), so show the landing page.
const BOOT_KEY: string = (window.history.state as { key?: string } | null)?.key ?? 'default';

export default function MindPage() {
  const { key: navKey } = useLocation();
  const { lang, t } = useI18n();
  const [params] = useSearchParams();
  const payFailed = params.get('failed') === '1';
  const { config } = useConfig();
  const c: Copy = (lang === 'en' ? COPY.en : { ...COPY.hn, ...pack(lang)?.mind }) as unknown as Copy;
  const price = config.products?.mind?.price || 21;
  const P = (s: string): string => s.replace(/\{p\}/g, String(price));
  const reportLang: Lang = lang;

  const [d, setD] = useState<Draft>(() => {
    const restored = restoreDraft();
    if (tappedEarly()) return { ...restored, stage: 'details' };
    return navKey === BOOT_KEY ? restored : { ...restored, stage: 'hero' };
  });
  useEffect(clearEarlyTap, []);
  const lastNav = useRef(navKey);
  useEffect(() => {
    if (lastNav.current === navKey) return;
    lastNav.current = navKey;
    setErr(null); setShowDur(false); setShowCrush(false); setShowPay(false);
    setD((x) => ({ ...x, stage: 'hero' }));
    window.scrollTo({ top: 0 });
  }, [navKey]);
  const { flagged, flag, clearFlag } = useFlag();
  const patch = (p: Partial<Draft>): void => { clearFlag(); setD((x) => ({ ...x, ...p })); };
  useEffect(() => { store.set('vp_mind2', { ...d, savedAt: Date.now() }); }, [d]);

  const [err, setErr] = useState<string | null>(null);
  const [showDur, setShowDur] = useState(false);
  const [showCrush, setShowCrush] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [age, setAge] = useState(false);
  const [terms, setTerms] = useState(false);
  const [policy, setPolicy] = useState<PolicyType | null>(null);
  const [loadIdx, setLoadIdx] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);

  const go = (stage: Stage): void => { setErr(null); patch({ stage }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  useEffect(() => { track('ViewContent', { content_ids: ['mind'], content_type: 'product', value: price, currency: 'INR' }); }, [price]);
  useEffect(() => {
    if (d.stage !== 'loading') return;
    const t = window.setInterval(() => setLoadIdx((i) => Math.min(i + 1, c.load.length - 1)), 2200);
    return () => window.clearInterval(t);
  }, [d.stage, c.load.length]);

  const dobISO = datePartsToISO(d.dob);
  const buildInput = (withTeaser = false): ReportInput | null => {
    if (!dobISO || !d.place || d.question === null || d.inRelationship === null) return null;
    return {
      product: 'mind',
      person: { name: d.name.trim(), gender: d.about === 'he' ? 'female' : 'other', date: dobISO, time: d.timeUnknown ? null : timePartsTo24(d.tob), placeId: d.place.id },
      status: d.inRelationship ? 'relationship' : 'single',
      ...(d.inRelationship ? { duration: { years: d.years, months: d.months, days: d.days } } : { crush: !!d.crush }),
      about: d.about,
      question: d.question,
      ...(withTeaser && d.teaser ? { teaser: d.teaser.sections.slice(0, 2) } : {}),
    };
  };

  const submitDetails = (): void => {
    setErr(null);
    if (d.name.trim().length < 2) return flag('name', c.errName);
    if (!dobISO) return flag('dob', c.errDob);
    if (!d.timeUnknown && !timeComplete(d.tob)) return flag('time', c.errTime);
    if (!d.place) return flag('place', c.errPlace);
    go('status');
  };
  const chooseStatus = (yes: boolean): void => { patch({ inRelationship: yes, question: null }); setErr(null); if (yes) setShowDur(true); else setShowCrush(true); };

  const reveal = async (): Promise<void> => {
    const input = buildInput();
    if (!input) return setErr(c.errGeneric);
    setErr(null); setLoadIdx(0); patch({ stage: 'loading' }); window.scrollTo({ top: 0 });
    const started = Date.now();
    try {
      const teaser = await api.mindTeaser(input, reportLang);
      const wait = Math.max(0, 5200 - (Date.now() - started)); // let the build-up play so the reveal feels earned
      await new Promise((r) => setTimeout(r, wait));
      setD((x) => ({ ...x, teaser, stage: x.stage === 'loading' ? 'teaser' : x.stage }));
      trackLeadOnce('mind');
    } catch (e) {
      setD((x) => ({ ...x, stage: x.stage === 'loading' ? 'question' : x.stage }));
      setErr(e instanceof ApiError ? e.message : c.errGeneric);
    }
  };

  const pay = async (): Promise<void> => {
    const email = d.email.trim().toLowerCase();
    const phone = d.phone.replace(/\D/g, '').slice(-10);
    if (d.name.trim().length < 2) return flag('payname', c.errName);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return flag('email', c.errEmail);
    if (!/^[6-9]\d{9}$/.test(phone)) return flag('phone', c.errPhone);
    if (!age) return flag('age', c.errConsent);
    if (!terms) return flag('terms', c.errConsent);
    const input = buildInput(true);
    if (!input) return setErr(c.errGeneric);
    setErr(null); setBusy(true);
    try {
      const order = await api.createOrder({ input, customer: { name: d.name.trim(), email, phone }, language: reportLang, consent: { terms: true, age18: true }, shownPrice: price, addonOf: null, tracking: trackingForOrder() });
      store.set('vp_pending', { orderId: order.orderId, accessKey: order.accessKey, product: 'mind' });
      track('InitiateCheckout', { value: order.amount, currency: 'INR', content_ids: ['mind'] });
      if (order.mode === 'demo') {
        const r = await api.demoComplete(order.orderId, order.accessKey);
        location.assign(r.redirect);
        return;
      }
      await openCheckout(order, () => setBusy(false), (m) => { setBusy(false); setErr(m); });
    } catch (e) {
      setBusy(false);
      setErr(e instanceof ApiError ? e.message : c.errGeneric);
    }
  };

  // Save contact details as soon as they are valid so a drop-off at payment can be followed up.
  const leadKey = useRef('');
  useEffect(() => {
    if (!showPay) return;
    const email = d.email.trim().toLowerCase(), phone = d.phone.replace(/\D/g, '').slice(-10);
    if (d.name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[6-9]\d{9}$/.test(phone)) return;
    const key = `${email}|${phone}`;
    if (leadKey.current === key) return;
    const tm = window.setTimeout(() => { leadKey.current = key; api.lead({ product: 'mind', name: d.name.trim(), email, phone, language: reportLang }).catch(() => { leadKey.current = ''; }); }, 1500);
    return () => window.clearTimeout(tm);
  }, [showPay, d.name, d.email, d.phone, reportLang]);

  const first = d.name.trim().split(/\s+/)[0] || '';
  const card = 'rounded-3xl border border-pink-300/20 bg-space-800/70 backdrop-blur p-5 sm:p-6 space-y-5';
  const primary = 'w-full min-h-[54px] rounded-2xl vp-cta-love font-semibold text-lg cursor-pointer disabled:opacity-60';

  /* ---------------- HERO ---------------- */
  if (d.stage === 'hero') {
    return (
      <div ref={topRef} className="text-cosmic-text">
        <section className="relative overflow-hidden" style={{ background: 'radial-gradient(120% 80% at 50% 0%, rgba(236,72,153,.34), rgba(190,24,93,.18) 45%, transparent 75%)' }}>
          <Hearts />
          <div className="relative max-w-[640px] mx-auto px-5 pt-8 pb-10 text-center space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/15 border border-pink-300/30 text-pink-200 text-sm font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> {c.badge}
            </span>
            <h1 className="font-display font-semibold leading-[1.1] text-[2.15rem] sm:text-5xl">
              {c.h1a} <span className="bg-gradient-to-r from-pink-300 via-rose-300 to-gold-light bg-clip-text text-transparent">{c.h1b}</span>
            </h1>
            <p className="text-base sm:text-lg text-cosmic-text/85">{P(c.sub)}</p>
            <button type="button" onClick={() => go('details')} className={`${primary} max-w-sm mx-auto flex items-center justify-center gap-2`}>
              <Heart className="w-5 h-5 fill-current" /> {c.cta} <ChevronRight className="w-5 h-5" />
            </button>
            {d.teaser && (
              <button type="button" onClick={() => go('teaser')} className="min-h-[48px] px-5 rounded-xl border border-pink-300/40 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"><Heart className="w-4 h-4 text-pink-300 fill-current" />{first ? `${first}, ` : ''}{c.resume}</button>
            )}
            <p className="text-sm text-muted">{c.ctaNote}</p>
            <ul className="flex flex-col sm:flex-row sm:justify-center gap-2 pt-2 text-sm text-cosmic-text/85">
              {c.trust.map((t) => (<li key={t} className="inline-flex items-center justify-center gap-1.5"><ShieldCheck className="w-4 h-4 text-gold shrink-0" />{t}</li>))}
            </ul>
          </div>
        </section>

        <Reviews product="mind" />
        <div className="max-w-[640px] mx-auto px-5 py-8 space-y-10">
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-center">{c.howT}</h2>
            <ol className="space-y-3">
              {c.how.map(([t, s], i) => (
                <li key={t} className="flex gap-3 rounded-2xl border border-pink-300/15 bg-space-800/60 p-4">
                  <span className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-pink-400 to-violet text-white font-bold inline-flex items-center justify-center">{i + 1}</span>
                  <div><div className="font-semibold">{t}</div><div className="text-sm text-muted">{P(s)}</div></div>
                </li>
              ))}
            </ol>
          </section>
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-center">{c.seeT}</h2>
            <ul className="space-y-2">
              {c.see.map((t) => (<li key={t} className="flex items-start gap-2.5 text-cosmic-text/90"><Star className="w-4 h-4 mt-1 text-gold shrink-0" /><span>{t}</span></li>))}
            </ul>
            <button type="button" onClick={() => go('details')} className={`${primary} flex items-center justify-center gap-2`}><Heart className="w-5 h-5 fill-current" /> {c.cta}</button>
            <p className="text-center"><Link to="/sample/love" className="text-sm text-gold-light underline underline-offset-4 inline-flex items-center gap-1.5 min-h-[44px]"><FileText className="w-4 h-4" />{c.sample}</Link></p>
          </section>
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-center">{c.faqT}</h2>
            {c.faq.map(([q, a]) => (
              <details key={q} className="rounded-2xl border border-cosmic-text/12 bg-space-800/60 p-4 group">
                <summary className="font-semibold cursor-pointer list-none flex justify-between gap-3 min-h-[28px]">{q}<ChevronRight className="w-5 h-5 shrink-0 transition-transform group-open:rotate-90" /></summary>
                <p className="text-sm text-muted mt-2">{P(a)}</p>
              </details>
            ))}
          </section>
          <p className="text-xs text-muted text-center">{c.disc}</p>
          <p className="text-center text-sm"><Link to="/reports" className="text-gold-light underline underline-offset-4 min-h-[44px] inline-flex items-center">{c.other}</Link></p>
        </div>
      </div>
    );
  }

  /* ---------------- WIZARD / TEASER ---------------- */
  const stepNo = d.stage === 'details' ? 1 : d.stage === 'status' ? 2 : d.stage === 'question' ? 3 : 3;
  return (
    <div className="max-w-[560px] mx-auto px-4 py-6 text-cosmic-text space-y-5">
      {payFailed && <div role="alert" className="rounded-2xl bg-gold/15 border border-gold/40 p-4 text-sm text-gold-light">{t('flow.failedBanner')}</div>}

      {d.stage !== 'teaser' && d.stage !== 'loading' && (
        <div className="flex items-center gap-2" aria-label={`Step ${stepNo} of 3`}>
          {[1, 2, 3].map((n) => (<span key={n} className={`h-1.5 flex-1 rounded-full ${n <= stepNo ? 'bg-gradient-to-r from-pink-400 to-violet' : 'bg-cosmic-text/15'}`} />))}
        </div>
      )}

      {err && <div role="alert" className="rounded-xl bg-red-500/15 border border-red-400/40 p-3.5 text-sm text-red-200 font-medium [overflow-wrap:anywhere]">{err}</div>}

      {d.stage === 'details' && (
        <div className={card}>
          <div onClick={() => document.getElementById('mn-name')?.focus()}><h1 className="font-display text-3xl font-semibold">{c.d_title}</h1><p className="mt-2.5 flex items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2.5 text-sm font-semibold text-gold-light"><ShieldCheck className="w-5 h-5 shrink-0" />{c.d_sub}</p></div>
          <Field name="name" flagged={flagged}><div className="space-y-1.5">
            <label htmlFor="mn-name" className="block text-sm font-medium">{c.name}</label>
            <input id="mn-name" autoComplete="given-name" value={d.name} onChange={(e) => patch({ name: e.target.value })} className={`${inp} border-cosmic-text/20`} />
          </div></Field>
          <Field name="dob" flagged={flagged}><DateSelects label={c.dob} value={d.dob} onChange={(v) => patch({ dob: v })} /></Field>
          <Field name="time" flagged={flagged}><TimeSelects label={c.tob} value={d.tob} onChange={(v) => patch({ tob: v })} unknown={d.timeUnknown} onUnknownChange={(u) => patch({ timeUnknown: u })} dateValue={d.dob} /></Field>
          <Field name="place" flagged={flagged}><PlaceAutocomplete label={c.place} hint={c.placeHint} value={d.place} onChange={(p) => patch({ place: p })} /></Field>
          <button type="button" onClick={submitDetails} className={primary}>{c.next}</button>
        </div>
      )}

      {d.stage === 'status' && (
        <div className={card}>
          <h1 className="font-display text-3xl font-semibold">{c.s_title}</h1>
          <div className="space-y-1.5">
            <span className="block text-sm font-medium">{c.about}</span>
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-space-900/60 p-1">
              {(['he', 'she'] as const).map((k) => (<button key={k} type="button" aria-pressed={d.about === k} onClick={() => patch({ about: k })} className={`min-h-[44px] rounded-xl font-semibold cursor-pointer ${d.about === k ? 'bg-pink-500/90 text-white' : 'text-cosmic-text/80'}`}>{c[k]}</button>))}
            </div>
          </div>
          <p className="text-lg">{c.s_q}</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => chooseStatus(true)} className={`min-h-[64px] rounded-2xl text-lg font-semibold border cursor-pointer ${d.inRelationship === true ? 'bg-gradient-to-r from-pink-500 to-violet text-white border-transparent' : 'bg-space-900/50 border-cosmic-text/20'}`}>{c.yes}</button>
            <button type="button" onClick={() => chooseStatus(false)} className={`min-h-[64px] rounded-2xl text-lg font-semibold border cursor-pointer ${d.inRelationship === false ? 'bg-gradient-to-r from-pink-500 to-violet text-white border-transparent' : 'bg-space-900/50 border-cosmic-text/20'}`}>{c.no}</button>
          </div>
          <button type="button" onClick={() => go('details')} className="text-sm text-muted underline min-h-[44px] cursor-pointer">{c.back}</button>
        </div>
      )}

      {d.stage === 'question' && (
        <div className={card}>
          <div><h1 className="font-display text-3xl font-semibold">{c.q_title}</h1><p className="text-sm text-muted mt-1">{c.q_sub}</p></div>
          <Field name="question" flagged={flagged}><div className="space-y-2.5">
            {questionsFor(d.inRelationship, d.crush).map(([q, label]) => (
              <button key={q} type="button" aria-pressed={d.question === q} onClick={() => patch({ question: q })} className={`w-full text-left min-h-[56px] px-4 py-3 rounded-2xl border font-medium cursor-pointer ${d.question === q ? 'bg-gradient-to-r from-pink-500/90 to-violet/90 text-white border-transparent' : 'bg-space-900/50 border-cosmic-text/20'}`}>{c.qs[d.about][label]}</button>
            ))}
          </div></Field>
          <button type="button" onClick={() => (d.question ? void reveal() : flag('question', c.errQuestion))} className={primary}>{c.reveal}</button>
          <button type="button" onClick={() => go('status')} className="text-sm text-muted underline min-h-[44px] cursor-pointer">{c.back}</button>
        </div>
      )}

      {d.stage === 'loading' && (
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-6" role="status" aria-live="polite">
          <div className="relative w-24 h-24"><Heart className="absolute inset-0 w-24 h-24 text-pink-400 fill-current animate-pulse" /><Sparkles className="absolute -right-2 -top-2 w-7 h-7 text-gold animate-pulse" /></div>
          <p className="font-display text-2xl">{c.load[loadIdx]}</p>
          <div className="w-56 h-1.5 rounded-full bg-cosmic-text/15 overflow-hidden"><div className="h-full bg-gradient-to-r from-pink-400 to-violet transition-all duration-[2200ms]" style={{ width: `${((loadIdx + 1) / c.load.length) * 100}%` }} /></div>
        </div>
      )}

      {d.stage === 'teaser' && d.teaser && (
        <div className="space-y-5 pb-28">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 text-pink-200 text-sm font-semibold"><Heart className="w-4 h-4 fill-current" />{first && `${first}, `}{c.t_ready}</div>
            {!d.teaser.kundli && (
            <div className="flex flex-wrap justify-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-violet/20 border border-violet/40">{c.moon}: {d.teaser.facts.moonSign}</span>
              <span className="px-2.5 py-1 rounded-full bg-violet/20 border border-violet/40">{c.nak}: {d.teaser.facts.nakshatra}</span>
              {d.teaser.facts.lagna && <span className="px-2.5 py-1 rounded-full bg-violet/20 border border-violet/40">{c.lagna}: {d.teaser.facts.lagna}</span>}
            </div>
            )}
            <div className="mx-auto max-w-xs"><div className="h-2 rounded-full bg-cosmic-text/15 overflow-hidden"><div className="h-full w-[30%] bg-gradient-to-r from-pink-400 to-gold" /></div><p className="text-xs text-muted mt-1">{c.t_pct}</p></div>
          </div>

          {d.teaser.kundli && <KundliCard facts={d.teaser.kundli} name={first} lang={lang} />}

          {d.teaser.sections.map((s, i) => (
            <article key={i} className="rounded-3xl border border-pink-300/25 bg-gradient-to-b from-pink-500/10 to-space-800/70 p-5 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-pink-200">{c.t_free}</div>
              <h2 className="font-display text-2xl font-semibold">{s.title}</h2>
              {s.body.split(/\n\s*\n/).map((p, j) => (<p key={j} className={p.startsWith('✦') ? 'text-sm text-gold-light/90 pt-1' : 'text-[1.05rem] text-cosmic-text/95 leading-relaxed'}>{p.startsWith('✦') ? phrase(p, lang) : p}</p>))}
            </article>
          ))}

          <div className="relative rounded-3xl border border-cosmic-text/15 overflow-hidden">
            <div className="p-5 space-y-5" aria-hidden="true">
              {d.teaser.locked.slice(0, 4).map((s) => (
                <div key={s.id} className="space-y-2">
                  <div className="flex items-center gap-2"><Lock className="w-4 h-4 text-gold" /><h3 className="font-display text-xl font-semibold">{s.title}</h3></div>
                  <p className="vp-blur-lock text-cosmic-text/90 leading-relaxed">{lang === 'en' ? FILLER_EN : pack(lang) ? `${c.faq[0][1]} ${c.disc} ${c.faq[1][1]}` : FILLER}</p>
                </div>
              ))}
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 gap-3 bg-gradient-to-b from-space-900/40 via-space-900/80 to-space-900/95">
              <Lock className="w-9 h-9 text-gold" />
              <p className="font-display text-2xl font-semibold">{c.lockHead}</p>
              <p className="text-sm text-cosmic-text/85 max-w-xs">{P(c.lockText)}</p>
              <button type="button" onClick={() => { setShowPay(true); setErr(null); }} className={`${primary} max-w-xs`}>{P(c.unlock)}</button>
              <p className="text-xs text-muted">{P(c.unlockSub)}</p>
            </div>
          </div>
          <ul className="space-y-1 text-sm text-muted" aria-label={c.t_locked}>
            {d.teaser.locked.slice(4).map((s) => (<li key={s.id} className="flex items-center gap-2"><Lock className="w-3.5 h-3.5 text-gold shrink-0" />{s.title}</li>))}
          </ul>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => { patch({ teaser: null }); go('details'); }} className="min-h-[48px] rounded-xl border border-cosmic-text/25 text-sm font-semibold cursor-pointer">{c.editD}</button>
            <button type="button" onClick={() => { setD(blank()); setAge(false); setTerms(false); go('details'); }} className="min-h-[48px] rounded-xl border border-cosmic-text/25 text-sm font-semibold cursor-pointer">{c.fresh}</button>
          </div>
          <p className="text-xs text-muted text-center">{c.disc}</p>

          <div className="fixed bottom-0 inset-x-0 z-40 p-3 bg-space-900/92 backdrop-blur border-t border-pink-300/20">
            <button type="button" onClick={() => { setShowPay(true); setErr(null); }} className={`${primary} max-w-[560px] mx-auto flex items-center justify-center gap-2`}><Lock className="w-5 h-5" /> {P(c.unlock)}</button>
          </div>
        </div>
      )}

      {showDur && (
        <Sheet title={c.dur_t} sub={c.dur_sub} onClose={() => setShowDur(false)}>
          <div className="grid grid-cols-3 gap-2">
            {([['years', c.years, 60], ['months', c.months, 11], ['days', c.days, 30]] as const).map(([k, label, max]) => (
              <label key={k} className="space-y-1 text-sm font-medium">{label}
                <select className={sel} value={d[k]} onChange={(e) => patch({ [k]: Number(e.target.value) } as Partial<Draft>)}>
                  {Array.from({ length: max + 1 }, (_, i) => (<option key={i} value={i}>{i}</option>))}
                </select>
              </label>
            ))}
          </div>
          <button type="button" className={primary} onClick={() => { setShowDur(false); go('question'); }}>{c.cont}</button>
        </Sheet>
      )}
      {showCrush && (
        <Sheet title={c.crush_t} sub={c.crush_sub} onClose={() => setShowCrush(false)}>
          <div className="grid grid-cols-2 gap-3">
            {[true, false].map((v) => (
              <button key={String(v)} type="button" onClick={() => { patch({ crush: v, question: null }); setShowCrush(false); go('question'); }} className="min-h-[60px] rounded-2xl text-lg font-semibold border border-cosmic-text/20 bg-space-900/50 hover:border-pink-300 cursor-pointer">{v ? c.yes : c.no}</button>
            ))}
          </div>
        </Sheet>
      )}
      {showPay && (
        <Sheet title={c.pay_t} sub={c.pay_sub} onClose={() => !busy && setShowPay(false)}>
          <div className="space-y-3">
            {d.name.trim().length < 2 && (<Field name="payname" flagged={flagged}><input aria-label={c.name} autoComplete="name" value={d.name} onChange={(e) => patch({ name: e.target.value })} placeholder={c.name} className={`${inp} border-cosmic-text/20`} /></Field>)}
            <Field name="email" flagged={flagged}><input aria-label={c.email} type="email" inputMode="email" autoComplete="email" value={d.email} onChange={(e) => patch({ email: e.target.value })} placeholder={c.email} className={`${inp} border-cosmic-text/20`} /></Field>
            <Field name="phone" flagged={flagged}><input aria-label={c.phone} type="tel" inputMode="numeric" autoComplete="tel-national" value={d.phone} onChange={(e) => patch({ phone: e.target.value })} placeholder={c.phone} className={`${inp} border-cosmic-text/20`} /></Field>
            <Field name="age" flagged={flagged}><label className="flex items-start gap-3 text-sm min-h-[44px] cursor-pointer"><input type="checkbox" checked={age} onChange={(e) => { clearFlag(); setAge(e.target.checked); }} className="mt-1 w-5 h-5 shrink-0 accent-pink-500" />{c.age}</label></Field>
            <Field name="terms" flagged={flagged}><label className="flex items-start gap-3 text-sm min-h-[44px] cursor-pointer"><input type="checkbox" checked={terms} onChange={(e) => { clearFlag(); setTerms(e.target.checked); }} className="mt-1 w-5 h-5 shrink-0 accent-pink-500" /><span>{c.agree} (<button type="button" className="underline" onClick={() => setPolicy('terms')}>{c.terms}</button>, <button type="button" className="underline" onClick={() => setPolicy('privacy')}>{c.privacy}</button>, <button type="button" className="underline" onClick={() => setPolicy('refund')}>{c.refund}</button>)</span></label></Field>
          </div>
          {err && <div role="alert" className="rounded-xl bg-red-500/15 border border-red-400/40 p-3 text-sm text-red-200 font-medium [overflow-wrap:anywhere]">{err}</div>}
          <button type="button" disabled={busy} onClick={pay} className={primary}>{busy ? (<span className="inline-flex items-center gap-2"><Loader2 className="w-5 h-5 animate-spin" />{c.paying}</span>) : P(c.payBtn)}</button>
          <p className="text-xs text-muted text-center inline-flex items-center justify-center gap-1.5 w-full"><Clock className="w-3.5 h-3.5" />{c.secure}</p>
        </Sheet>
      )}
      <PolicyModal policy={policy} onClose={() => setPolicy(null)} />
    </div>
  );
}
