'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FieldKey, Visit, VisitDraft } from '@/lib/types';
import { allVisits, putVisit, syncPending } from '@/lib/db';
import { LANGS, SAY, type Lang } from '@/lib/i18n';
import { applyCorrection, assessRisk, isNo, isYes, parseVisit, extractName, REQUIRED } from '@/lib/parser';
import { readback } from '@/lib/format';
import { chime, speak, stopSpeaking } from '@/lib/speech';
import { useRecognizer } from './useRecognizer';
import { store } from '@/lib/store';
import Onboarding from './screens/Onboarding';
import Home from './screens/Home';
import Listening from './screens/Listening';
import Confirm, { type VoiceState } from './screens/Confirm';
import AlertScreen from './screens/AlertScreen';
import Saved from './screens/Saved';
import PatientSheet from './screens/PatientSheet';

type Screen = 'home' | 'listen' | 'confirm' | 'alert' | 'saved';
const WORKER = { name: 'Sunita', village: 'Rampur' };

export default function AshaApp() {
  const [ready, setReady] = useState(false);
  const [lang, setLang] = useState<Lang | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [screen, setScreen] = useState<Screen>('home');
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [patient, setPatient] = useState<string | null>(null);

  // current visit being recorded
  const [transcript, setTranscript] = useState('');
  const [draft, setDraft] = useState<VisitDraft | null>(null);
  const [conf, setConf] = useState<Partial<Record<FieldKey, number>>>({});
  const [nameAlts, setNameAlts] = useState<string[]>([]);
  const [changed, setChanged] = useState<FieldKey[]>([]);
  const [voice, setVoice] = useState<VoiceState>('idle');
  const [lastSaved, setLastSaved] = useState<Visit | null>(null);
  const [listenError, setListenError] = useState<string | null>(null);

  const L = lang ?? 'hi';
  const code = LANGS[L].code;
  const rec = useRecognizer(code);
  const say = SAY[L];

  const refresh = useCallback(async () => setVisits(await allVisits()), []);

  useEffect(() => {
    const l = (store.get('av_lang') as Lang | null) ?? null;
    setLang(l);
    setOnline(navigator.onLine);
    refresh().catch(() => {}).finally(() => setReady(true));
    const up = () => {
      setOnline(true);
      runSync();
    };
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runSync = useCallback(async () => {
    setSyncing(true);
    const n = await syncPending().catch(() => 0);
    setSyncing(false);
    if (n) refresh();
  }, [refresh]);

  const chooseLang = (l: Lang) => {
    store.set('av_lang', l);
    setLang(l);
  };

  // ---------- recording a visit ----------
  const startVisit = () => {
    stopSpeaking();
    setTranscript('');
    setDraft(null);
    setChanged([]);
    setListenError(null);
    setScreen('listen');
    chime('start');
    const ok = rec.start({
      continuous: true,
      silenceMs: 4000,
      firstMs: 9000,
      onInterim: setTranscript,
      onError: (e) => {
        if (e === 'not-allowed' || e === 'service-not-allowed') setListenError('Mic ki permission nahi mili. Neeche likh kar bhi bata sakti hain.');
        else if (e === 'network') setListenError('Internet nahi hai. Neeche likh dijiye, record phone par save hoga.');
      },
      onEnd: (text, alts) => {
        if (!text) {
          setListenError((prev) => prev ?? 'Awaaz saaf nahi aayi, phir se boliye.');
          speak(say.notClear, code);
          return;
        }
        process(text, alts);
      },
    });
    if (!ok) setListenError('Is browser mein voice nahi chalta (Chrome use karein). Neeche likh kar dekh sakti hain.');
  };

  const process = (text: string, alts: string[] = []) => {
    setTranscript(text);
    const r = parseVisit(text);
    const names = Array.from(
      new Set([r.draft.patientName, ...alts.map((a) => extractName(a).name)].filter(Boolean)),
    ).slice(0, 2);
    setNameAlts(r.confidence.patientName !== undefined && r.confidence.patientName < 0.7 ? names : []);
    setDraft(r.draft);
    setConf(r.confidence);
    setChanged([]);
    setScreen('confirm');
    setTimeout(() => readAndAsk(r.draft, r.confidence), 1400);
  };

  const missingOf = (d: VisitDraft): FieldKey[] =>
    REQUIRED.filter((k) => (k === 'patientName' ? !d.patientName : k === 'followUpDate' ? !d.followUpDate : false));

  const readAndAsk = async (d: VisitDraft, c: Partial<Record<FieldKey, number>>, onlyKeys?: FieldKey[]) => {
    setVoice('speaking');
    const missing = missingOf(d);
    let text = onlyKeys ? `${readback(d, onlyKeys)}. ${say.updated}` : readback(d);
    if (!onlyKeys && assessRisk(d).length) text += `. ${say.highRisk}`;
    if (missing.includes('patientName')) text += `. ${say.askName}`;
    else if (missing.includes('followUpDate')) text += `. ${say.askDate}`;
    else text += `. ${say.confirmQ}`;
    await speak(text, code);
    listenForReply(d, c);
  };

  const listenForReply = (d: VisitDraft, c: Partial<Record<FieldKey, number>>) => {
    if (!rec.supported) return setVoice('idle');
    setVoice('listening');
    rec.start({
      continuous: false,
      silenceMs: 2500,
      firstMs: 7000,
      onEnd: (text) => handleReply(text, d, c),
      onError: () => setVoice('idle'),
    });
  };

  const handleReply = async (text: string, d: VisitDraft, c: Partial<Record<FieldKey, number>>) => {
    if (!text) return setVoice('idle');
    if (isYes(text) && missingOf(d).length === 0) return save(d, c);
    if (isNo(text)) {
      setVoice('speaking');
      await speak(L === 'hi' ? 'Kya badalna hai? Boliye.' : say.confirmQ, code);
      return listenForReply(d, c);
    }
    correct(text, d, c);
  };

  const correct = (text: string, d = draft!, c = conf) => {
    // A missing name answered on its own ("Sunita Devi") counts as the name
    let input = text;
    if (!d.patientName && !/(naam|नाम|name)/i.test(text) && text.split(/\s+/).length <= 4) input = `naam ${text}`;
    const r = applyCorrection(d, c, input);
    if (!r.changed.length) {
      setVoice('speaking');
      speak(say.notClear, code).then(() => listenForReply(d, c));
      return;
    }
    setDraft(r.draft);
    setConf(r.confidence);
    setChanged(r.changed);
    if (r.changed.includes('patientName')) setNameAlts([]);
    readAndAsk(r.draft, r.confidence, r.changed);
  };

  const startCorrection = () => {
    if (!draft) return;
    stopSpeaking();
    setVoice('listening');
    const ok = rec.start({
      continuous: false,
      silenceMs: 2500,
      firstMs: 8000,
      onEnd: (text) => (text ? handleReply(text, draft, conf) : setVoice('idle')),
      onError: () => setVoice('idle'),
    });
    if (!ok) setVoice('idle');
  };

  const editField = (k: FieldKey, patch: Partial<VisitDraft>) => {
    if (!draft) return;
    const d = { ...draft, ...patch };
    setDraft(d);
    setConf({ ...conf, [k]: 1 });
    setChanged([k]);
    if (k === 'patientName') setNameAlts([]);
  };

  const save = async (d = draft!, c = conf) => {
    rec.abort();
    stopSpeaking();
    setVoice('idle');
    const reasons = assessRisk(d);
    const v: Visit = {
      ...d,
      id: `v-${Date.now()}`,
      createdAt: new Date().toISOString(),
      workerName: WORKER.name,
      village: WORKER.village,
      urgent: reasons.length > 0,
      urgentReasons: reasons,
      transcript,
      synced: false,
      confidence: c,
    };
    await putVisit(v);
    setLastSaved(v);
    await refresh();
    if (navigator.onLine) runSync();
    if (v.urgent) {
      setScreen('alert');
      chime('alert');
      setTimeout(() => speak(`${say.saved} ${say.highRisk}`, code), 500);
    } else {
      setScreen('saved');
      chime('success');
      setTimeout(() => speak(say.saved, code), 300);
    }
  };

  const cancel = () => {
    rec.abort();
    stopSpeaking();
    setVoice('idle');
    setScreen('home');
  };

  const markDone = async (v: Visit) => {
    await putVisit({ ...v, followUpDone: true, synced: false });
    await refresh();
    if (navigator.onLine) runSync();
  };

  const pending = useMemo(() => visits.filter((v) => !v.synced).length, [visits]);
  const mine = useMemo(() => visits.filter((v) => v.workerName === WORKER.name), [visits]);

  if (!ready) return <div className="min-h-dvh bg-ivory" />;
  if (!lang) return <Onboarding onPick={chooseLang} />;

  return (
    <main className="mx-auto min-h-dvh max-w-md bg-ivory">
      {screen === 'home' && (
        <Home
          worker={WORKER.name}
          visits={mine}
          lang={L}
          online={online}
          pending={pending}
          syncing={syncing}
          onMic={startVisit}
          onOpenPatient={setPatient}
          onChangeLang={() => {
            store.remove('av_lang');
            setLang(null);
          }}
        />
      )}
      {screen === 'listen' && (
        <Listening
          transcript={transcript}
          listening={rec.listening}
          error={listenError}
          onStop={rec.stop}
          onCancel={cancel}
          onRetry={startVisit}
          onTyped={(t) => {
            rec.abort();
            process(t);
          }}
        />
      )}
      {screen === 'confirm' && draft && (
        <Confirm
          draft={draft}
          conf={conf}
          transcript={transcript}
          nameAlts={nameAlts}
          changed={changed}
          voice={voice}
          risks={assessRisk(draft)}
          missing={missingOf(draft)}
          onConfirm={() => save()}
          onVoiceFix={startCorrection}
          onTypedFix={(t) => correct(t)}
          onReplay={() => readAndAsk(draft, conf)}
          onEdit={editField}
          onRerecord={startVisit}
          onCancel={cancel}
        />
      )}
      {screen === 'alert' && lastSaved && (
        <AlertScreen visit={lastSaved} online={online} onDone={() => setScreen('saved')} />
      )}
      {screen === 'saved' && lastSaved && (
        <Saved visit={lastSaved} onHome={() => setScreen('home')} onNext={startVisit} />
      )}
      {patient && (
        <PatientSheet name={patient} visits={visits} onClose={() => setPatient(null)} onDone={markDone} />
      )}
    </main>
  );
}
