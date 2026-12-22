/** 記録は端末の中だけに保存する */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseState, type GameState } from './game';
import { parseReminders, type Reminders } from './reminders';

const STATE_KEY = 'hagecchi/state/v1';
const REMINDER_KEY = 'hagecchi/reminder/v1';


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

export async function loadReminders(): Promise<Reminders> {
  return parseReminders(await readJson(REMINDER_KEY));
}

export async function saveReminders(r: Reminders): Promise<void> {
  await AsyncStorage.setItem(REMINDER_KEY, JSON.stringify(r));
}
