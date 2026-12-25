// Reviews written by paying customers on their report page and approved in admin. Shows nothing until there is at least one.
import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { api } from '../lib/api';
import { useI18n } from '../i18n';

type Item = Awaited<ReturnType<typeof api.reviews>>['reviews'][number];
let once: Promise<Item[]> | null = null;

export function Reviews({ product }: { product?: Item['product'] }) {
  const { t } = useI18n();
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    let live = true;
    once ??= api.reviews().then((r) => r.reviews ?? []).catch(() => { once = null; return []; });
    void once.then((r) => { if (live) setItems([...r].sort((a, b) => Number(b.product === product) - Number(a.product === product))); });
    return () => { live = false; };
  }, [product]);
  if (!items.length) return null;
  return (
    <section className="mx-auto w-full max-w-[640px] pt-8 text-left text-cosmic-text" aria-label={t('home.reviewsTitle')}>
      <h2 className="font-display text-2xl font-semibold px-5">{t('home.reviewsTitle')}</h2>
      <div className="mt-3 flex gap-3 overflow-x-auto snap-x snap-mandatory px-5 pb-3">
        {items.map((r, i) => (
          <figure key={i} className={`m-0 shrink-0 snap-center rounded-2xl border border-gold/25 bg-black/25 p-4 ${items.length > 1 ? 'w-[82%] sm:w-[300px]' : 'w-full'}`}>
            <div className="flex gap-0.5" role="img" aria-label={`${r.rating}/5`}>{Array.from({ length: r.rating }, (_, k) => <Star key={k} className="w-4 h-4 fill-gold text-gold" />)}</div>
            <blockquote className="m-0 mt-2 text-[.95rem] leading-relaxed [overflow-wrap:anywhere]">{r.text}</blockquote>
            <figcaption className="mt-2 text-sm text-cosmic-text/75 font-semibold">{r.displayName}{r.city ? `, ${r.city}` : ''}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
