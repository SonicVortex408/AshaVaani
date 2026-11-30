/**
 * On-device visit understanding for code-mixed Hindi / English (Roman + Devanagari).
 * Turns a free-form spoken report into a structured record with per-field confidence.
 * Every value is validated in code (ranges, dates) rather than trusted blindly.
 */
import type { Category, FieldKey, ParseResult, VisitDraft } from './types';

const DEV_DIGITS: Record<string, string> = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };

const NUM_WORDS: Record<string, string> = {
  ek: '1', one: '1', एक: '1',
  do: '2', two: '2', दो: '2',
  teen: '3', tin: '3', three: '3', तीन: '3',
  char: '4', chaar: '4', four: '4', चार: '4',
  panch: '5', paanch: '5', five: '5', पांच: '5', पाँच: '5',
  chhe: '6', chah: '6', che: '6', six: '6', छह: '6', छः: '6', छे: '6',
  saat: '7', sat: '7', seven: '7', सात: '7',
  aath: '8', ath: '8', eight: '8', आठ: '8',
  nau: '9', nine: '9', नौ: '9',
  das: '10', ten: '10', दस: '10',
};

const ROMAN_FIX: [RegExp, string][] = [
  [/बी\s?\.?\s?पी/g, 'bp'],
  [/बीपी/g, 'bp'],
  [/ब्लड\s?प्रेशर/g, 'bp'],
  [/blood pressure/g, 'bp'],
  [/पी\s?एच\s?सी|पीएचसी/g, 'phc'],
  [/सी\s?एच\s?सी|सीएचसी/g, 'chc'],
  [/ए\s?एन\s?एम|एएनएम/g, 'anm'],
  [/टी\s?बी|टीबी/g, 'tb'],
  [/ओ\s?आर\s?एस|ओआरएस/g, 'ors'],
  [/आयरन|आइरन/g, 'iron'],
  [/किलो(ग्राम)?|केजी/g, 'kg'],
  [/kilo(gram)?s?\b/g, 'kg'],
  [/बाय|ओवर/g, 'by'],
  [/डिग्री/g, 'degree'],
];

function normalize(text: string): string {
  let t = text.toLowerCase().replace(/[०-९]/g, (d) => DEV_DIGITS[d]);
  for (const [re, rep] of ROMAN_FIX) t = t.replace(re, ` ${rep} `);
  t = t.replace(/[,।.!?;:]+(?!\d)/g, ' , ');
  t = t
    .split(/\s+/)
    .map((w) => NUM_WORDS[w] ?? w)
    .join(' ');
  // "150 / 95", "150-95"
  return t.replace(/\s+/g, ' ').trim();
}

const has = (t: string, words: string[]) => words.some((w) => t.includes(w));

const CATEGORY_WORDS: [Category, string[]][] = [
  ['newborn', ['newborn', 'new born', 'navjat', 'नवजात', 'शिशु', 'shishu', 'delivery hui', 'डिलीवरी हुई', 'paida', 'पैदा', 'जन्म']],
  ['pregnancy', ['pregnant', 'pregnancy', 'प्रेग्नेंट', 'प्रेगनेंट', 'garbh', 'गर्भ', 'गर्भवती', 'pet se', 'पेट से', 'anc', 'bhari pair']],
  ['tb', [' tb ', 'tb ', 'tuberculosis', 'टीबी', 'dots', 'tb dawai']],
  ['vaccination', ['tika', 'teeka', 'टीका', 'टीके', 'vaccin', 'वैक्सीन', 'वैक्सीनेशन', 'injection', 'इंजेक्शन', 'polio', 'पोलियो', 'bcg', 'measles', 'खसरा']],
];

const SYMPTOMS: [string, string[]][] = [
  ['Sar dard (headache)', ['sar dard', 'sir dard', 'सर दर्द', 'सिर दर्द', 'headache', 'sardard']],
  ['Bukhar (fever)', ['bukhar', 'बुखार', 'fever', 'ताप']],
  ['Ulti (vomiting)', ['ulti', 'उल्टी', 'vomit']],
  ['Sujan (swelling)', ['sujan', 'soojan', 'सूजन', 'swelling']],
  ['Khansi (cough)', ['khansi', 'खांसी', 'खाँसी', 'cough']],
  ['Chakkar (dizziness)', ['chakkar', 'चक्कर', 'dizz']],
  ['Pet dard (abdominal pain)', ['pet dard', 'पेट दर्द', 'pet me dard', 'पेट में दर्द', 'stomach pain']],
  ['Khoon aana (bleeding)', ['bleeding', 'ब्लीडिंग', 'khoon', 'खून', 'रक्तस्राव']],
  ['Kamzori (weakness)', ['kamzori', 'कमजोरी', 'कमज़ोरी', 'weakness']],
  ['Dast (diarrhoea)', ['dast', 'दस्त', 'loose motion', 'diarr']],
  ['Dhundhla dikhna (blurred vision)', ['dhundhla', 'धुंधला', 'blur']],
  ['Doodh nahi pee raha (poor feeding)', ['doodh nahi', 'दूध नहीं', 'feed nahi', 'not feeding']],
  ['Saans phoolna (breathlessness)', ['saans', 'सांस', 'साँस', 'breath']],
];

const ACTIONS: [string, (t: string) => boolean][] = [
  ['PHC refer kiya', (t) => /phc|chc/.test(t) && has(t, ['jaane', 'jane', 'जाने', 'जाना', 'refer', 'रेफर', 'bheja', 'भेजा', 'bola', 'बोला', 'kaha', 'कहा', 'dikhana', 'दिखा'])],
  ['IFA / iron goli di', (t) => has(t, ['iron', 'ifa', 'goli', 'गोली'])],
  ['Calcium di', (t) => has(t, ['calcium', 'कैल्शियम'])],
  ['Tika lagaya', (t) => has(t, ['tika laga', 'teeka laga', 'टीका लगा', 'vaccine laga', 'injection laga', 'इंजेक्शन लगा', 'वैक्सीन लगा'])],
  ['ORS / zinc diya', (t) => has(t, ['ors', 'zinc', 'जिंक'])],
  ['ANM ko bataya', (t) => has(t, ['anm'])],
  ['TB dawai di (DOTS)', (t) => has(t, ['dots', 'tb dawai', 'tb ki dawai'])],
  ['Stanpaan ki salah', (t) => has(t, ['stanpaan', 'स्तनपान', 'breastfeed', 'doodh pilane'])],
];

const WEEKDAYS: [number, string[]][] = [
  [1, ['monday', 'somvar', 'somwar', 'सोमवार', 'मंडे']],
  [2, ['tuesday', 'mangalvar', 'mangalwar', 'मंगलवार', 'ट्यूसडे']],
  [3, ['wednesday', 'budhvar', 'budhwar', 'बुधवार', 'वेडनेसडे']],
  [4, ['thursday', 'guruvar', 'guruwar', 'brihaspativar', 'गुरुवार', 'बृहस्पतिवार', 'थर्सडे']],
  [5, ['friday', 'shukravar', 'shukrawar', 'शुक्रवार', 'फ्राइडे']],
  [6, ['saturday', 'shanivar', 'shaniwar', 'शनिवार', 'सैटरडे']],
  [0, ['sunday', 'ravivar', 'raviwar', 'itvaar', 'इतवार', 'रविवार', 'संडे']],
];

const PLACES: [string, string[]][] = [
  ['PHC', ['phc']],
  ['CHC', ['chc']],
  ['Zila Aspataal', ['district', 'zila', 'जिला', 'hospital', 'अस्पताल', 'हॉस्पिटल', 'aspatal']],
  ['Anganwadi', ['anganwadi', 'आंगनवाड़ी', 'आंगनबाड़ी', 'awc']],
  ['Ghar (home visit)', ['ghar', 'घर']],
];

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(base: Date, n: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}

const STOP_FOR_NAME = /^(ward|वार्ड|gaon|गांव|गाँव|village|mohalla|मोहल्ला|basti|बस्ती|age|umar|उम्र|bp|ka|ki|ke|का|की|के|hai|है|ko|को|\d|,)/;

function titleCase(s: string) {
  return s.replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

export function extractName(raw: string): { name: string; conf: number } {
  const clean = raw.trim();
  const comma = clean.split(/[,।]/)[0].split(/\s(?:ka|ki|ke|का|की|के)\s/i)[0].trim();
  const catHit = (w: string) => CATEGORY_WORDS.some(([, ws]) => ws.some((x) => x.trim() === w));
  if (clean.match(/[,।]/) && comma.split(/\s+/).length <= 4 && comma.length > 1) {
    return { name: titleCase(comma), conf: 0.92 };
  }
  const words = clean.split(/\s+/);
  const out: string[] = [];
  for (const w of words) {
    const lw = w.toLowerCase();
    if (STOP_FOR_NAME.test(lw) || catHit(lw) || NUM_WORDS[lw]) break;
    out.push(w.replace(/[,।.]/g, ''));
    if (out.length >= 3) break;
  }
  if (!out.length) return { name: '', conf: 0 };
  const next = (words[out.length] || '').toLowerCase();
  const conf = /^(ward|वार्ड|gaon|गांव|गाँव)/.test(next) ? 0.8 : 0.62;
  return { name: titleCase(out.join(' ')), conf };
}

export function parseVisit(text: string, today = new Date()): ParseResult {
  const t = ` ${normalize(text)} `;
  const confidence: Partial<Record<FieldKey, number>> = {};
  const found = new Set<FieldKey>();
  const draft: VisitDraft = {
    patientName: '',
    area: '',
    category: 'other',
    ageText: '',
    symptoms: [],
    action: '',
    followUpPlace: '',
  };
  const set = (k: FieldKey, c: number) => {
    found.add(k);
    confidence[k] = c;
  };

  // Name
  const { name, conf } = extractName(text);
  if (name) {
    draft.patientName = name;
    set('patientName', conf);
  }

  // Area / ward / village
  const ward = t.match(/(?:ward|वार्ड|vard)\s*(?:no\.?|number|नंबर|नम्बर)?\s*(\d{1,3})/);
  const village = t.match(/(\S+)\s+(?:gaon|gaanv|गांव|गाँव)\b/) || t.match(/(?:village|gaon|गांव|गाँव)\s+(\S+)/);
  const areaParts: string[] = [];
  if (ward) areaParts.push(`Ward ${ward[1]}`);
  if (village && !/^(ke|ka|ki|के|का|की|,)$/.test(village[1])) areaParts.push(titleCase(village[1]));
  if (areaParts.length) {
    draft.area = areaParts.join(', ');
    set('area', 0.9);
  }

  // Category
  for (const [cat, words] of CATEGORY_WORDS) {
    if (has(t, words)) {
      draft.category = cat;
      set('category', 0.9);
      break;
    }
  }

  // Age / duration
  const months = t.match(/(\d{1,2})\s*(?:mahine|mahina|maheene|month|months|महीने|महीना|माह|मंथ)/);
  const weeks = t.match(/(\d{1,2})\s*(?:hafte|hafta|week|weeks|सप्ताह|हफ्ते|हफ़्ते|वीक)/);
  const days = t.match(/(\d{1,3})\s*(?:din|day|days|दिन)\s*(?:ka|ki|ke|का|की|के|old|purana)/);
  const years = t.match(/(\d{1,2})\s*(?:saal|sal|year|years|साल|वर्ष)/);
  if (draft.category === 'pregnancy' && (months || weeks)) {
    const n = Number((months || weeks)![1]);
    const ok = months ? n >= 1 && n <= 10 : n >= 4 && n <= 42;
    draft.ageText = months ? `${n} mahine garbh` : `${n} hafte garbh`;
    set('age', ok ? 0.9 : 0.4);
  } else if (days) {
    draft.ageText = `${days[1]} din ka`;
    set('age', 0.88);
  } else if (months) {
    draft.ageText = `${months[1]} mahine ka`;
    set('age', 0.85);
  } else if (years) {
    draft.ageText = `${years[1]} saal`;
    set('age', 0.85);
  }

  // BP
  const bp =
    t.match(/bp[^\d]{0,18}(\d{2,3})\s*(?:by|bai|\/|over|on|पर|ऑन|से|-)?\s*(\d{2,3})/) ||
    t.match(/\b(\d{2,3})\s*\/\s*(\d{2,3})\b/);
  if (bp) {
    const sys = Number(bp[1]);
    const dia = Number(bp[2]);
    draft.bpSys = sys;
    draft.bpDia = dia;
    const valid = sys >= 70 && sys <= 230 && dia >= 40 && dia <= 150 && sys > dia;
    set('bp', valid ? 0.88 : 0.35);
  } else if (/bp\s*(?:thoda|bahut|बहुत|थोड़ा)?\s*(?:high|हाई|badha|बढ़ा|jyada|ज्यादा|zyada)/.test(t)) {
    draft.symptoms.push('BP high bataya (reading nahi)');
  }

  // Weight
  const kgGram = t.match(/(\d)\s*kg\s*(\d{2,3})\s*(?:gram|ग्राम)/);
  const kg = t.match(/(\d{1,3}(?:\.\d{1,2})?)\s*kg/);
  if (kgGram) {
    draft.weightKg = Number(kgGram[1]) + Number(kgGram[2]) / 1000;
  } else if (kg) {
    draft.weightKg = Number(kg[1]);
  }
  if (draft.weightKg !== undefined) {
    const w = draft.weightKg;
    const ok = draft.category === 'newborn' ? w >= 0.5 && w <= 6 : w >= 1 && w <= 150;
    set('weight', ok ? 0.88 : 0.4);
  }

  // Temperature
  const temp =
    t.match(/(\d{2,3}(?:\.\d)?)\s*(?:degree|°|डिग्री|f\b)/) ||
    t.match(/(?:bukhar|बुखार|fever|temperature|तापमान|टेंपरेचर)[^\d]{0,14}(\d{2,3}(?:\.\d)?)/);
  if (temp) {
    const v = Number(temp[1]);
    draft.tempF = v;
    set('temp', v >= 94 && v <= 108 ? 0.88 : 0.35);
  }

  // Symptoms
  for (const [label, words] of SYMPTOMS) if (has(t, words)) draft.symptoms.push(label);
  if (draft.symptoms.length) set('symptoms', 0.85);

  // Action
  const acts = ACTIONS.filter(([, fn]) => fn(t)).map(([a]) => a);
  if (acts.length) {
    draft.action = acts.join(', ');
    set('action', 0.85);
  }

  // Follow-up date
  let fu: Date | undefined;
  let fuConf = 0;
  for (const [dow, words] of WEEKDAYS) {
    if (has(t, words)) {
      let diff = (dow - today.getDay() + 7) % 7;
      if (diff === 0) diff = 7;
      fu = addDays(today, diff);
      fuConf = 0.9;
      break;
    }
  }
  if (!fu) {
    const dinBaad = t.match(/(\d{1,2})\s*(?:din|दिन)\s*(?:baad|bad|बाद|me|में)/);
    const tarikh = t.match(/(\d{1,2})\s*(?:tarikh|tareekh|तारीख|तारीख़|date)/);
    if (dinBaad) {
      fu = addDays(today, Number(dinBaad[1]));
      fuConf = 0.9;
    } else if (tarikh) {
      const d = Number(tarikh[1]);
      const c = new Date(today.getFullYear(), today.getMonth(), d);
      if (c <= today) c.setMonth(c.getMonth() + 1);
      fu = c;
      fuConf = d >= 1 && d <= 31 ? 0.85 : 0.3;
    } else if (has(t, ['agle hafte', 'agle week', 'next week', 'अगले हफ्ते', 'अगले सप्ताह', 'अगले वीक'])) {
      fu = addDays(today, 7);
      fuConf = 0.75;
    } else if (has(t, ['parso', 'parson', 'परसों', 'day after tomorrow'])) {
      fu = addDays(today, 2);
      fuConf = 0.85;
    } else if (has(t, [' kal ', 'कल', 'tomorrow'])) {
      fu = addDays(today, 1);
      fuConf = 0.72;
    }
  }
  if (fu) {
    draft.followUpDate = isoDate(fu);
    set('followUpDate', fuConf);
  }

  // Follow-up place
  for (const [label, words] of PLACES) {
    if (has(t, words)) {
      draft.followUpPlace = label;
      set('followUpPlace', 0.88);
      break;
    }
  }
  if (!draft.followUpPlace && draft.followUpDate) {
    draft.followUpPlace = 'Ghar (home visit)';
    set('followUpPlace', 0.6);
  }

  return { draft, confidence, found };
}

/** Apply a spoken correction: only fields actually mentioned are changed. */
export function applyCorrection(
  current: VisitDraft,
  conf: Partial<Record<FieldKey, number>>,
  text: string,
): { draft: VisitDraft; confidence: Partial<Record<FieldKey, number>>; changed: FieldKey[] } {
  const { draft: p, confidence: pc, found } = parseVisit(text);
  const next: VisitDraft = { ...current, symptoms: [...current.symptoms] };
  const nextConf = { ...conf };
  const changed: FieldKey[] = [];
  const n = normalize(text);
  const nameCue = /(naam|नाम|name)/.test(n);
  for (const k of found) {
    if (k === 'patientName' && !nameCue) continue; // avoid treating "BP 140..." as a name
    if (k === 'category' && current.category !== 'other' && !/(category|prakar|प्रकार)/.test(n)) continue;
    switch (k) {
      case 'patientName': {
        const m = text.match(/(?:naam|नाम|name)\s*(?:hai|है|is)?\s*(.+?)(?:\s*(?:hai|है))?$/i);
        next.patientName = m ? titleCase(m[1].trim()) : p.patientName;
        break;
      }
      case 'bp':
        next.bpSys = p.bpSys;
        next.bpDia = p.bpDia;
        break;
      case 'weight':
        next.weightKg = p.weightKg;
        break;
      case 'temp':
        next.tempF = p.tempF;
        break;
      case 'age':
        next.ageText = p.ageText;
        break;
      case 'symptoms':
        next.symptoms = Array.from(new Set([...next.symptoms, ...p.symptoms]));
        break;
      default:
        (next as unknown as Record<string, unknown>)[k] = (p as unknown as Record<string, unknown>)[k];
    }
    nextConf[k] = Math.max(pc[k] ?? 0.9, 0.9);
    changed.push(k);
  }
  return { draft: next, confidence: nextConf, changed };
}

export function assessRisk(d: VisitDraft): string[] {
  const r: string[] = [];
  const preg = d.category === 'pregnancy';
  const sym = d.symptoms.join(' ').toLowerCase();
  if (d.bpSys && d.bpDia) {
    if (d.bpSys >= 160 || d.bpDia >= 110) r.push(`BP ${d.bpSys}/${d.bpDia}: bahut zyada (severe)`);
    else if (preg && (d.bpSys >= 140 || d.bpDia >= 90)) r.push(`Garbhavastha mein high BP (${d.bpSys}/${d.bpDia})`);
  }
  if (preg && sym.includes('bp high')) r.push('Garbhavastha mein BP high bataya: reading lein');
  if (d.tempF && d.tempF > 102) r.push(`Tez bukhar (${d.tempF}°F)`);
  if (d.category === 'newborn' && d.weightKg !== undefined && d.weightKg < 2) r.push(`Kam vajan navjat (${d.weightKg} kg)`);
  if (d.category === 'newborn' && sym.includes('fever')) r.push('Navjat ko bukhar');
  if (d.category === 'newborn' && sym.includes('breathless')) r.push('Navjat ko saans ki takleef');
  if (preg && sym.includes('bleeding')) r.push('Garbhavastha mein khoon aana');
  if (preg && sym.includes('headache') && (sym.includes('blurred') || sym.includes('swelling')))
    r.push('Pre-eclampsia ke lakshan (sar dard + sujan/dhundhla)');
  return r;
}

export const REQUIRED: FieldKey[] = ['patientName', 'category', 'followUpDate'];

const YES = ['haan', 'han', 'ha', 'haa', 'sahi', 'theek', 'thik', 'ok', 'okay', 'yes', 'correct', 'हाँ', 'हां', 'हा', 'सही', 'ठीक', 'होय', 'बरोबर', 'হ্যাঁ', 'ঠিক', 'ஆமாம்', 'சரி'];
const NO = ['nahi', 'nahin', 'no', 'galat', 'नहीं', 'नही', 'गलत', 'नाही', 'না', 'இல்லை'];

export function isYes(text: string) {
  const w = text.toLowerCase().replace(/[.,!?।]/g, '').split(/\s+/);
  return w.length <= 4 && w.some((x) => YES.includes(x)) && !w.some((x) => NO.includes(x));
}
export function isNo(text: string) {
  const w = text.toLowerCase().replace(/[.,!?।]/g, '').split(/\s+/);
  return w.length <= 2 && w.some((x) => NO.includes(x));
}

export const digits = (n: number | string) => String(n).split('').join(' ');
