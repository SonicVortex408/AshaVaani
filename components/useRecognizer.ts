'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useRef, useState } from 'react';
import { getRecognitionCtor, stopSpeaking } from '@/lib/speech';

export interface ListenOpts {
  continuous?: boolean;
  /** stop after this much silence once speech has started */
  silenceMs?: number;
  /** stop if nothing is heard at all within this time */
  firstMs?: number;
  onInterim?: (text: string) => void;
  onEnd: (finalText: string, alternatives: string[]) => void;
  onError?: (code: string) => void;
}

export function useRecognizer(langCode: string) {
  const recRef = useRef<any>(null);
  const [listening, setListening] = useState(false);

  const start = useCallback(
    (o: ListenOpts) => {
      const Ctor = getRecognitionCtor();
      if (!Ctor) return false;
      stopSpeaking();
      if (recRef.current) {
        recRef.current.onend = null;
        try { recRef.current.abort(); } catch {}
      }
      const r = new Ctor();
      r.lang = langCode;
      r.continuous = o.continuous ?? true;
      r.interimResults = true;
      r.maxAlternatives = 3;
      let finalText = '';
      let latest = '';
      let alts: string[] = [];
      let timer: ReturnType<typeof setTimeout> | undefined;
      const arm = (ms: number) => {
        clearTimeout(timer);
        timer = setTimeout(() => { try { r.stop(); } catch {} }, ms);
      };
      r.onresult = (e: any) => {
        let fin = '';
        let inter = '';
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) {
            fin += res[0].transcript + ' ';
            if (i === 0) {
              alts = [];
              for (let j = 1; j < res.length; j++) alts.push(res[j].transcript);
            }
          } else inter += res[0].transcript;
        }
        finalText = fin;
        latest = (fin + inter).trim();
        o.onInterim?.(latest);
        arm(o.silenceMs ?? 4000);
      };
      r.onerror = (e: any) => o.onError?.(e.error);
      r.onend = () => {
        clearTimeout(timer);
        setListening(false);
        recRef.current = null;
        o.onEnd((finalText || latest).trim(), alts);
      };
      try {
        r.start();
      } catch {
        return false;
      }
      recRef.current = r;
      setListening(true);
      arm(o.firstMs ?? 8000);
      return true;
    },
    [langCode],
  );

  const stop = useCallback(() => {
    try { recRef.current?.stop(); } catch {}
  }, []);

  const abort = useCallback(() => {
    if (recRef.current) {
      recRef.current.onend = null;
      try { recRef.current.abort(); } catch {}
      recRef.current = null;
    }
    setListening(false);
  }, []);

  return { start, stop, abort, listening, supported: typeof window !== 'undefined' && !!getRecognitionCtor() };
}
