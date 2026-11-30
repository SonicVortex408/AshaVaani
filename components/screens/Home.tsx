'use client';
import { useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { Mic, Wifi, WifiOff, RefreshCw, Languages, LayoutDashboard, Volume2, ChevronRight, AlertTriangle, Check, CloudOff } from 'lucide-react';
import type { Visit } from '@/lib/types';
import { CATEGORY_SHORT } from '@/lib/types';
import { LANGS, SAY, type Lang } from '@/lib/i18n';
import { fmtTime, relDay, todayIso } from '@/lib/format';
import { speak } from '@/lib/speech';
import { resetDemo } from '@/lib/db';

interface Props {
  worker: string;
  visits: Visit[];
  lang: Lang;
  online: boolean;
  pending: number;
  syncing: boolean;
  onMic: () => void;
  onOpenPatient: (name: string) => void;
  onChangeLang: () => void;
}

export default function Home({ worker, visits, lang, online, pending, syncing, onMic, onOpenPatient, onChangeLang }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const today = todayIso();

  // latest visit per patient decides their next follow-up
  const latest = useMemo(() => {
    const m = new Map<string, Visit>();
    for (const v of visits) if (!m.has(v.patientName)) m.set(v.patientName, v);
    return Array.from(m.values());
  }, [visits]);
  const todays = latest
    .filter((v) => v.followUpDate === today && !v.followUpDone)
    .sort((a, b) => (a.followUpTime || '99').localeCompare(b.followUpTime || '99'));
  const overdue = latest.filter((v) => v.followUpDate && v.followUpDate < today && !v.followUpDone);
  const recent = visits.slice(0, 4);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.h-in', { y: 14, opacity: 0, duration: 0.45, stagger: 0.06, ease: 'power2.out' });
      gsap.to('.mic-glow', { scale: 1.12, opacity: 0.35, duration: 1.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }, ref);
    return () => ctx.revert();
  }, []);

  const briefing = () => {
    const s = SAY[lang];
    if (!todays.length) return speak(s.noFollowups, LANGS[lang].code);
    const f = todays[0];
    speak(s.followups(todays.length, `${f.patientName}, ${f.followUpPlace.replace(/\s*\(.*\)/, '')}`), LANGS[lang].code);
  };

  return (
    <div ref={ref} className="flex min-h-dvh flex-col px-5 pb-6 pt-5">
      {/* Top bar */}
      <header className="h-in flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-ivory">
            <Mic size={20} strokeWidth={2.4} />
          </div>
          <div className="leading-tight">
            <div className="text-lg font-extrabold text-forest">AshaVaani</div>
            <div className="text-xs text-ink-soft">A voice that cares.</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${
              online ? 'bg-sage-light text-forest' : 'bg-amber-light text-[#8a5c0c]'
            }`}
            aria-live="polite"
          >
            {syncing ? <RefreshCw size={14} className="animate-spin" /> : online ? <Wifi size={14} /> : <WifiOff size={14} />}
            {syncing ? 'Sync…' : online ? (pending ? `${pending} sync baaki` : 'Online') : `Offline${pending ? ` · ${pending}` : ''}`}
          </span>
          <button onClick={onChangeLang} aria-label="Change language" className="flex h-12 w-12 items-center justify-center rounded-full text-forest hover:bg-sand/60">
            <Languages size={22} />
          </button>
          <Link href="/dashboard/" aria-label="ANM dashboard" className="flex h-12 w-12 items-center justify-center rounded-full text-forest hover:bg-sand/60">
            <LayoutDashboard size={22} />
          </Link>
        </div>
      </header>

      {/* Greeting */}
      <section className="h-in mt-6">
        <h1 className="text-[28px] font-extrabold leading-tight text-ink">Namaste, {worker}!</h1>
        <button onClick={briefing} className="mt-1 flex min-h-[44px] items-center gap-2 text-left text-lg text-ink-soft">
          <span>
            Aaj aapke <b className="text-forest">{todays.length} follow-ups</b> hain.
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sand/70 text-forest">
            <Volume2 size={18} />
          </span>
        </button>
      </section>

      {/* Mic hub */}
      <section className="h-in my-7 flex flex-col items-center">
        <div className="relative flex h-[216px] w-[216px] items-center justify-center">
          <div className="mic-glow absolute inset-0 rounded-full bg-sage opacity-20" />
          <div className="absolute inset-4 rounded-full bg-sage/25" />
          <button
            onClick={onMic}
            aria-label="Visit bataiye – tap to speak"
            className="relative flex h-[168px] w-[168px] items-center justify-center rounded-full bg-forest text-ivory shadow-[0_12px_32px_rgba(23,77,58,0.35)] transition active:scale-95"
          >
            <Mic size={72} strokeWidth={2} />
          </button>
        </div>
        <div className="mt-4 text-2xl font-extrabold text-forest">Visit bataiye</div>
        <div className="text-base text-ink-soft">Tap karke bolna shuru karein</div>
        <div className="mt-1 text-xs text-ink-soft/80">{LANGS[lang].label} · Hindi-English mix chalega</div>
      </section>

      {/* Follow-ups */}
      <section className="h-in">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">Aaj ke follow-ups</h2>
          <span className="text-sm font-medium text-forest">{todays.length + overdue.length} total</span>
        </div>
        <div className="space-y-2.5">
          {todays.map((v) => (
            <FollowRow key={v.id} v={v} onClick={() => onOpenPatient(v.patientName)} />
          ))}
          {!todays.length && <p className="rounded-card bg-white p-4 text-ink-soft shadow-soft">Aaj koi follow-up nahi hai.</p>}
        </div>
        {!!overdue.length && (
          <>
            <h3 className="mb-2 mt-5 text-base font-bold text-[#8a5c0c]">Baaki hain (overdue)</h3>
            <div className="space-y-2.5">
              {overdue.map((v) => (
                <FollowRow key={v.id} v={v} overdue onClick={() => onOpenPatient(v.patientName)} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Recent */}
      <section className="h-in mt-6">
        <h2 className="mb-2 text-lg font-bold text-ink">Haal ke visits</h2>
        <div className="divide-y divide-sand rounded-card bg-white shadow-soft">
          {recent.map((v) => (
            <button key={v.id} onClick={() => onOpenPatient(v.patientName)} className="flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${v.urgent ? 'bg-alert' : 'bg-sage'}`} />
              <span className="flex-1">
                <span className="block font-semibold text-ink">{v.patientName}</span>
                <span className="block text-sm text-ink-soft">
                  {CATEGORY_SHORT[v.category]} · {relDay(v.createdAt.slice(0, 10))}
                </span>
              </span>
              {v.synced ? (
                <Check size={18} className="text-sage" aria-label="synced" />
              ) : (
                <CloudOff size={18} className="text-amber" aria-label="sync pending" />
              )}
            </button>
          ))}
        </div>
      </section>

      <footer className="mt-8 text-center text-xs text-ink-soft">
        AshaVaani · Seva made simpler ·{' '}
        <button
          className="underline"
          onClick={async () => {
            await resetDemo().catch(() => {});
            location.reload();
          }}
        >
          Reset demo
        </button>
      </footer>
    </div>
  );
}

function FollowRow({ v, overdue, onClick }: { v: Visit; overdue?: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex min-h-[68px] w-full items-center gap-3 rounded-card border bg-white p-3.5 text-left shadow-soft transition active:scale-[0.98] ${
        v.urgent ? 'border-alert/40' : overdue ? 'border-amber/50' : 'border-transparent'
      }`}
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold ${
          v.urgent ? 'bg-alert-light text-alert' : 'bg-sage-light text-forest'
        }`}
      >
        {v.urgent ? <AlertTriangle size={20} /> : v.patientName.charAt(0)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-bold text-ink">{v.patientName}</span>
        <span className="block truncate text-sm text-ink-soft">
          {v.followUpPlace.replace(/\s*\(.*\)/, '')} · {CATEGORY_SHORT[v.category]} · {overdue ? relDay(v.followUpDate) : 'Today'}
        </span>
      </span>
      {v.followUpTime && !overdue ? (
        <span className="rounded-full bg-sand/70 px-2.5 py-1 text-xs font-semibold text-forest">{fmtTime(v.followUpTime)}</span>
      ) : (
        <ChevronRight size={20} className="text-ink-soft" />
      )}
    </button>
  );
}
