'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Mic } from 'lucide-react';
import { LANGS, type Lang } from '@/lib/i18n';

export default function Onboarding({ onPick }: { onPick: (l: Lang) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.ob-item', { y: 18, opacity: 0, duration: 0.5, stagger: 0.07, ease: 'power2.out' });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={ref} className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-12">
      <div className="ob-item mb-2 flex h-16 w-16 items-center justify-center rounded-2xl bg-forest text-ivory shadow-soft">
        <Mic size={32} strokeWidth={2.2} />
      </div>
      <h1 className="ob-item text-3xl font-extrabold tracking-tight text-forest">AshaVaani</h1>
      <p className="ob-item mb-8 text-lg text-ink-soft">A voice that cares.</p>
      <h2 className="ob-item text-2xl font-bold text-ink">Apni bhasha chuniye</h2>
      <p className="ob-item mb-5 text-base text-ink-soft">Choose your language. Aap isi bhasha mein bolengi.</p>
      <div className="grid grid-cols-2 gap-3">
        {(Object.keys(LANGS) as Lang[]).map((l) => (
          <button
            key={l}
            onClick={() => onPick(l)}
            className="ob-item flex min-h-[112px] flex-col items-start justify-end rounded-card border-2 border-sand bg-white p-4 text-left shadow-soft transition active:scale-[0.97] hover:border-sage"
          >
            <span className="text-3xl font-bold text-forest">{LANGS[l].label}</span>
            <span className="text-sm font-medium text-ink-soft">{LANGS[l].name}</span>
          </button>
        ))}
      </div>
      <p className="ob-item mt-auto pt-8 text-center text-sm text-ink-soft">Hindi + English mila kar bolna bilkul theek hai.</p>
    </div>
  );
}
