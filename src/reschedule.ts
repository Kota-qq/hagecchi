/**
 * 通知を予約し直す手順。expo-notifications に直接さわらず、渡された api を使う(テストで偽物を渡すため)。
 */
import { toDateKey } from './game.ts';
import { activeTimes, planNotifications, type Reminders } from './reminders.ts';

export type NotificationApi = {
  cancelAll: () => Promise<void>;
  isGranted: () => Promise<boolean>;
  requestPermission: () => Promise<boolean>;
  scheduleAt: (date: Date, title: string, body: string) => Promise<void>;
};

/** 全部取り消してから、計画どおりに予約する。許可がなければ false */
export async function reschedule(
  api: NotificationApi,
  r: Reminders,
  takenToday: boolean,
  askPermission: boolean,
  now: Date,
): Promise<boolean> {
  await api.cancelAll();
  if (activeTimes(r).length === 0) return true;
  let granted = await api.isGranted();
  if (!granted && askPermission) granted = await api.requestPermission();
  if (!granted) return false;
  const plan = planNotifications(r, toDateKey(now), now.getHours() * 60 + now.getMinutes(), takenToday);
  for (const p of plan) {
    const [y, m, d] = p.date.split('-').map(Number);
    await api.scheduleAt(new Date(y, m - 1, d, p.hour, p.minute), p.title, p.body);
  }
  return true;
}
