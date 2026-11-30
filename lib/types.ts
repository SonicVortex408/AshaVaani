export type Category = 'pregnancy' | 'newborn' | 'vaccination' | 'tb' | 'other';

export type FieldKey =
  | 'patientName'
  | 'area'
  | 'category'
  | 'age'
  | 'bp'
  | 'weight'
  | 'temp'
  | 'symptoms'
  | 'action'
  | 'followUpDate'
  | 'followUpPlace';

export interface VisitDraft {
  patientName: string;
  area: string;
  category: Category;
  ageText: string;
  bpSys?: number;
  bpDia?: number;
  weightKg?: number;
  tempF?: number;
  symptoms: string[];
  action: string;
  followUpDate?: string; // YYYY-MM-DD
  followUpTime?: string; // HH:MM
  followUpPlace: string;
}

export interface Visit extends VisitDraft {
  id: string;
  createdAt: string;
  workerName: string;
  village: string;
  urgent: boolean;
  urgentReasons: string[];
  transcript: string;
  synced: boolean;
  followUpDone?: boolean;
  confidence: Partial<Record<FieldKey, number>>;
}

export interface ParseResult {
  draft: VisitDraft;
  confidence: Partial<Record<FieldKey, number>>;
  found: Set<FieldKey>;
}

export const CATEGORY_LABEL: Record<Category, string> = {
  pregnancy: 'Garbhavastha (Pregnancy)',
  newborn: 'Navjat shishu (Newborn)',
  vaccination: 'Tikakaran (Vaccination)',
  tb: 'TB',
  other: 'Anya (Other)',
};

export const CATEGORY_SHORT: Record<Category, string> = {
  pregnancy: 'Pregnancy',
  newborn: 'Newborn',
  vaccination: 'Vaccination',
  tb: 'TB',
  other: 'Other',
};
