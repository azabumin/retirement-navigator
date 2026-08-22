import AsyncStorage from '@react-native-async-storage/async-storage';

const TRIAL_START_KEY = 'retirement-navigator:trialStart';
const OCR_COUNT_PREFIX = 'retirement-navigator:ocrCount:';

function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function ensureTrialStart(): Promise<string> {
  const existing = await AsyncStorage.getItem(TRIAL_START_KEY);
  if (existing) return existing;
  const today = todayKey();
  await AsyncStorage.setItem(TRIAL_START_KEY, today);
  return today;
}

export async function loadOcrCountToday(): Promise<number> {
  const raw = await AsyncStorage.getItem(`${OCR_COUNT_PREFIX}${todayKey()}`);
  return raw ? parseInt(raw, 10) : 0;
}

export async function incrementOcrCountToday(): Promise<number> {
  const next = (await loadOcrCountToday()) + 1;
  await AsyncStorage.setItem(`${OCR_COUNT_PREFIX}${todayKey()}`, String(next));
  return next;
}
