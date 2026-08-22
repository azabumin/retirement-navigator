import type { Tier } from '../types';

export const TRIAL_DAYS = 7;
// Only the OCR health-record reader costs real API money -- the four calculators are pure
// client-side math (public formulas), so they stay unlimited forever, trial or not.
export const FREE_DAILY_OCR_LIMIT = 1;

function daysSince(dateKey: string): number {
  const start = new Date(`${dateKey}T00:00:00`);
  const now = new Date();
  const startLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTrial = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  return Math.floor((startLocal.getTime() - startOfTrial.getTime()) / 86_400_000);
}

export function getTier(trialStartDate: string): Tier {
  return daysSince(trialStartDate) < TRIAL_DAYS ? 'trial' : 'free';
}

export function trialDaysRemaining(trialStartDate: string): number {
  return Math.max(0, TRIAL_DAYS - daysSince(trialStartDate));
}

export function canUseOcr(tier: Tier, ocrCountToday: number): boolean {
  if (tier === 'trial') return true;
  return ocrCountToday < FREE_DAILY_OCR_LIMIT;
}
