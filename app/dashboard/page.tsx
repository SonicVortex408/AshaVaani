'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Activity, AlertTriangle, CalendarX2, Users, ArrowLeft, Mic, RefreshCw, CloudOff, Check } from 'lucide-react';
import type { Visit } from '@/lib/types';
import { CATEGORY_SHORT } from '@/lib/types';
import { allVisits } from '@/lib/db';
import { fmtDate, relDay, todayIso } from '@/lib/format';

export default function Dashboard() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loaded, setLoaded] = useState(false);
  const load = () => allVisits().then((v) => { setVisits(v); setLoaded(true); });
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const today = todayIso();
  const latestByPatient = useMemo(() => {
    const m = new Map<string, Visit>();
    for (const v of visits) if (!m.has(v.patientName)) m.set(v.patientName, v);
    return Array.from(m.values());
  }, [visits]);
  const highRisk = latestByPatient.filter((v) => v.urgent && !v.followUpDone);
  const hrPreg = highRisk.filter((v) => v.category === 'pregnancy');
  const overdue = latestByPatient.filter((v) => v.followUpDate && v.followUpDate < today && !v.followUpDone);
  const workers = Array.from(new Set(visits.map((v) => v.workerName)));
  const villages = useMemo(() => {
    const m = new Map<string, { village: string; worker: string; visits: number; hr: number; overdue: number; week: number }>();
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    for (const v of visits) {
      const r = m.get(v.village) ?? { village: v.village, worker: v.workerName, visits: 0, hr: 0, overdue: 0, week: 0 };
      r.visits++;
      if (v.createdAt >= weekAgo) r.week++;
      m.set(v.village, r);
    }
    for (const v of highRisk) m.get(v.village)!.hr++;
    for (const v of overdue) m.get(v.village)!.overdue++;
    return Array.from(m.values()).sort((a, b) => b.hr - a.hr || b.overdue - a.overdue);
  }, [visits, highRisk, overdue]);
  const maxVisits = Math.max(1, ...villages.map((v) => v.visits));

  return (
    <div className="min-h-dvh bg-ivory">
      <header className="sticky top-0 z-10 border-b border-sand bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:px-8">
          <Link href="/" aria-label="Back to ASHA app" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-sand/60">
            <ArrowLeft size={22} />
          </Link>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-ivory"><Mic size={20} /></div>
          <div className="flex-1 leading-tight">
            <div className="text-lg font-extrabold text-forest">AshaVaani · ANM Dashboard</div>
            <div className="text-xs text-ink-soft">Sub-centre Rampur · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          </div>
          <button onClick={load} className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-forest shadow-soft">
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        {/* KPIs */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi icon={Activity} label="Total visits" value={visits.length} sub={`${visits.filter((v) => v.createdAt.slice(0, 10) === today).length} aaj`} />
          <Kpi icon={AlertTriangle} label="High-risk pregnancies" value={hrPreg.length} sub={`${highRisk.length} high-risk total`} tone="alert" />
          <Kpi icon={CalendarX2} label="Overdue follow-ups" value={overdue.length} sub="date nikal gayi" tone="amber" />
          <Kpi icon={Users} label="Active ASHA workers" value={workers.length} sub={`${villages.length} gaon`} />
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-5">
          {/* High risk */}
          <div className="lg:col-span-3">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-ink"><span className="h-2.5 w-2.5 rounded-full bg-alert" /> High-risk: aaj action lein</h2>
            <div className="space-y-2.5">
              {highRisk.map((v) => (
                <div key={v.id} className="flex flex-wrap items-center gap-3 rounded-card border-l-4 border-alert bg-white p-4 shadow-soft">
                  <div className="min-w-[180px] flex-1">
                    <div className="text-base font-bold text-ink">{v.patientName} <span className="font-medium text-ink-soft">· {CATEGORY_SHORT[v.category]} {v.ageText && `· ${v.ageText}`}</span></div>
                    <div className="text-sm font-semibold text-alert">{v.urgentReasons.join('; ')}</div>
                  </div>
                  <div className="text-sm text-ink-soft">
                    <div>{v.village} · ASHA {v.workerName}</div>
                    <div>Follow-up {fmtDate(v.followUpDate)} ({relDay(v.followUpDate)}) · {v.followUpPlace.replace(/\s*\(.*\)/, '')}</div>
                  </div>
                </div>
              ))}
              {loaded && !highRisk.length && <p className="rounded-card bg-white p-4 text-ink-soft shadow-soft">Koi high-risk case nahi.</p>}
            </div>
          </div>

          {/* Overdue */}
          <div className="lg:col-span-2">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-ink"><span className="h-2.5 w-2.5 rounded-full bg-amber" /> Overdue follow-ups</h2>
            <div className="divide-y divide-sand rounded-card bg-white shadow-soft">
              {overdue.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <div className="font-semibold text-ink">{v.patientName}</div>
                    <div className="text-sm text-ink-soft">{v.village} · {CATEGORY_SHORT[v.category]} · {v.workerName}</div>
                  </div>
                  <span className="rounded-full bg-amber-light px-2.5 py-1 text-xs font-bold text-[#8a5c0c]">{relDay(v.followUpDate)}</span>
                </div>
              ))}
              {loaded && !overdue.length && <p className="p-4 text-ink-soft">Sab follow-up time par hain.</p>}
            </div>
          </div>
        </section>

        {/* Village-wise */}
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-ink">Gaon-wise ASHA activity</h2>
          <div className="overflow-x-auto rounded-card bg-white shadow-soft">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-sand/50 text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-4 py-3">Gaon</th><th className="px-4 py-3">ASHA</th><th className="px-4 py-3">Visits</th>
                  <th className="px-4 py-3">Is hafte</th><th className="px-4 py-3">High-risk</th><th className="px-4 py-3">Overdue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {villages.map((r) => (
                  <tr key={r.village}>
                    <td className="px-4 py-3 font-semibold text-ink">{r.village}</td>
                    <td className="px-4 py-3">{r.worker}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-28 rounded-full bg-sand/60"><div className="h-2 rounded-full bg-sage" style={{ width: `${(r.visits / maxVisits) * 100}%` }} /></div>
                        <span className="tabular-nums">{r.visits}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{r.week}</td>
                    <td className="px-4 py-3">{r.hr ? <span className="rounded-full bg-alert-light px-2 py-0.5 font-bold text-alert">{r.hr}</span> : '0'}</td>
                    <td className="px-4 py-3">{r.overdue ? <span className="rounded-full bg-amber-light px-2 py-0.5 font-bold text-[#8a5c0c]">{r.overdue}</span> : '0'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent */}
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-ink">Haal ke patient records</h2>
          <div className="overflow-x-auto rounded-card bg-white shadow-soft">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-sand/50 text-xs uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-4 py-3">Kab</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Prakar</th>
                  <th className="px-4 py-3">Readings</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Follow-up</th>
                  <th className="px-4 py-3">ASHA</th><th className="px-4 py-3">Sync</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {visits.slice(0, 15).map((v) => (
                  <tr key={v.id} className={v.urgent ? 'bg-alert-light/40' : ''}>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{fmtDate(v.createdAt.slice(0, 10))}</td>
                    <td className="px-4 py-3 font-semibold text-ink">
                      {v.urgent && <AlertTriangle size={14} className="mr-1 inline text-alert" />}{v.patientName}
                      <div className="text-xs font-normal text-ink-soft">{v.area}</div>
                    </td>
                    <td className="px-4 py-3">{CATEGORY_SHORT[v.category]}</td>
                    <td className="px-4 py-3 tabular-nums">{[v.bpSys && `BP ${v.bpSys}/${v.bpDia}`, v.weightKg !== undefined && `${v.weightKg} kg`, v.tempF && `${v.tempF}°F`].filter(Boolean).join(' · ') || '—'}</td>
                    <td className="px-4 py-3">{v.action || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3">{v.followUpDate ? `${fmtDate(v.followUpDate)}${v.followUpDone ? ' ✓' : ''}` : '—'}</td>
                    <td className="px-4 py-3">{v.workerName}</td>
                    <td className="px-4 py-3">{v.synced ? <Check size={16} className="text-sage" aria-label="synced" /> : <CloudOff size={16} className="text-amber" aria-label="pending" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <p className="mt-8 text-center text-xs text-ink-soft">Demo: this dashboard reads synced records stored on this device. In production it reads from the block server.</p>
      </main>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub, tone }: { icon: React.ElementType; label: string; value: number; sub: string; tone?: 'alert' | 'amber' }) {
  const c = tone === 'alert' ? 'bg-alert-light text-alert' : tone === 'amber' ? 'bg-amber-light text-[#8a5c0c]' : 'bg-sage-light text-forest';
  return (
    <div className="rounded-card bg-white p-4 shadow-soft">
      <div className="flex items-center gap-2">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${c}`}><Icon size={18} /></span>
        <span className="text-sm font-medium text-ink-soft">{label}</span>
      </div>
      <div className="mt-2 text-3xl font-extrabold tabular-nums text-ink">{value}</div>
      <div className="text-xs text-ink-soft">{sub}</div>
    </div>
  );
}
