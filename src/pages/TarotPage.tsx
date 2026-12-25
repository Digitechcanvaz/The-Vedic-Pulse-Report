import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Briefcase, ChevronRight, Compass, Gem, Heart, HeartCrack, Loader2, Lock, ShieldCheck, Smile, type LucideIcon } from 'lucide-react';
import { api, ApiError, type TarotCardInfo, type TarotDraw, type Lang, type TarotTopic } from '../lib/api';
import { clearEarlyTap, store, tappedEarly, trackingForOrder } from '../lib/browser';
import { track, trackLeadOnce } from '../lib/pixel';
import { openCheckout } from '../lib/razorpay';
import { pack, useI18n } from '../i18n';
import { useConfig } from '../context/ConfigContext';
import { TarotBack, TarotFace } from '../components/TarotCard';
import { Field, useFlag } from '../components/Field';
import { PolicyModal, type PolicyType } from '../components/PolicyModal';
import { Reviews } from '../components/Reviews';
import { TAROT_EXTRA } from '../i18n/tarotExtra';
import { Sheet } from './MindPage';

type Stage = 'hero' | 'ask' | 'pick' | 'reading' | 'result' | 'care';
interface Saved { stage: Stage; name: string; topic: TarotTopic | null; question: string; draw: TarotDraw | null; flipped: number; email: string; phone: string }
const KEY = 'vp_tarot';
const blank: Saved = { stage: 'hero', name: '', topic: null, question: '', draw: null, flipped: 0, email: '', phone: '' };
/** Cards dealt face down on the table: few enough to see all of them on one phone screen. The server deals them from the full shuffled deck of 78. */
const TABLE_SIZE = 24;

const COPY = {
  hn: {
    h1: 'Dil mein ek sawaal rakhiye. 6 cards chuniye.',
    sub: 'Woh kya feel karta hai? Kya woh call karega? Aage kya hoga? Deck se apne haath se cards chuniye aur dekhiye tarot kya kehta hai.',
    cta: 'Apne cards chuniye', note: 'Pehle 3 cards aur unki reading free',
    trust: ['Poori 78-card deck', 'Har baar asli random shuffle', 'Aapka sawaal private'],
    stepsT: 'Aise hota hai', steps: [['Sawaal sochiye', 'Pyaar, crush, shaadi, career. Jo dil mein hai.'], ['6 cards chuniye', '24 cards aapke saamne honge. Jo kheenche, usse touch karein.'], ['3 cards turant kholiye', 'Har card ko tap karke palatiye aur apni reading padhiye.'], ['Baaki 3 band rahenge', 'Ek baar ka payment karke unhe bhi khol sakte hain. Price pehle dikhega.']],
    askT: 'Aapka sawaal kis baare mein hai?', topics: { love: 'Main aur woh', crush: 'Mera crush', ex: 'Woh door ho gaya, ya ex', marriage: 'Shaadi', career: 'Career aur paisa', life: 'Sirf main' },
    name: 'Aapka naam', q: 'Apna sawaal likhiye (optional)',
    qPh: { love: 'Kya woh mujhe sach mein chahta hai?', crush: 'Kya use bhi main pasand hoon?', ex: 'Kya hum phir se baat karenge?', marriage: 'Kya main shaadi ke liye taiyaar hoon?', career: 'Kya mujhe job badalni chahiye?', life: 'Mujhe abhi kis baat par dhyaan dena chahiye?' },
    toDeck: 'Deck shuffle karein', errName: 'Naam daalein (kam se kam 2 letters).', errTopic: 'Pehle topic chuniye.',
    pickT: 'Ab apne cards chuniye', pickS: 'Sawaal mann mein rakhiye aur jo card kheenche, usse touch karein.', left: (n: number) => (n === 1 ? 'Bas 1 card aur' : `${n} cards aur chuniye`), auto: 'Meri taraf se chun lijiye',
    loading: ['Deck shuffle ho rahi hai…', 'Aapke 6 cards nikal rahe hain…', 'Pehle 3 cards padhe ja rahe hain…'],
    resT: (n: string) => `${n}, aapke cards aa gaye`, tap: 'Card ko tap karke palatiye', nextTap: 'Ab is card ko palatiye',
    sealedT: '3 cards abhi band hain', sealedS: 'Yeh wahi cards hain jo aapne abhi chune. Payment ke baad yahi khulenge, badlenge nahi.',
    major: 'Major Arcana: zindagi ka bada mod', suit: { cups: 'Cups: dil aur jazbaat', swords: 'Swords: soch aur sachchai', wands: 'Wands: junoon aur himmat', pentacles: 'Pentacles: paisa aur sthirta' },
    majorsLine: (n: number) => (n === 1 ? 'In mein se 1 Major Arcana card hai. Deck ke 78 mein se sirf 22 hote hain.' : `In mein se ${n} Major Arcana cards hain. Deck ke 78 mein se sirf 22 hote hain.`),
    yourQ: 'Aapka sawaal', getT: 'Poori reading mein', get: ['Teeno band cards aur unki detail mein reading', 'Aapke sawaal ka jawab, 6th card se', 'Chhe cards milkar kya kehte hain', '4 kadam jo aap abhi utha sakte hain', 'PDF aur email par link'],
    unlock: (p: number) => `3 cards kholein · ₹${p}`, once: 'Ek baar ka payment. Koi subscription nahi.', again: 'Naye cards chuniye',
    payT: 'Apne 3 cards kholiye', payS: 'Reading ka link email par bhi aayega.', email: 'Aapka email', phone: 'Aapka mobile number (10 digit)', age: 'Main 18+ hoon', agree: 'Main in policies se sehmat hoon:', terms: 'Terms', privacy: 'Privacy', refund: 'Refund',
    payBtn: (p: number) => `₹${p} pay karein aur cards kholein`, paying: 'Payment khul raha hai…', secure: 'Razorpay se secure · UPI, card, netbanking',
    errEmail: 'Sahi email daalein.', errPhone: 'Sahi 10-digit mobile number daalein.', errConsent: 'Please box tick karein.', err: 'Kuch gadbad hui. Please dobara koshish karein.', retry: 'Dobara koshish karein',
    failed: 'Payment poora nahi hua. Aapke cards waise hi rakhe hain, aap dobara koshish kar sakte hain. Agar paisa kat gaya hai to humse contact karein.',
    faqT: 'Aksar poochhe jaane wale sawaal', faq: [['Kya cards sach mein random hain?', 'Haan. Aapke chunne par poori 78-card deck shuffle hoti hai aur aapki chuni hui jagah ke cards nikalte hain. Koi card pehle se tay nahi hota.'], ['Free mein kya milta hai?', 'Pehle 3 cards aur har ek ki poori reading. Baaki 3 cards ek baar ke payment ke baad khulte hain, aur price aapko pehle saaf dikhta hai.'], ['Kya tarot kisi ke mann ki baat bata sakta hai?', 'Koi bhi kisi ka mann pakka nahi padh sakta. Tarot aapko apne rishte aur faisle ko naye nazariye se dekhne mein madad karta hai.'], ['Payment safe hai?', 'Haan, payment Razorpay se hota hai: UPI, card ya netbanking.']],
    disc: 'Tarot reading guidance aur manoranjan ke liye hai. Yeh kisi ghatna ya kisi ki feelings ki guarantee nahi deti, aur medical, legal ya financial salah nahi hai.', resume: 'Meri reading phir se dekhein',
    careT: 'Yeh cards se zyada zaroori hai', careP: 'Aapne jo likha, woh padh kar lagta hai ki aap mushkil waqt se guzar rahi hain. Iska jawab cards mein nahi hai. Aapki suraksha sabse pehle hai, aur aap akeli nahi hain. Abhi kisi se baat kijiye.', careLines: [['112', 'Emergency, agar abhi khatra hai'], ['181', 'Women helpline (India)'], ['14416', 'Tele-MANAS, mann ki baat ke liye']] as [string, string][], careEnd: 'Kisi bharosemand dost, behen ya parivaar ko bhi bataiye. Agar aap India ke bahar hain, to apne desh ka emergency number milaiye.', careBack: 'Doosra sawaal poochhna hai',
  },
  en: {
    h1: 'Hold one question in your heart. Pick 6 cards.',
    sub: 'What does he feel? Will he call? What comes next for you? Choose the cards with your own hand and see what the tarot says.',
    cta: 'Pick your cards', note: 'First 3 cards and their readings are free',
    trust: ['Full 78-card deck', 'A true random shuffle every time', 'Your question stays private'],
    stepsT: 'How it goes', steps: [['Think of your question', 'Love, a crush, marriage, career. Whatever is on your mind.'], ['Pick 6 cards', '24 cards lie in front of you. Touch the ones that pull you.'], ['Open 3 right away', 'Tap each card to turn it over and read what it says.'], ['3 stay closed', 'A one-time payment opens them too. You see the price first.']],
    askT: 'What is your question about?', topics: { love: 'Him and me', crush: 'My crush', ex: 'He went quiet, or my ex', marriage: 'Marriage', career: 'Career and money', life: 'Just me' },
    name: 'Your name', q: 'Write your question (optional)',
    qPh: { love: 'Does he truly want to be with me?', crush: 'Does he like me too?', ex: 'Will we talk again?', marriage: 'Am I ready for marriage?', career: 'Should I change my job?', life: 'What should I focus on right now?' },
    toDeck: 'Shuffle the deck', errName: 'Enter your name (at least 2 letters).', errTopic: 'Choose a topic first.',
    pickT: 'Now pick your cards', pickS: 'Keep your question in mind and touch the cards that pull you.', left: (n: number) => (n === 1 ? 'Just 1 more card' : `${n} more cards to pick`), auto: 'Pick for me',
    loading: ['Shuffling the deck…', 'Drawing your 6 cards…', 'Reading your first 3 cards…'],
    resT: (n: string) => `${n}, your cards are here`, tap: 'Tap the card to turn it over', nextTap: 'Now turn this one over',
    sealedT: '3 cards are still closed', sealedS: 'These are the same cards you just picked. After payment these exact cards open. They never change.',
    major: 'Major Arcana: a big turning point', suit: { cups: 'Cups: heart and feelings', swords: 'Swords: thoughts and truth', wands: 'Wands: passion and courage', pentacles: 'Pentacles: money and stability' },
    majorsLine: (n: number) => (n === 1 ? '1 of these is a Major Arcana card. Only 22 of the 78 cards are.' : `${n} of these are Major Arcana cards. Only 22 of the 78 cards are.`),
    yourQ: 'Your question', getT: 'In the full reading', get: ['All three closed cards, read in detail', 'The answer to your question, from card 6', 'What the six cards say together', '4 steps you can take now', 'A PDF, and the link by email'],
    unlock: (p: number) => `Open the 3 cards · ₹${p}`, once: 'One-time payment. No subscription.', again: 'Pick new cards',
    payT: 'Open your 3 cards', payS: 'We also email you the link to your reading.', email: 'Your email', phone: 'Your mobile number (10 digits)', age: 'I am 18 or older', agree: 'I agree to these policies:', terms: 'Terms', privacy: 'Privacy', refund: 'Refund',
    payBtn: (p: number) => `Pay ₹${p} and open the cards`, paying: 'Opening payment…', secure: 'Secured by Razorpay · UPI, card, netbanking',
    errEmail: 'Enter a valid email.', errPhone: 'Enter a valid 10-digit mobile number.', errConsent: 'Please tick the box.', err: 'Something went wrong. Please try again.', retry: 'Try again',
    failed: 'The payment did not go through. Your cards are kept as they were, so you can try again. If money was deducted, please contact us.',
    faqT: 'Common questions', faq: [['Are the cards really random?', 'Yes. When you pick, the full 78-card deck is shuffled and the cards at the places you chose are drawn. Nothing is decided in advance.'], ['What is free?', 'The first 3 cards and a full reading of each. The other 3 open after a one-time payment, and you see the price first.'], ['Can tarot tell what someone is thinking?', 'Nobody can read another person’s mind for certain. Tarot helps you look at your relationship and choices in a new way.'], ['Is payment safe?', 'Yes. Payment is handled by Razorpay: UPI, card or netbanking.']],
    disc: 'Tarot readings are for guidance and entertainment. They do not guarantee any event or anyone’s feelings, and are not medical, legal or financial advice.', resume: 'See my reading again',
    careT: 'This matters more than any card', careP: 'From what you wrote, it sounds like you may be going through something really hard. The answer to this is not in the cards. Your safety comes first, and you do not have to face it alone. Please talk to someone now.', careLines: [['112', 'Emergency, if you are in danger now'], ['181', 'Women’s helpline (India)'], ['14416', 'Tele-MANAS, for emotional support']] as [string, string][], careEnd: 'Please also tell a friend, sister or family member you trust. If you are outside India, call your local emergency number.', careBack: 'I want to ask a different question',
  },
};
const TOPIC_ICON: Record<TarotTopic, LucideIcon> = { love: Heart, crush: Smile, ex: HeartCrack, marriage: Gem, career: Briefcase, life: Compass };
const HERO_CARDS: (TarotCardInfo | null)[] = [
  null, null, null, { id: 23, name: 'Two of Cups', arcana: 'minor', suit: 'cups', number: 2 }, { id: 17, name: 'The Star', arcana: 'major', suit: null, number: 17 }, { id: 6, name: 'The Lovers', arcana: 'major', suit: null, number: 6 },
];

function Shuffling({ lines }: { lines: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = window.setInterval(() => setI((x) => Math.min(x + 1, lines.length - 1)), 1700); return () => window.clearInterval(t); }, [lines.length]);
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-10 text-center" role="status" aria-live="polite">
      <div className="relative w-28" style={{ aspectRatio: '200 / 330' }}>
        {[-1, 1, -1, 1, -1].map((s, k) => (
          <div key={k} className="trt-shuffle" style={{ '--sx': `${s * (46 + k * 6)}px`, '--sr': `${s * 9}deg`, animationDelay: `${k * 0.11}s` } as React.CSSProperties}><TarotBack className="w-full" /></div>
        ))}
      </div>
      <p className="font-display text-2xl">{lines[i]}</p>
    </div>
  );
}

export function copyFor(lang: Lang): (typeof COPY)['hn'] {
  const r = lang === 'en' ? undefined : pack(lang)?.tarot;
  if (!r) return lang === 'en' ? COPY.en : COPY.hn;
  return {
    ...COPY.hn, ...r, careLines: r.careLines as [string, string][],
    left: (n) => (n === 1 ? r.left1 : r.leftN.replace('{n}', String(n))), resT: (n) => r.resT.replace('{n}', n),
    majorsLine: (n) => (n === 1 ? r.majors1 : r.majorsN.replace('{n}', String(n))),
    unlock: (p) => r.unlock.replace('{p}', String(p)), payBtn: (p) => r.payBtn.replace('{p}', String(p)),
  };
}

export default function TarotPage() {
  const { lang } = useI18n();
  const { config } = useConfig();
  const [params] = useSearchParams();
  const c = copyFor(lang), x6 = TAROT_EXTRA[lang];
  const price = config.products?.tarot?.price || 99;

  const [s, setS] = useState<Saved>(() => {
    const v = store.get<(Saved & { at?: number }) | null>(KEY, null), early = tappedEarly();
    if (!v?.at || Date.now() - v.at > 24 * 3600 * 1000) return early ? { ...blank, stage: 'ask' } : blank;
    if (early) return { ...blank, ...v, stage: 'ask' };
    const stage: Stage = v.stage === 'result' && v.draw ? 'result' : v.stage === 'hero' ? 'hero' : 'ask';
    return { ...blank, ...v, stage };
  });
  const { flagged, flag, clearFlag } = useFlag();
  const patch = (p: Partial<Saved>): void => { clearFlag(); setS((x) => ({ ...x, ...p })); };
  useEffect(clearEarlyTap, []);
  useEffect(() => { store.set(KEY, { ...s, at: Date.now() }); }, [s]);
  useEffect(() => { track('ViewContent', { content_ids: ['tarot'], content_type: 'product', value: price, currency: 'INR' }); }, [price]);

  const [err, setErr] = useState<string | null>(null);
  const [picks, setPicks] = useState<number[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [age, setAge] = useState(false);
  const [terms, setTerms] = useState(false);
  const [policy, setPolicy] = useState<PolicyType | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const go = (stage: Stage): void => { setErr(null); patch({ stage }); window.scrollTo({ top: 0 }); };

  const startPick = (): void => {
    if (!s.topic) return flag('topic', c.errTopic);
    if (s.name.trim().length < 2) return flag('name', c.errName);
    setPicks([]);
    go('pick');
  };

  const draw = async (chosen: number[]): Promise<void> => {
    if (!s.topic) return;
    go('reading');
    const t0 = Date.now();
    try {
      const d = await api.tarotDraw({ name: s.name.trim(), topic: s.topic, question: s.question.trim(), picks: chosen, language: lang });
      await new Promise((r) => setTimeout(r, Math.max(0, 4200 - (Date.now() - t0))));
      if ('care' in d) { setS((x) => ({ ...x, draw: null, question: '', stage: 'care' })); window.scrollTo({ top: 0 }); return; }
      setS((x) => ({ ...x, draw: d, flipped: 0, stage: 'result' }));
      window.scrollTo({ top: 0 });
      trackLeadOnce('tarot');
    } catch (e) {
      setS((x) => ({ ...x, stage: 'ask' }));
      setErr(e instanceof ApiError ? e.message : c.err);
    }
  };
  const pick = (i: number): void => {
    if (picks.length >= 6) return;
    // Touching a chosen card again puts it back.
    const next = picks.includes(i) ? picks.filter((x) => x !== i) : [...picks, i];
    setPicks(next);
    if (next.length === 6) window.setTimeout(() => void draw(next), 750);
  };
  const autoPick = (): void => {
    const pool = Array.from({ length: TABLE_SIZE }, (_, i) => i).filter((i) => !picks.includes(i));
    const next = [...picks];
    while (next.length < 6) next.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    setPicks(next);
    window.setTimeout(() => void draw(next), 750);
  };
  const flip = (i: number): void => {
    if (i !== s.flipped) return;
    patch({ flipped: i + 1 });
    window.setTimeout(() => cardRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  const email = s.email.trim().toLowerCase(), phone = s.phone.replace(/\D/g, '').slice(-10);
  const contactOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && /^[6-9]\d{9}$/.test(phone);
  const leadKey = useRef('');
  useEffect(() => {
    if (!payOpen || !contactOk || leadKey.current === `${email}|${phone}`) return;
    const tm = window.setTimeout(() => { leadKey.current = `${email}|${phone}`; api.lead({ product: 'tarot', name: s.name.trim(), email, phone, language: lang }).catch(() => { leadKey.current = ''; }); }, 1500);
    return () => window.clearTimeout(tm);
  }, [payOpen, contactOk, email, phone, s.name, lang]);

  const openPay = (): void => { setErr(null); setPayOpen(true); };
  const pay = async (): Promise<void> => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return flag('email', c.errEmail);
    if (!/^[6-9]\d{9}$/.test(phone)) return flag('phone', c.errPhone);
    if (!age || !terms) return flag('terms', c.errConsent);
    if (!s.draw) return setErr(c.err);
    setErr(null); setBusy(true);
    try {
      const order = await api.createOrder({ input: { product: 'tarot', person: { name: s.name.trim() }, seal: s.draw.seal }, customer: { name: s.name.trim(), email, phone }, language: lang, consent: { terms: true, age18: true }, shownPrice: price, addonOf: null, tracking: trackingForOrder() });
      store.set('vp_pending', { orderId: order.orderId, accessKey: order.accessKey, product: 'tarot' });
      track('InitiateCheckout', { value: order.amount, currency: 'INR', content_ids: ['tarot'] });
      if (order.mode === 'demo') { location.assign((await api.demoComplete(order.orderId, order.accessKey)).redirect); return; }
      await openCheckout(order, () => setBusy(false), (m) => { setBusy(false); setErr(m); });
    } catch (e) { setBusy(false); setErr(e instanceof ApiError ? e.message : c.err); }
  };

  const cta = 'trt-cta w-full min-h-[56px] rounded-full px-6 text-lg font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60';
  const input = 'w-full min-h-[52px] px-4 rounded-2xl bg-black/30 border border-gold/30 text-base text-cosmic-text placeholder:text-cosmic-text/45 focus:border-gold focus:outline-none';
  const alert = err && <p role="alert" className="rounded-2xl bg-red-500/15 border border-red-400/40 p-3.5 text-sm text-red-100 font-medium">{err}</p>;
  const failed = params.get('failed') === '1' && <p role="alert" className="rounded-2xl bg-gold/15 border border-gold/40 p-4 text-sm text-gold-light">{c.failed}</p>;

  /* ---------- landing ---------- */
  if (s.stage === 'hero') return (
    <div className="trt-stage text-cosmic-text overflow-hidden">
      <section className="max-w-[560px] mx-auto px-5 pt-6 pb-10 text-center">
        <div className="relative mx-auto w-full max-w-[360px]" style={{ height: 'min(58vw, 215px)' }} aria-hidden>
          {HERO_CARDS.map((card, i) => (
            <div key={i} className="trt-hero-card" style={{ '--r': `${(i - 2.5) * 15}deg`, animationDelay: `${i * 0.07}s` } as React.CSSProperties}>
              {card ? <TarotFace card={card} className="w-full h-auto block" /> : <TarotBack className="w-full" />}
            </div>
          ))}
        </div>
        <h1 className="font-display font-semibold text-[2.3rem] leading-[1.08] sm:text-5xl mt-14 text-balance">{c.h1}</h1>
        <p className="mt-4 text-base sm:text-lg text-cosmic-text/85">{c.sub}</p>
        <button type="button" onClick={() => go('ask')} className={`${cta} mt-6 max-w-sm`}>{c.cta}<ChevronRight className="w-5 h-5" /></button>
        <p className="mt-3 text-sm text-gold-light">{c.note}</p>
        {s.draw && <button type="button" onClick={() => go('result')} className="mt-3 min-h-[48px] px-5 rounded-full border border-gold/50 text-sm font-semibold cursor-pointer">{c.resume}</button>}
      </section>
      <div className="max-w-[560px] mx-auto -mt-4 pb-10"><Reviews product="tarot" /></div>
      <div className="max-w-[560px] mx-auto px-5 pb-12 space-y-12">
        <section>
          <h2 className="font-display text-3xl font-semibold">{x6.ask}</h2>
          <div className="mt-4 space-y-2.5">
            {(Object.keys(TOPIC_ICON) as TarotTopic[]).map((k) => {
              const Icon = TOPIC_ICON[k];
              return <button key={k} type="button" onClick={() => { patch({ topic: k, question: c.qPh[k] }); go('ask'); }} className="w-full min-h-[56px] px-4 py-3 rounded-2xl bg-black/30 border border-gold/30 text-left font-semibold flex items-center gap-3 cursor-pointer"><Icon className="w-5 h-5 shrink-0 text-gold" /><span className="flex-1">{c.qPh[k]}</span><ChevronRight className="w-5 h-5 shrink-0 text-gold" /></button>;
            })}
          </div>
        </section>
        <section>
          <h2 className="font-display text-3xl font-semibold">{x6.posT}</h2>
          <ol className="mt-5 grid grid-cols-3 gap-x-3 gap-y-5 text-center">
            {x6.pos.map((p, i) => (
              <li key={p}><span className="block relative mx-auto max-w-[84px]">{i < 3 ? <TarotFace card={HERO_CARDS[i + 3]!} className="w-full h-auto block" /> : <><TarotBack className="w-full" /><Lock className="absolute bottom-1.5 right-1.5 w-5 h-5 p-1 rounded-full bg-gold text-space-900" /></>}</span><span className="block mt-2 text-sm font-semibold leading-tight">{i + 1}. {p}</span><span className="block mt-1 text-xs text-gold-light">{i < 3 ? x6.free : x6.after}</span></li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="font-display text-3xl font-semibold">{c.stepsT}</h2>
          <ol className="mt-4 divide-y divide-gold/15 border-y border-gold/15">
            {c.steps.map(([t, d], i) => (
              <li key={t} className="flex gap-4 py-4"><span className="font-display text-3xl text-gold leading-none w-7 shrink-0">{i + 1}</span><div><h3 className="font-semibold">{t}</h3><p className="text-sm text-cosmic-text/75 mt-0.5">{d}</p></div></li>
            ))}
          </ol>
          <button type="button" onClick={() => go('ask')} className={`${cta} mt-6`}>{c.cta}<ChevronRight className="w-5 h-5" /></button>
          <ul className="mt-5 space-y-2 text-sm text-cosmic-text/85">{c.trust.map((t) => <li key={t} className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-gold shrink-0" />{t}</li>)}</ul>
        </section>
        <section>
          <h2 className="font-display text-3xl font-semibold">{c.faqT}</h2>
          <div className="mt-3 divide-y divide-gold/15 border-y border-gold/15">
            {c.faq.map(([q, a]) => <details key={q} className="group py-3"><summary className="min-h-[44px] flex items-center justify-between gap-3 font-semibold cursor-pointer list-none">{q}<ChevronRight className="w-5 h-5 shrink-0 text-gold transition-transform group-open:rotate-90" /></summary><p className="text-sm text-cosmic-text/80 pb-2">{a}</p></details>)}
          </div>
        </section>
        <p className="text-xs text-cosmic-text/65">{c.disc}</p>
      </div>
    </div>
  );

  /* ---------- question ---------- */
  if (s.stage === 'ask') return (
    <div className="trt-stage text-cosmic-text">
      <div className="max-w-[520px] mx-auto px-5 py-7 space-y-6 min-h-[80vh]">
        {failed}
        <h1 className="font-display text-3xl font-semibold">{c.askT}</h1>
        <Field name="topic" flagged={flagged}><div className="grid grid-cols-2 gap-2.5">
          {(Object.keys(TOPIC_ICON) as TarotTopic[]).map((k) => {
            const Icon = TOPIC_ICON[k], on = s.topic === k;
            return <button key={k} type="button" aria-pressed={on} onClick={() => { setErr(null); patch({ topic: k }); }} className={`min-h-[64px] px-3.5 rounded-2xl border text-left font-semibold flex items-center gap-2.5 cursor-pointer transition-colors ${on ? 'bg-gold text-space-900 border-gold' : 'bg-black/25 border-gold/25'}`}><Icon className={`w-5 h-5 shrink-0 ${on ? '' : 'text-gold'}`} />{c.topics[k]}</button>;
          })}
        </div></Field>
        <Field name="name" flagged={flagged}><label className="block space-y-1.5 text-sm font-medium">{c.name}<input value={s.name} maxLength={60} autoComplete="given-name" onChange={(e) => patch({ name: e.target.value })} className={input} /></label></Field>
        <label className="block space-y-1.5 text-sm font-medium">{c.q}<textarea value={s.question} rows={2} maxLength={160} onChange={(e) => patch({ question: e.target.value })} placeholder={c.qPh[s.topic ?? 'love']} className={`${input} py-3 resize-none`} /></label>
        {alert}
        <button type="button" onClick={startPick} className={cta}>{c.toDeck}</button>
      </div>
    </div>
  );

  /* ---------- pick from the deck ---------- */
  if (s.stage === 'pick') return (
    <div className="trt-stage text-cosmic-text">
      <div className="px-4 pt-4 pb-3 text-center min-h-[80vh]">
        <h1 className="font-display text-[1.75rem] leading-tight font-semibold">{c.pickT}</h1>
        <p className="text-sm text-cosmic-text/80 mt-1">{c.pickS}</p>
        <div className="mt-3 flex items-center justify-center gap-3">
          <span className="flex gap-1.5" aria-hidden>{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`w-2.5 h-2.5 rounded-full border border-gold transition-colors ${i < picks.length ? 'bg-gold' : ''}`} />)}</span>
          <p className="font-semibold text-gold-light" aria-live="polite">{picks.length < 6 ? c.left(6 - picks.length) : c.loading[1]}</p>
        </div>
        <div className="trt-table mt-4">
          {Array.from({ length: TABLE_SIZE }, (_, i) => {
            const n = picks.indexOf(i) + 1;
            return (
              <button key={i} type="button" aria-pressed={n > 0} aria-label={`Card ${i + 1}`} disabled={picks.length >= 6} data-on={n > 0 ? '1' : '0'} onClick={() => pick(i)} style={{ animationDelay: `${i * 0.03}s` }}>
                <TarotBack className="w-full" />{n > 0 && <span className="trt-num">{n}</span>}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={autoPick} disabled={picks.length >= 6} className="mt-2 min-h-[48px] px-4 text-sm font-semibold underline underline-offset-4 cursor-pointer">{c.auto}</button>
      </div>
    </div>
  );

  /* ---------- support instead of a reading: nothing is sold here ---------- */
  if (s.stage === 'care') return (
    <div className="trt-stage text-cosmic-text">
      <div className="max-w-[520px] mx-auto px-5 py-10 space-y-5 min-h-[80vh]">
        <h1 className="font-display text-3xl font-semibold">{c.careT}</h1>
        <p className="text-lg leading-relaxed">{c.careP}</p>
        <div className="space-y-3">
          {c.careLines.map(([num, label]) => <a key={num} href={`tel:${num.replace(/\D/g, '')}`} className="flex items-center justify-between gap-4 min-h-[60px] rounded-2xl border border-gold/50 bg-black/30 px-4 py-3"><span>{label}</span><span className="text-2xl font-bold text-gold-light shrink-0">{num}</span></a>)}
        </div>
        <p className="text-sm text-cosmic-text/80">{c.careEnd}</p>
        <button type="button" onClick={() => go('ask')} className="min-h-[48px] text-sm underline underline-offset-4 cursor-pointer">{c.careBack}</button>
      </div>
    </div>
  );

  if (s.stage === 'reading' || !s.draw) return <div className="trt-stage text-cosmic-text"><Shuffling lines={c.loading} /></div>;

  /* ---------- result ---------- */
  const d = s.draw, first = s.name.trim().split(/\s+/)[0], allOpen = s.flipped >= 3, majors = d.closed.filter((x) => x.major).length;
  return (
    <div className="trt-stage text-cosmic-text">
      <div className={`max-w-[520px] mx-auto px-5 pt-7 space-y-10 ${allOpen ? 'pb-32' : 'pb-16'}`}>
        {failed}
        <header className="text-center">
          <h1 className="font-display text-3xl font-semibold">{c.resT(first)}</h1>
          {s.question.trim() && <p className="mt-2 text-cosmic-text/85 [overflow-wrap:anywhere]">“{s.question.trim()}”</p>}
          <ol className="mt-5 flex justify-center gap-2" aria-hidden>
            {[0, 1, 2, 3, 4, 5].map((i) => <li key={i} className={`relative w-11 transition-opacity ${i < 3 ? '' : 'opacity-70'}`}>{i < s.flipped && i < 3 ? <TarotFace card={d.open[i].card} className="w-full h-auto block" /> : <TarotBack className="w-full" />}{i > 2 && <Lock className="absolute bottom-1 right-1 w-4 h-4 p-[3px] rounded-full bg-gold text-space-900" />}</li>)}
          </ol>
        </header>

        {d.open.map((o, i) => i <= s.flipped && (
          <section key={i} ref={(el) => { cardRefs.current[i] = el as HTMLDivElement | null; }} className="scroll-mt-20 text-center">
            <h2 className="font-display text-2xl text-gold-light">{i + 1}. {o.title}</h2>
            <button type="button" className={`trt-flip mx-auto mt-4 w-44 cursor-pointer ${i === s.flipped ? 'trt-glow' : ''}`} data-open={i < s.flipped ? '1' : '0'} onClick={() => flip(i)} aria-label={i < s.flipped ? o.card.name : c.tap}>
              <span className="trt-flip-in"><span className="trt-side"><TarotBack className="w-full" /></span><span className="trt-side is-face">{i < s.flipped && <TarotFace card={o.card} className="w-full h-auto block" />}</span></span>
            </button>
            {i === s.flipped
              ? <p className="mt-5 font-semibold text-gold-light">{i === 0 ? c.tap : c.nextTap}</p>
              : <div className="trt-rise mt-5 text-left"><h3 className="font-display text-2xl font-semibold text-center">{o.card.name}</h3><p className="mt-2 text-[1.05rem] leading-relaxed text-cosmic-text/95">{o.reading}</p></div>}
          </section>
        ))}

        {allOpen && (
          <section className="trt-rise space-y-6">
            {d.bridge && <p className="font-display text-2xl leading-snug text-center text-gold-light">{d.bridge}</p>}
            <div className="rounded-[28px] border border-gold/40 bg-black/35 p-5 text-center space-y-5">
              <div><h2 className="font-display text-3xl font-semibold">{c.sealedT}</h2><p className="text-sm text-cosmic-text/80 mt-1.5">{c.sealedS}</p></div>
              <div className="rounded-2xl bg-gold/10 border border-gold/40 px-4 py-3">{s.question.trim() && <p className="text-sm text-cosmic-text/85 [overflow-wrap:anywhere]">{x6.answerQ} “{s.question.trim()}”</p>}<p className="mt-1 font-semibold text-gold-light">{x6.answer}</p></div>
              <div className="grid grid-cols-3 gap-3">
                {d.closed.map((x, i) => (
                  <button key={i} type="button" onClick={openPay} className="text-center cursor-pointer">
                    <span className="block relative trt-glow" style={{ animationDelay: `${i * 0.5}s` }}><TarotBack className="w-full" /><Lock className="absolute bottom-2 right-2 w-5 h-5 p-1 rounded-full bg-gold text-space-900" /></span>
                    <span className="block mt-2.5 text-sm font-semibold leading-tight">{i + 4}. {x.title}</span>
                    <span className="block mt-1 text-xs text-gold-light leading-tight">{x.major ? c.major : x.suit ? c.suit[x.suit] : ''}</span>
                  </button>
                ))}
              </div>
              {majors > 0 && <p className="text-sm font-medium text-gold-light">{c.majorsLine(majors)}</p>}
              <div className="text-left border-t border-gold/20 pt-4"><h3 className="font-semibold">{c.getT}</h3><ul className="mt-2 space-y-1.5 text-sm text-cosmic-text/90">{c.get.map((g) => <li key={g} className="flex gap-2"><span className="text-gold">✦</span>{g}</li>)}</ul></div>
              <div><button type="button" onClick={openPay} className={cta}>{c.unlock(price)}</button><p className="mt-2 text-xs text-cosmic-text/75">{c.once}</p><p className="mt-1 text-xs text-cosmic-text/75 flex items-center justify-center gap-1.5"><ShieldCheck className="w-4 h-4 text-gold shrink-0" />{x6.safe}</p></div>
            </div>
            <Reviews product="tarot" />
            <div className="border-y border-gold/20 py-5"><h3 className="font-display text-2xl font-semibold">{x6.exT}</h3><div className="mt-3 flex gap-4 items-start"><TarotFace card={HERO_CARDS[4]!} className="w-20 h-auto shrink-0 block" /><div className="min-w-0"><p className="font-semibold text-gold-light">6. {x6.pos[5]}</p><p className="mt-1 text-sm leading-relaxed text-cosmic-text/90">{x6.ex}</p></div></div><p className="mt-3 text-xs text-cosmic-text/75">{x6.exNote}</p></div>
            <button type="button" onClick={() => { patch({ draw: null, flipped: 0, question: '' }); go('ask'); }} className="w-full min-h-[48px] rounded-full border border-gold/30 text-sm font-semibold cursor-pointer">{c.again}</button>
            <p className="text-xs text-cosmic-text/65 text-center">{c.disc}</p>
          </section>
        )}
      </div>

      {allOpen && !payOpen && <div className="fixed bottom-0 inset-x-0 z-40 px-4 pt-3 bg-[#0e0616]/95 border-t border-gold/25" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}><button type="button" onClick={openPay} className={`${cta} max-w-[520px] mx-auto flex`}><Lock className="w-5 h-5" />{c.unlock(price)}</button></div>}

      {payOpen && (
        <Sheet title={c.payT} sub={c.payS} onClose={() => { if (!busy) setPayOpen(false); }}>
          <Field name="email" flagged={flagged}><input aria-label={c.email} type="email" inputMode="email" autoComplete="email" value={s.email} onChange={(e) => patch({ email: e.target.value })} placeholder={c.email} className={input} /></Field>
          <Field name="phone" flagged={flagged}><input aria-label={c.phone} type="tel" inputMode="numeric" autoComplete="tel-national" value={s.phone} onChange={(e) => patch({ phone: e.target.value })} placeholder={c.phone} className={input} /></Field>
          <div>
            <Field name="terms" flagged={flagged}><div className="flex items-start gap-3 text-sm min-h-[44px]"><input id="trt-terms" type="checkbox" checked={terms} onChange={(e) => { clearFlag(); setAge(e.target.checked); setTerms(e.target.checked); }} className="mt-0.5 w-5 h-5 shrink-0 accent-gold" /><span><label htmlFor="trt-terms" className="cursor-pointer">{x6.agree}</label>{' '}{(['terms', 'privacy', 'refund'] as const).map((p, i) => <span key={p}>{i > 0 && ', '}<button type="button" className="underline cursor-pointer" onClick={() => setPolicy(p)}>{c[p]}</button></span>)}</span></div></Field>
          </div>
          {alert}
          <button type="button" disabled={busy} onClick={pay} className={cta}>{busy ? <><Loader2 className="w-5 h-5 animate-spin" />{c.paying}</> : c.payBtn(price)}</button>
          <p className="text-xs text-cosmic-text/75 text-center">{c.secure}</p>
          <p className="text-xs text-cosmic-text/75 text-center">{x6.safe}</p>
        </Sheet>
      )}
      <PolicyModal policy={policy} onClose={() => setPolicy(null)} />
    </div>
  );
}
