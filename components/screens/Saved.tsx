'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Mic, Home } from 'lucide-react';
import type { Visit } from '@/lib/types';
import { CATEGORY_SHORT } from '@/lib/types';
import { fmtDate } from '@/lib/format';

export default function Saved({ visit, onHome, onNext }: { visit: Visit; onHome: () => void; onNext: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.from('.ok-circle', { scale: 0, duration: 0.5, ease: 'back.out(1.8)' })
        .fromTo('.ok-check', { strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' })
        .fromTo('.ok-ring', { scale: 1, opacity: 0.6 }, { scale: 1.8, opacity: 0, duration: 0.9 }, '<')
        .from('.ok-in', { y: 14, opacity: 0, duration: 0.4, stagger: 0.08 }, '-=0.5');
    }, ref);
    const t = setTimeout(onHome, 6000);
    return () => {
      clearTimeout(t);
      ctx.revert();
    };
  }, [onHome]);

  return (
    <div ref={ref} className="flex min-h-dvh flex-col items-center px-5 pb-6 pt-24">
      <div className="relative">
        <span className="ok-ring absolute inset-0 rounded-full bg-sage" />
        <svg className="ok-circle relative h-32 w-32" viewBox="0 0 64 64" aria-hidden>
          <circle cx="32" cy="32" r="30" fill="#70A88A" />
          <path className="ok-check" d="M19 33l9 9 17-19" fill="none" stroke="#F7F5EC" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="60" />
        </svg>
      </div>
      <h1 className="ok-in mt-6 text-3xl font-extrabold text-forest">Save ho gaya!</h1>
      <p className="ok-in mt-1 text-lg text-ink-soft">
        {visit.patientName} · {CATEGORY_SHORT[visit.category]}
      </p>
      {visit.followUpDate && (
        <p className="ok-in mt-3 rounded-full bg-sage-light px-4 py-2 text-base font-semibold text-forest">
          Follow-up {fmtDate(visit.followUpDate)} · {visit.followUpPlace.replace(/\s*\(.*\)/, '')}
        </p>
      )}
      <p className="ok-in mt-2 text-sm text-ink-soft">{visit.synced ? 'ANM ko bhej diya' : 'Phone par save · internet aane par sync hoga'}</p>
      <div className="mt-auto w-full space-y-3">
        <button onClick={onNext} className="ok-in flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-forest text-xl font-extrabold text-ivory">
          <Mic size={24} /> Agla visit bataiye
        </button>
        <button onClick={onHome} className="ok-in flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-lg font-bold text-forest">
          <Home size={20} /> Home
        </button>
      </div>
    </div>
  );
}
