/** 記録は端末の中だけに保存する */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseState, type GameState } from './game';

const STATE_KEY = 'hagecchi/state/v1';
const REMINDER_KEY = 'hagecchi/reminder/v1';

export type Reminder = { hour: number; minute: number; enabled: boolean };
export const DEFAULT_REMINDER: Reminder = { hour: 21, minute: 0, enabled: false };

async function readJson(key: string): Promise<unknown> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function loadState(): Promise<GameState | null> {
  return parseState(await readJson(STATE_KEY));
}

export async function saveState(state: GameState): Promise<void> {
  await AsyncStorage.setItem(STATE_KEY, JSON.stringify(state));
}

export async function loadReminder(): Promise<Reminder> {
  const r = (await readJson(REMINDER_KEY)) as Partial<Reminder> | null;
  const ok = (v: unknown, max: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
  if (r && ok(r.hour, 23) && ok(r.minute, 59) && typeof r.enabled === 'boolean') {
    return { hour: r.hour as number, minute: r.minute as number, enabled: r.enabled };
  }
  return DEFAULT_REMINDER;
}

export async function saveReminder(r: Reminder): Promise<void> {
  await AsyncStorage.setItem(REMINDER_KEY, JSON.stringify(r));
}
