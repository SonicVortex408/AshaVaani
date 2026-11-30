import type { FieldKey, VisitDraft } from './types';
import { CATEGORY_SHORT } from './types';
import { digits, isoDate } from './parser';

export function todayIso() {
  return isoDate(new Date());
}

export function relDay(iso?: string): string {
  if (!iso) return '';
  const t = new Date(todayIso() + 'T00:00:00');
  const d = new Date(iso + 'T00:00:00');
  const diff = Math.round((d.getTime() - t.getTime()) / 86400000);
  if (diff === 0) return 'Aaj';
  if (diff === 1) return 'Kal';
  if (diff === 2) return 'Parso';
  if (diff < 0) return `${-diff} din pehle`;
  return `${diff} din baad`;
}

export function fmtDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function fmtTime(t?: string) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
}

const num = (n: number) => digits(String(n)).replace(' . ', ' point ');
const symShort = (s: string) => s.replace(/\s*\(.*\)/, '');

export function fieldValue(k: FieldKey, d: VisitDraft): string {
  switch (k) {
    case 'patientName': return d.patientName;
    case 'area': return d.area;
    case 'category': return CATEGORY_SHORT[d.category];
    case 'age': return d.ageText;
    case 'bp': return d.bpSys ? `${d.bpSys}/${d.bpDia} mmHg` : '';
    case 'weight': return d.weightKg !== undefined ? `${d.weightKg} kg` : '';
    case 'temp': return d.tempF ? `${d.tempF}°F` : '';
    case 'symptoms': return d.symptoms.join(', ');
    case 'action': return d.action;
    case 'followUpDate': return d.followUpDate ? `${fmtDate(d.followUpDate)} · ${relDay(d.followUpDate)}` : '';
    case 'followUpPlace': return d.followUpPlace;
  }
}

export function fieldSpeech(k: FieldKey, d: VisitDraft): string {
  switch (k) {
    case 'patientName': return d.patientName;
    case 'area': return d.area;
    case 'category': return CATEGORY_SHORT[d.category];
    case 'age': return d.ageText;
    case 'bp': return d.bpSys ? `BP ${num(d.bpSys)} by ${num(d.bpDia!)}` : '';
    case 'weight': return d.weightKg !== undefined ? `vajan ${num(d.weightKg)} kilo` : '';
    case 'temp': return d.tempF ? `bukhar ${num(d.tempF)} degree` : '';
    case 'symptoms': return d.symptoms.map(symShort).join(', ');
    case 'action': return d.action;
    case 'followUpDate': {
      if (!d.followUpDate) return '';
      const dt = new Date(d.followUpDate + 'T00:00:00');
      return `follow-up ${dt.toLocaleDateString('en-IN', { weekday: 'long' })}, ${dt.getDate()} ${dt.toLocaleDateString('en-IN', { month: 'long' })}`;
    }
    case 'followUpPlace': return d.followUpPlace ? symShort(d.followUpPlace) : '';
  }
}

export const READBACK_ORDER: FieldKey[] = ['patientName', 'area', 'age', 'bp', 'weight', 'temp', 'symptoms', 'followUpDate', 'followUpPlace'];

export function readback(d: VisitDraft, keys: FieldKey[] = READBACK_ORDER) {
  return keys.map((k) => fieldSpeech(k, d)).filter(Boolean).join('. ');
}
