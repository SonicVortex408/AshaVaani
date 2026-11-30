'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { AlertTriangle, Phone, Building2, CalendarDays, CloudOff, CheckCircle2 } from 'lucide-react';
import type { Visit } from '@/lib/types';
import { CATEGORY_SHORT } from '@/lib/types';
import { fmtDate, relDay } from '@/lib/format';

export default function AlertScreen({ visit, online, onDone }: { visit: Visit; online: boolean; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(ref.current, { backgroundColor: '#F7F5EC' }, { backgroundColor: '#C94C4C', duration: 0.5, ease: 'power2.out' });
      gsap.from('.al-icon', { scale: 0.4, opacity: 0, duration: 0.6, ease: 'back.out(2)' });
      gsap.to('.al-icon', { rotation: 6, duration: 0.12, repeat: 5, yoyo: true, delay: 0.6, ease: 'sine.inOut' });
      gsap.from('.al-in', { y: 16, opacity: 0, duration: 0.45, stagger: 0.08, delay: 0.3 });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className="flex min-h-dvh flex-col bg-alert px-5 pb-6 pt-10 text-white" role="alertdialog" aria-labelledby="al-title">
      <div className="al-icon mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-white text-alert shadow-2xl">
        <AlertTriangle size={52} strokeWidth={2.4} />
      </div>
      <h1 id="al-title" className="al-in mt-5 text-center text-3xl font-extrabold">High-risk case</h1>
      <p className="al-in text-center text-lg text-white/90">
        {visit.patientName} · {CATEGORY_SHORT[visit.category]}
        {visit.ageText ? ` · ${visit.ageText}` : ''}
      </p>

      <div className="al-in mt-6 rounded-card bg-white p-4 text-ink">
        <p className="text-sm font-bold uppercase tracking-wide text-alert">Kyon?</p>
        <ul className="mt-1 space-y-1">
          {visit.urgentReasons.map((r) => (
            <li key={r} className="flex gap-2 text-lg font-bold">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-alert" /> {r}
            </li>
          ))}
        </ul>
        <div className="my-4 h-px bg-sand" />
        <p className="text-sm font-bold uppercase tracking-wide text-forest">Kya karein</p>
        <p className="text-lg font-bold">Aaj hi ANM ya PHC ko batayein.</p>
        <div className="mt-3 space-y-2 text-base text-ink-soft">
          <p className="flex items-center gap-2"><Building2 size={18} className="text-forest" /> Follow-up: {visit.followUpPlace || 'PHC'}</p>
          {visit.followUpDate && (
            <p className="flex items-center gap-2"><CalendarDays size={18} className="text-forest" /> {fmtDate(visit.followUpDate)} · {relDay(visit.followUpDate)}</p>
          )}
          <p className="flex items-center gap-2">
            {online ? <CheckCircle2 size={18} className="text-sage" /> : <CloudOff size={18} className="text-amber" />}
            {online ? 'ANM dashboard par sabse upar dikh raha hai' : 'Internet aate hi ANM ko bhej diya jayega'}
          </p>
        </div>
      </div>

      <div className="mt-auto space-y-3 pt-6">
        <a href="tel:104" className="al-in flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-white text-xl font-extrabold text-alert">
          <Phone size={24} /> ANM ko call karein
        </a>
        <button onClick={onDone} className="al-in h-14 w-full rounded-2xl border-2 border-white/70 text-lg font-bold">
          Samajh gayi
        </button>
      </div>
    </div>
  );
}
