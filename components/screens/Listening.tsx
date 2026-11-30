'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Mic, Square, X, RotateCcw, Keyboard } from 'lucide-react';

const SAMPLES = [
  'Sunita Devi, ward 4, saat mahine pregnant, BP 150 by 95, sar dard hai, Monday ko PHC jaane bola.',
  'Meena Kumari ka baccha, 10 din ka, newborn, vajan 1.8 kilo, doodh nahi pee raha, kal ghar par dekhungi.',
  'Pooja Yadav, ward 3, paanch mahine pregnant, BP 118 by 76, iron goli di, 7 din baad ghar visit.',
  'रेखा पाटिल वार्ड 1 बच्चे को टीका लगाया 9 महीने का अगले हफ्ते आंगनवाड़ी',
];

interface Props {
  transcript: string;
  listening: boolean;
  error: string | null;
  onStop: () => void;
  onCancel: () => void;
  onRetry: () => void;
  onTyped: (t: string) => void;
}

export default function Listening({ transcript, listening, error, onStop, onCancel, onRetry, onTyped }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const bars = useRef<HTMLSpanElement[]>([]);
  const energy = useRef(0.25);
  const [secs, setSecs] = useState(0);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (!listening) return;
    setSecs(0);
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [listening]);

  // GSAP: expanding pulse + waveform bars
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('.pulse-ring', { scale: 0.8, opacity: 0.55 }, { scale: 1.9, opacity: 0, duration: 2, repeat: -1, stagger: 0.66, ease: 'power1.out' });
      gsap.from('.ls-in', { y: 16, opacity: 0, duration: 0.45, stagger: 0.07 });
    }, ref);
    let alive = true;
    const tick = () => {
      if (!alive) return;
      energy.current = Math.max(0.18, energy.current * 0.93);
      bars.current.forEach((b, i) => {
        if (!b) return;
        const center = 1 - Math.abs(i - 13.5) / 16;
        const h = 0.15 + Math.random() * energy.current * 1.6 * center;
        gsap.to(b, { scaleY: Math.min(1, h), duration: 0.18, ease: 'sine.out' });
      });
      setTimeout(tick, 120);
    };
    tick();
    return () => {
      alive = false;
      ctx.revert();
    };
  }, []);

  // speech activity bumps the waveform (audio-reactive feel)
  useEffect(() => {
    if (transcript) energy.current = 0.95;
  }, [transcript]);

  const showFallback = typing || !!error;

  return (
    <div ref={ref} className="flex min-h-dvh flex-col bg-gradient-to-b from-forest to-forest-dark px-5 pb-6 pt-5 text-ivory">
      <div className="ls-in flex items-center justify-between">
        <button onClick={onCancel} aria-label="Cancel" className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
          <X size={24} />
        </button>
        <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold" aria-live="polite">
          <span className={`h-2.5 w-2.5 rounded-full ${listening ? 'animate-pulse bg-alert' : 'bg-ivory/40'}`} />
          {listening ? `Sun rahi hoon · 0:${String(secs).padStart(2, '0')}` : 'Ruka hua'}
        </div>
        <button onClick={() => setTyping((t) => !t)} aria-label="Type instead" className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
          <Keyboard size={22} />
        </button>
      </div>

      <div className="ls-in mt-10 flex flex-col items-center">
        <div className="relative flex h-44 w-44 items-center justify-center">
          {listening && [0, 1, 2].map((i) => <span key={i} className="pulse-ring absolute inset-0 rounded-full border-2 border-sage" />)}
          <button
            onClick={listening ? onStop : onRetry}
            aria-label={listening ? 'Stop' : 'Record again'}
            className="relative flex h-36 w-36 items-center justify-center rounded-full bg-ivory text-forest shadow-2xl transition active:scale-95"
          >
            {listening ? <Mic size={60} /> : <RotateCcw size={52} />}
          </button>
        </div>
        <h1 className="mt-6 text-2xl font-extrabold">{listening ? 'Boliye, main sun rahi hoon…' : error ? 'Phir se koshish karein' : 'Samajh rahi hoon…'}</h1>
        <p className="mt-1 text-center text-sm text-ivory/70">Naam, ward, BP/vajan, takleef, aur follow-up kab aur kahan</p>
      </div>

      {/* waveform */}
      <div className="ls-in mt-6 flex h-16 items-center justify-center gap-[5px]" aria-hidden>
        {Array.from({ length: 28 }).map((_, i) => (
          <span
            key={i}
            ref={(el) => {
              if (el) bars.current[i] = el;
            }}
            className="block h-full w-[5px] origin-center rounded-full bg-sage"
            style={{ transform: 'scaleY(0.15)' }}
          />
        ))}
      </div>

      {/* live transcript */}
      <div className="ls-in mt-5 min-h-[96px] rounded-card bg-white/10 p-4 text-lg leading-relaxed" aria-live="polite">
        {transcript ? <span>{transcript}</span> : <span className="text-ivory/50">“Sunita Devi, ward 4, saat mahine pregnant, BP 150 by 95…”</span>}
      </div>

      {error && <p className="mt-3 rounded-xl bg-amber/25 px-4 py-3 text-base font-medium text-ivory">{error}</p>}

      {showFallback && (
        <div className="mt-4 rounded-card bg-ivory p-4 text-ink">
          <label htmlFor="typed" className="text-sm font-semibold text-forest">
            Likh kar bataiye (ya demo vaakya chuniye)
          </label>
          <textarea
            id="typed"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            rows={3}
            className="mt-2 w-full rounded-xl border border-sand-dark bg-white p-3 text-base"
            placeholder="Naam, ward, BP, takleef, follow-up…"
          />
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">
            {SAMPLES.map((s, i) => (
              <button key={i} onClick={() => setTyped(s)} className="min-h-[44px] shrink-0 rounded-full bg-sand px-3 text-sm font-medium text-forest">
                Demo {i + 1}: {s.split(/[, ]/)[0]}
              </button>
            ))}
          </div>
          <button
            disabled={!typed.trim()}
            onClick={() => onTyped(typed.trim())}
            className="mt-3 h-14 w-full rounded-2xl bg-forest text-lg font-bold text-ivory disabled:opacity-40"
          >
            Record banaiye
          </button>
        </div>
      )}

      <div className="mt-auto pt-6">
        {listening ? (
          <button onClick={onStop} className="flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-ivory text-xl font-extrabold text-forest active:scale-[0.98]">
            <Square size={22} fill="currentColor" /> Bas, ho gaya
          </button>
        ) : (
          !showFallback && (
            <button onClick={onRetry} className="flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-ivory text-xl font-extrabold text-forest">
              <RotateCcw size={22} /> Phir se boliye
            </button>
          )
        )}
        <p className="mt-2 text-center text-xs text-ivory/60">4 second chup rehne par apne aap ruk jaayega</p>
      </div>
    </div>
  );
}
