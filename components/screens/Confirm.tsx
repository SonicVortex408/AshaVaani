'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowLeft, User, MapPin, Tag, CalendarClock, HeartPulse, Scale, Thermometer, Stethoscope, ClipboardCheck,
  CalendarDays, Building2, Mic, Volume2, Check, Pencil, AlertTriangle, RotateCcw, Sparkles, Loader2,
} from 'lucide-react';
import type { Category, FieldKey, VisitDraft } from '@/lib/types';
import { CATEGORY_SHORT } from '@/lib/types';
import { fieldValue } from '@/lib/format';
import { isoDate } from '@/lib/parser';

export type VoiceState = 'idle' | 'speaking' | 'listening';

const META: Record<FieldKey, { label: string; icon: React.ElementType }> = {
  patientName: { label: 'Naam', icon: User },
  area: { label: 'Ward / gaon', icon: MapPin },
  category: { label: 'Prakar', icon: Tag },
  age: { label: 'Mahine / umar', icon: CalendarClock },
  bp: { label: 'BP', icon: HeartPulse },
  weight: { label: 'Vajan', icon: Scale },
  temp: { label: 'Bukhar', icon: Thermometer },
  symptoms: { label: 'Takleef', icon: Stethoscope },
  action: { label: 'Kya kiya / salah', icon: ClipboardCheck },
  followUpDate: { label: 'Follow-up kab', icon: CalendarDays },
  followUpPlace: { label: 'Follow-up kahan', icon: Building2 },
};

interface Props {
  draft: VisitDraft;
  conf: Partial<Record<FieldKey, number>>;
  transcript: string;
  nameAlts: string[];
  changed: FieldKey[];
  voice: VoiceState;
  risks: string[];
  missing: FieldKey[];
  onConfirm: () => void;
  onVoiceFix: () => void;
  onTypedFix: (t: string) => void;
  onReplay: () => void;
  onEdit: (k: FieldKey, patch: Partial<VisitDraft>) => void;
  onRerecord: () => void;
  onCancel: () => void;
}

const addDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return isoDate(d);
};

export default function Confirm(p: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [extracting, setExtracting] = useState(true);
  const [editing, setEditing] = useState<FieldKey | null>(null);

  const keys: FieldKey[] = (['patientName', 'area', 'category', 'age', 'bp', 'weight', 'temp', 'symptoms', 'action', 'followUpDate', 'followUpPlace'] as FieldKey[]).filter(
    (k) =>
      ['patientName', 'category', 'followUpDate', 'followUpPlace', 'action'].includes(k) ||
      !!fieldValue(k, p.draft) ||
      (k === 'bp' && p.draft.category === 'pregnancy'),
  );

  useEffect(() => {
    const t = setTimeout(() => setExtracting(false), 700);
    return () => clearTimeout(t);
  }, []);

  // fields appear one by one, as if being structured
  useEffect(() => {
    if (extracting) return;
    const ctx = gsap.context(() => {
      gsap.from('.fcard', { y: 18, opacity: 0, duration: 0.4, stagger: 0.09, ease: 'power2.out' });
      gsap.from('.risk-banner', { scale: 0.96, opacity: 0, duration: 0.5, delay: 0.2, ease: 'back.out(1.6)' });
    }, ref);
    return () => ctx.revert();
  }, [extracting]);

  // highlight fields changed by a correction
  useEffect(() => {
    if (!p.changed.length) return;
    p.changed.forEach((k) => {
      gsap.fromTo(`[data-field="${k}"]`, { backgroundColor: '#DCEBE2' }, { backgroundColor: '#ffffff', duration: 1.6, ease: 'power1.out' });
    });
  }, [p.changed]);

  const canSave = p.missing.length === 0;

  return (
    <div ref={ref} className="flex min-h-dvh flex-col pb-44">
      <header className="sticky top-0 z-10 flex items-center gap-2 bg-ivory/95 px-4 py-3 backdrop-blur">
        <button onClick={p.onCancel} aria-label="Back" className="flex h-12 w-12 items-center justify-center rounded-full hover:bg-sand/60">
          <ArrowLeft size={24} />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-extrabold text-ink">Record jaanchiye</h1>
          <p className="text-sm text-ink-soft">Suniye aur “Haan, sahi hai” boliye</p>
        </div>
        <button onClick={p.onReplay} aria-label="Read back again" className="flex h-12 w-12 items-center justify-center rounded-full bg-sand/70 text-forest">
          <Volume2 size={22} />
        </button>
      </header>

      <div className="px-4">
        <details className="mb-3 rounded-xl bg-white/70 px-4 py-2 text-sm text-ink-soft">
          <summary className="cursor-pointer py-1 font-medium">Aapne kaha</summary>
          <p className="pb-2 italic">“{p.transcript}”</p>
        </details>

        {extracting ? (
          <div className="flex flex-col items-center py-16 text-forest">
            <Sparkles size={36} className="animate-pulse" />
            <p className="mt-3 text-lg font-semibold">Record bana rahi hoon…</p>
          </div>
        ) : (
          <>
            {p.risks.length > 0 && (
              <div className="risk-banner mb-3 rounded-card border-2 border-alert bg-alert-light p-4" role="alert">
                <div className="flex items-center gap-2 text-lg font-extrabold text-alert-dark">
                  <AlertTriangle size={22} /> High-risk
                </div>
                <ul className="mt-1 list-disc pl-6 text-base font-medium text-alert-dark">
                  {p.risks.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <p className="mt-2 text-base font-bold text-ink">Aaj hi ANM ya PHC ko batayein.</p>
              </div>
            )}

            {p.missing.includes('patientName') && (
              <Ask title="Mareez ka naam kya hai?" hint="Mic dabaa kar naam boliye, ya likhiye.">
                <InlineText placeholder="Naam" onSubmit={(v) => p.onEdit('patientName', { patientName: v })} />
              </Ask>
            )}
            {!p.missing.includes('patientName') && p.missing.includes('followUpDate') && (
              <Ask title="Follow-up ki date kya hai?" hint="Boliye “Somvar ko” ya chuniye:">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['Kal', 1],
                    ['Parso', 2],
                    ['Agle hafte', 7],
                  ].map(([l, n]) => (
                    <button
                      key={l}
                      onClick={() => p.onEdit('followUpDate', { followUpDate: addDays(n as number), followUpPlace: p.draft.followUpPlace || 'Ghar (home visit)' })}
                      className="h-14 rounded-xl bg-amber text-base font-bold text-white"
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </Ask>
            )}

            <div className="space-y-2.5">
              {keys.map((k) => {
                const { label, icon: Icon } = META[k];
                const value = fieldValue(k, p.draft);
                const c = p.conf[k];
                const low = !value || (c !== undefined && c < 0.7);
                const showAlts = k === 'patientName' && p.nameAlts.length > 1;
                return (
                  <div
                    key={k}
                    data-field={k}
                    className={`fcard rounded-card border-2 bg-white p-3.5 shadow-soft ${low ? 'border-amber/70' : 'border-transparent'}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${low ? 'bg-amber-light text-[#8a5c0c]' : 'bg-sage-light text-forest'}`}>
                        <Icon size={20} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-sm font-medium text-ink-soft">
                          {label}
                          <ConfDot c={value ? c : undefined} />
                        </div>
                        {editing === k ? (
                          <Editor k={k} draft={p.draft} onDone={(patch) => { if (patch) p.onEdit(k, patch); setEditing(null); }} />
                        ) : (
                          <div className={`text-[19px] font-bold leading-snug ${value ? 'text-ink' : 'text-ink-soft/60'}`}>{value || 'Nahi bataya'}</div>
                        )}
                      </div>
                      {editing !== k && (
                        <button onClick={() => setEditing(k)} aria-label={`Edit ${label}`} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-sand/60">
                          <Pencil size={18} />
                        </button>
                      )}
                    </div>
                    {showAlts && (
                      <div className="mt-3">
                        <p className="mb-2 text-base font-semibold text-[#8a5c0c]">Naam {p.nameAlts.join(' hai ya ')}?</p>
                        <div className="grid grid-cols-2 gap-2">
                          {p.nameAlts.map((n) => (
                            <button key={n} onClick={() => p.onEdit('patientName', { patientName: n })} className="h-14 rounded-xl border-2 border-amber bg-amber-light text-lg font-bold text-ink">
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <button onClick={p.onRerecord} className="mx-auto mt-5 flex min-h-[48px] items-center gap-2 px-4 text-base font-semibold text-forest">
              <RotateCcw size={18} /> Poora phir se boliye
            </button>
          </>
        )}
      </div>

      {/* sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md bg-gradient-to-t from-ivory via-ivory to-ivory/0 px-4 pb-5 pt-6">
        <VoiceChip voice={p.voice} />
        <div className="flex gap-3">
          <button
            onClick={p.onVoiceFix}
            aria-label="Sudhaar boliye – speak a correction"
            className={`flex h-16 w-[88px] shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-forest text-forest ${p.voice === 'listening' ? 'bg-forest text-ivory' : 'bg-white'}`}
          >
            <Mic size={24} />
            <span className="text-xs font-bold">Sudhaar</span>
          </button>
          <button
            onClick={p.onConfirm}
            disabled={!canSave || extracting}
            className="flex h-16 flex-1 items-center justify-center gap-2 rounded-2xl bg-forest text-xl font-extrabold text-ivory shadow-[0_8px_24px_rgba(23,77,58,0.3)] transition active:scale-[0.98] disabled:opacity-40"
          >
            <Check size={26} strokeWidth={3} /> Haan, sahi hai
          </button>
        </div>
      </div>
    </div>
  );
}

function VoiceChip({ voice }: { voice: VoiceState }) {
  if (voice === 'idle') return <p className="mb-2 text-center text-sm text-ink-soft">Galti ho to “Sudhaar” dabaa kar boliye, jaise “BP 140 by 95 hai”</p>;
  return (
    <p className="mb-2 flex items-center justify-center gap-2 text-sm font-semibold text-forest" aria-live="polite">
      {voice === 'speaking' ? <Volume2 size={16} className="animate-pulse" /> : <Loader2 size={16} className="animate-spin" />}
      {voice === 'speaking' ? 'Padh kar suna rahi hoon…' : 'Sun rahi hoon: “Haan” ya sudhaar boliye'}
    </p>
  );
}

function ConfDot({ c }: { c?: number }) {
  if (c === undefined) return null;
  const ok = c >= 0.7;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${ok ? 'bg-sage-light text-forest' : 'bg-amber-light text-[#8a5c0c]'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-sage' : 'bg-amber'}`} />
      {ok ? 'Pakka' : 'Jaanchein'} {Math.round(c * 100)}%
    </span>
  );
}

function Ask({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 rounded-card border-2 border-amber bg-amber-light p-4">
      <p className="text-lg font-extrabold text-ink">{title}</p>
      <p className="mb-3 text-sm text-ink-soft">{hint}</p>
      {children}
    </div>
  );
}

function InlineText({ placeholder, initial = '', onSubmit }: { placeholder: string; initial?: string; onSubmit: (v: string) => void }) {
  const [v, setV] = useState(initial);
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim()) onSubmit(v.trim());
      }}
    >
      <input autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} className="h-12 min-w-0 flex-1 rounded-xl border border-sand-dark bg-white px-3 text-lg" />
      <button className="h-12 w-14 rounded-xl bg-forest text-ivory" aria-label="Save">
        <Check className="mx-auto" />
      </button>
    </form>
  );
}

function Editor({ k, draft, onDone }: { k: FieldKey; draft: VisitDraft; onDone: (patch?: Partial<VisitDraft>) => void }) {
  if (k === 'category') {
    return (
      <div className="mt-2 grid grid-cols-2 gap-2">
        {(Object.keys(CATEGORY_SHORT) as Category[]).map((c) => (
          <button key={c} onClick={() => onDone({ category: c })} className={`h-12 rounded-xl text-base font-bold ${draft.category === c ? 'bg-forest text-ivory' : 'bg-sand/70 text-forest'}`}>
            {CATEGORY_SHORT[c]}
          </button>
        ))}
      </div>
    );
  }
  if (k === 'followUpDate') {
    return (
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = (e.currentTarget.elements.namedItem('d') as HTMLInputElement).value; onDone(v ? { followUpDate: v } : undefined); }}>
        <input name="d" type="date" defaultValue={draft.followUpDate} className="h-12 flex-1 rounded-xl border border-sand-dark bg-white px-3 text-lg" />
        <button className="h-12 w-14 rounded-xl bg-forest text-ivory" aria-label="Save"><Check className="mx-auto" /></button>
      </form>
    );
  }
  const initial =
    k === 'bp' ? (draft.bpSys ? `${draft.bpSys}/${draft.bpDia}` : '') :
    k === 'weight' ? String(draft.weightKg ?? '') :
    k === 'temp' ? String(draft.tempF ?? '') :
    k === 'symptoms' ? draft.symptoms.join(', ') :
    k === 'age' ? draft.ageText :
    (draft as unknown as Record<string, string>)[k] ?? '';
  return (
    <div className="mt-2">
      <InlineText
        placeholder={k === 'bp' ? '140/90' : ''}
        initial={initial}
        onSubmit={(v) => {
          if (k === 'bp') {
            const m = v.match(/(\d{2,3})\D+(\d{2,3})/);
            return onDone(m ? { bpSys: +m[1], bpDia: +m[2] } : undefined);
          }
          if (k === 'weight') return onDone({ weightKg: parseFloat(v) || undefined });
          if (k === 'temp') return onDone({ tempF: parseFloat(v) || undefined });
          if (k === 'symptoms') return onDone({ symptoms: v.split(',').map((s) => s.trim()).filter(Boolean) });
          if (k === 'age') return onDone({ ageText: v });
          onDone({ [k]: v } as Partial<VisitDraft>);
        }}
      />
    </div>
  );
}
