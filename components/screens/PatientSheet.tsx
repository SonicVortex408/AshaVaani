'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { X, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Visit } from '@/lib/types';
import { CATEGORY_SHORT } from '@/lib/types';
import { fmtDate, fmtTime, relDay } from '@/lib/format';

export default function PatientSheet({ name, visits, onClose, onDone }: { name: string; visits: Visit[]; onClose: () => void; onDone: (v: Visit) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const list = visits.filter((v) => v.patientName === name);
  const latest = list[0];
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.sheet', { yPercent: 100, duration: 0.4, ease: 'power3.out' });
      gsap.from('.scrim', { opacity: 0, duration: 0.3 });
    }, ref);
    return () => ctx.revert();
  }, []);
  if (!latest) return null;
  return (
    <div ref={ref} className="fixed inset-0 z-40 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={name}>
      <div className="scrim absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="sheet relative max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-[24px] bg-ivory px-5 pb-8 pt-3">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-sand-dark" />
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-ink">{name}</h2>
            <p className="text-base text-ink-soft">{[latest.area, CATEGORY_SHORT[latest.category], latest.ageText].filter(Boolean).join(' · ')}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-sand/60"><X /></button>
        </div>

        {latest.followUpDate && (
          <div className={`mt-4 rounded-card p-4 ${latest.followUpDone ? 'bg-sage-light' : latest.urgent ? 'bg-alert-light' : 'bg-white shadow-soft'}`}>
            <p className="text-sm font-semibold text-ink-soft">Agla follow-up</p>
            <p className="text-xl font-extrabold text-ink">
              {fmtDate(latest.followUpDate)} ({relDay(latest.followUpDate)}) {latest.followUpTime ? `· ${fmtTime(latest.followUpTime)}` : ''}
            </p>
            <p className="text-base text-ink-soft">{latest.followUpPlace}</p>
            {latest.followUpDone ? (
              <p className="mt-2 flex items-center gap-2 font-bold text-forest"><CheckCircle2 size={20} /> Ho gaya</p>
            ) : (
              <button onClick={() => onDone(latest)} className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-forest text-lg font-bold text-ivory">
                <CheckCircle2 size={22} /> Follow-up ho gaya
              </button>
            )}
          </div>
        )}

        <h3 className="mb-2 mt-5 text-lg font-bold text-ink">Visit history</h3>
        <ol className="space-y-3 border-l-2 border-sand pl-4">
          {list.map((v) => (
            <li key={v.id} className="relative">
              <span className={`absolute -left-[23px] top-1.5 h-3 w-3 rounded-full ${v.urgent ? 'bg-alert' : 'bg-sage'}`} />
              <p className="text-sm font-semibold text-ink-soft">{fmtDate(v.createdAt.slice(0, 10))} · {v.workerName}</p>
              <div className="mt-1 rounded-xl bg-white p-3 text-base shadow-soft">
                {v.urgent && (
                  <p className="mb-1 flex items-center gap-1.5 font-bold text-alert"><AlertTriangle size={16} /> {v.urgentReasons.join('; ')}</p>
                )}
                <p className="text-ink">
                  {[v.bpSys && `BP ${v.bpSys}/${v.bpDia}`, v.weightKg !== undefined && `${v.weightKg} kg`, v.tempF && `${v.tempF}°F`].filter(Boolean).join(' · ') || '—'}
                </p>
                {!!v.symptoms.length && <p className="text-ink-soft">{v.symptoms.join(', ')}</p>}
                {v.action && <p className="text-forest">{v.action}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
