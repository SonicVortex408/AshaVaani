import type { Visit } from './types';
import { isoDate } from './parser';

function day(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return isoDate(d);
}
function ts(offsetDays: number, h = 10) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(h, 15, 0, 0);
  return d.toISOString();
}

type S = Partial<Visit> & Pick<Visit, 'id' | 'patientName' | 'category'>;
const base = (s: S): Visit => ({
  createdAt: ts(-3),
  workerName: 'Sunita',
  village: 'Rampur',
  area: '',
  ageText: '',
  symptoms: [],
  action: '',
  followUpPlace: '',
  urgent: false,
  urgentReasons: [],
  transcript: '',
  synced: true,
  confidence: {},
  ...s,
});

export function seedVisits(): Visit[] {
  return [
    base({
      id: 'seed-1', patientName: 'Sunita Devi', area: 'Ward 4, Rampur', category: 'pregnancy', ageText: '7 mahine garbh',
      bpSys: 150, bpDia: 95, symptoms: ['Sar dard (headache)'], action: 'PHC refer kiya',
      followUpDate: day(0), followUpTime: '09:30', followUpPlace: 'PHC', urgent: true,
      urgentReasons: ['Garbhavastha mein high BP (150/95)'], createdAt: ts(-3, 11),
      transcript: 'Sunita Devi, ward 4, saat mahine pregnant, BP 150 by 95, sar dard hai, PHC jaane bola.',
    }),
    base({
      id: 'seed-2', patientName: 'Meena Kumari', area: 'Ward 2, Rampur', category: 'newborn', ageText: '12 din ka',
      weightKg: 2.4, action: 'Stanpaan ki salah', followUpDate: day(0), followUpTime: '11:00', followUpPlace: 'Ghar (home visit)',
      createdAt: ts(-5, 9), transcript: 'Meena Kumari ka baccha, 12 din ka, vajan 2.4 kilo, stanpaan ki salah di.',
    }),
    base({
      id: 'seed-3', patientName: 'Rekha Patil', area: 'Ward 1, Rampur', category: 'vaccination', ageText: '9 mahine ka',
      action: 'Tika lagaya', followUpDate: day(0), followUpTime: '14:00', followUpPlace: 'Anganwadi', createdAt: ts(-28, 12),
      transcript: 'Rekha Patil ke bete ko 9 mahine ka teeka lagaya, measles ke liye Anganwadi bulaya.',
    }),
    base({
      id: 'seed-4', patientName: 'Pooja Yadav', area: 'Ward 3, Rampur', category: 'pregnancy', ageText: '5 mahine garbh',
      bpSys: 118, bpDia: 76, weightKg: 54, action: 'IFA / iron goli di', followUpDate: day(5), followUpPlace: 'Ghar (home visit)',
      createdAt: ts(-1, 16),
    }),
    base({
      id: 'seed-5', patientName: 'Farzana Bano', area: 'Ward 5, Rampur', category: 'pregnancy', ageText: '8 mahine garbh',
      bpSys: 128, bpDia: 84, action: 'Calcium di', followUpDate: day(-1), followUpPlace: 'PHC', createdAt: ts(-8, 10),
    }),
    // Other workers (for ANM dashboard)
    base({
      id: 'seed-6', workerName: 'Kavita', village: 'Sonpur', patientName: 'Anjali Kumari', area: 'Sonpur', category: 'newborn',
      ageText: '6 din ka', weightKg: 1.8, symptoms: ['Doodh nahi pee raha (poor feeding)'], action: 'ANM ko bataya',
      followUpDate: day(1), followUpPlace: 'PHC', urgent: true, urgentReasons: ['Kam vajan navjat (1.8 kg)'], createdAt: ts(0, 9),
    }),
    base({
      id: 'seed-7', workerName: 'Kavita', village: 'Sonpur', patientName: 'Geeta Devi', area: 'Sonpur', category: 'tb',
      ageText: '45 saal', symptoms: ['Khansi (cough)'], action: 'TB dawai di (DOTS)', followUpDate: day(-2), followUpPlace: 'Ghar (home visit)',
      createdAt: ts(-9, 13),
    }),
    base({
      id: 'seed-8', workerName: 'Lakshmi', village: 'Bhavanipur', patientName: 'Savitri Bai', area: 'Bhavanipur', category: 'pregnancy',
      ageText: '6 mahine garbh', bpSys: 142, bpDia: 92, symptoms: ['Sujan (swelling)'], action: 'PHC refer kiya',
      followUpDate: day(-1), followUpPlace: 'PHC', urgent: true, urgentReasons: ['Garbhavastha mein high BP (142/92)'], createdAt: ts(-2, 15),
    }),
    base({
      id: 'seed-9', workerName: 'Lakshmi', village: 'Bhavanipur', patientName: 'Rani Kumari', area: 'Bhavanipur', category: 'vaccination',
      ageText: '6 hafte ka', action: 'Tika lagaya', followUpDate: day(28), followUpPlace: 'Anganwadi', createdAt: ts(-1, 11),
    }),
    base({
      id: 'seed-10', workerName: 'Kavita', village: 'Sonpur', patientName: 'Mamta Singh', area: 'Sonpur', category: 'pregnancy',
      ageText: '4 mahine garbh', bpSys: 112, bpDia: 72, action: 'IFA / iron goli di', followUpDate: day(10), followUpPlace: 'Ghar (home visit)',
      createdAt: ts(-4, 10),
    }),
  ];
}
