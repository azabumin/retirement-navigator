import type {
  CareBurdenResult,
  DelayComparisonInput,
  DelayComparisonResult,
  HighCostMedicalResult,
  InheritanceResult,
  MedicalIncomeBracket,
} from '../types';

// ============================================================================
// 1. Kogaku-ryoyohi (高額療養費制度) -- High-Cost Medical Care Benefit
// Under-70 brackets, effective from the August 2026 revision.
// Source: MHLW (厚生労働省) 高額療養費制度 revision notice, cross-checked via
// https://www.kurabel-hoken.jp/learn/insurance-knowledge/high-cost-medical-care-limit/
// (2026-08-23). Verify against the MHLW page directly before changing these numbers --
// they are legally set figures, not estimates.
// ============================================================================

type BracketRule = {
  annualIncomeLabel: string; // rough annual-income guide shown to the user, not the legal test itself
  base: number;
  excessThreshold: number; // 0 when the limit is flat (brackets エ/オ have no % addon)
  excessRate: number; // 0 when flat
  multipleUseLimit: number; // limit from the 4th+ high-cost month within a rolling 12 months
  annualCap: number; // new household annual cap introduced in the 2026-08 revision
};

const MEDICAL_BRACKETS: Record<MedicalIncomeBracket, BracketRule> = {
  a: { annualIncomeLabel: '~1,160万円', base: 270_300, excessThreshold: 901_000, excessRate: 0.01, multipleUseLimit: 140_100, annualCap: 1_680_000 },
  i: { annualIncomeLabel: '770万~1,160万円', base: 179_100, excessThreshold: 597_000, excessRate: 0.01, multipleUseLimit: 93_000, annualCap: 1_110_000 },
  u: { annualIncomeLabel: '370万~770万円', base: 85_800, excessThreshold: 286_000, excessRate: 0.01, multipleUseLimit: 44_400, annualCap: 530_000 },
  e: { annualIncomeLabel: '~370万円', base: 61_500, excessThreshold: 0, excessRate: 0, multipleUseLimit: 44_400, annualCap: 530_000 },
  o: { annualIncomeLabel: '住民税非課税', base: 36_900, excessThreshold: 0, excessRate: 0, multipleUseLimit: 24_600, annualCap: 290_000 },
};

export function calcHighCostMedical(bracket: MedicalIncomeBracket, totalMedicalCost: number): HighCostMedicalResult {
  const rule = MEDICAL_BRACKETS[bracket];
  const selfPayLimit =
    rule.excessRate > 0 && totalMedicalCost > rule.excessThreshold
      ? Math.round(rule.base + (totalMedicalCost - rule.excessThreshold) * rule.excessRate)
      : rule.base;
  return {
    bracket,
    selfPayLimit: Math.min(selfPayLimit, totalMedicalCost),
    multipleUseLimit: rule.multipleUseLimit,
    annualCapAcrossHousehold: rule.annualCap,
    savedAmount: Math.max(0, totalMedicalCost - Math.min(selfPayLimit, totalMedicalCost)),
  };
}

export function medicalBracketLabel(bracket: MedicalIncomeBracket): string {
  return MEDICAL_BRACKETS[bracket].annualIncomeLabel;
}

// ============================================================================
// 2. Kaigo hoken (介護保険) burden rate -- 1/2/3-wari self-pay share
// Source: MHLW threshold PDF (合計所得金額 / 年金収入等の合計), cross-checked
// 2026-08-23. These are the actual legal thresholds, not rounded estimates.
// ============================================================================

export function calcCareBurdenRate(
  totalIncomeManYen: number, // 本人の合計所得金額, in 万円
  pensionPlusOtherIncomeManYen: number, // (年金収入+その他所得), in 万円
  isMultiPersonHousehold: boolean,
): CareBurdenResult {
  const threeWariPensionLine = isMultiPersonHousehold ? 463 : 340;
  const twoWariPensionLine = isMultiPersonHousehold ? 346 : 280;

  if (totalIncomeManYen >= 220 && pensionPlusOtherIncomeManYen >= threeWariPensionLine) {
    return { rate: 3 };
  }
  if (totalIncomeManYen >= 160 && pensionPlusOtherIncomeManYen >= twoWariPensionLine) {
    return { rate: 2 };
  }
  return { rate: 1 };
}

// ============================================================================
// 3. Inheritance-tax life-insurance exemption
// Source: National Tax Agency (国税庁) -- 500万円 x legal heirs for the life-insurance
// payout exemption, 3,000万円 + 600万円 x legal heirs for the overall basic deduction.
// ============================================================================

export function calcInheritanceExemption(legalHeirs: number): InheritanceResult {
  const heirs = Math.max(0, Math.floor(legalHeirs));
  return {
    lifeInsuranceExemption: heirs * 5_000_000,
    basicDeduction: 30_000_000 + heirs * 6_000_000,
  };
}

// ============================================================================
// 4. Now-vs-later delay comparison
// Deliberately does NOT invent a future premium -- the user brings both quotes from a
// real insurer simulator (the market report lists several free ones). This only does the
// arithmetic of comparing them, so no actuarial assumption is fabricated here.
// ============================================================================

export function calcDelayComparison(input: DelayComparisonInput): DelayComparisonResult {
  const monthsNow = Math.max(0, (input.payoutEndAge - input.currentAge) * 12);
  const monthsIfDelayed = Math.max(0, (input.payoutEndAge - (input.currentAge + input.delayYears)) * 12);
  const lifetimeCostNow = monthsNow * input.currentMonthlyPremium;
  const lifetimeCostIfDelayed = monthsIfDelayed * input.futureMonthlyPremium;
  return {
    yearsForgoneCoverage: input.delayYears,
    extraLifetimeCost: Math.round(lifetimeCostIfDelayed - lifetimeCostNow),
    monthsOfPremiumLostToDelay: input.delayYears * 12,
  };
}
