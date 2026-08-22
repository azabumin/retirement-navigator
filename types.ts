export type Lang = 'ja' | 'ko' | 'en' | 'vi' | 'zh' | 'id' | 'tl' | 'th' | 'my' | 'ne' | 'pt';

export type LanguageMeta = {
  code: Lang;
  native: string;
  english: string;
};

// Same 11-language set and ordering as the prescription-reader / food-calorie-scanner sibling
// apps, for consistency across the user's app family.
export const LANGUAGES: LanguageMeta[] = [
  { code: 'ja', native: '日本語', english: 'Japanese' },
  { code: 'ko', native: '한국어', english: 'Korean' },
  { code: 'en', native: 'English', english: 'English' },
  { code: 'vi', native: 'Tiếng Việt', english: 'Vietnamese' },
  { code: 'zh', native: '中文', english: 'Chinese' },
  { code: 'id', native: 'Bahasa Indonesia', english: 'Indonesian' },
  { code: 'tl', native: 'Filipino', english: 'Filipino (Tagalog)' },
  { code: 'th', native: 'ภาษาไทย', english: 'Thai' },
  { code: 'my', native: 'မြန်မာ', english: 'Burmese' },
  { code: 'ne', native: 'नेपाली', english: 'Nepali' },
  { code: 'pt', native: 'Português', english: 'Portuguese' },
];

// Membership tier -- everyone gets a 7-day full-access trial, then drops to 'free' forever
// (limited, never blocked). There is no paid tier in this MVP -- see lib/membership.ts.
export type Tier = 'trial' | 'free';

// ---- Kogaku-ryoyohi (High-Cost Medical Care) calculator ----
export type MedicalIncomeBracket = 'a' | 'i' | 'u' | 'e' | 'o';

export type HighCostMedicalResult = {
  bracket: MedicalIncomeBracket;
  selfPayLimit: number; // yen, this month
  multipleUseLimit: number; // yen, if this is the 4th+ high-cost month within 12 months
  annualCapAcrossHousehold: number; // yen, new 2026-08 annual cap
  savedAmount: number; // totalMedicalCost - selfPayLimit
};

// ---- Kaigo hoken (Long-Term Care Insurance) burden-rate calculator ----
export type CareBurdenResult = {
  rate: 1 | 2 | 3;
};

// ---- Inheritance-tax life-insurance exemption calculator ----
export type InheritanceResult = {
  lifeInsuranceExemption: number; // 500万円 x heirs
  basicDeduction: number; // 3000万円 + 600万円 x heirs
};

// ---- Now vs. later premium-delay comparison ----
export type DelayComparisonInput = {
  currentAge: number;
  currentMonthlyPremium: number; // real quote from an insurer's own simulator
  delayYears: number;
  futureMonthlyPremium: number; // real quote from an insurer's own simulator, for age+delayYears
  payoutEndAge: number; // when premium payments stop (e.g. 80, or 'whole life' proxied as 90)
};

export type DelayComparisonResult = {
  yearsForgoneCoverage: number;
  extraLifetimeCost: number; // how much more is paid in total by waiting, given both quotes
  monthsOfPremiumLostToDelay: number; // delayYears x 12, framed as "months you paid nothing but were also uncovered"
};

// ---- Health-record OCR summary (photo -> plain-language structuring) ----
export type HealthRecordItem = {
  label: string; // e.g. a lab value name, or a medication name
  value: string; // the reading/dose as printed
  flag: 'normal' | 'attention' | 'unclear'; // never a diagnosis -- just whether it's flagged on the document itself
  note: string; // plain-language restatement of what's printed, not medical advice
};

export type HealthRecordSummary = {
  documentType: string; // e.g. "健康診断結果" / "お薬手帳"
  items: HealthRecordItem[];
  generalNotes: string;
};
