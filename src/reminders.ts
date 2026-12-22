/**
 * 通知の時刻と、予約する通知の一覧を決める。純粋な関数だけ。
 * iPhone の通知は「飲んだか」を見て鳴るかどうかを変えられないので、
 * 先の数日分を日付ごとに予約し、飲んだらその日の残りを予約から外す。
 */
import { addDays } from './game.ts';

export const MAX_TIMES = 3;
/** 何日先まで予約するか。iOS は予約が64件までなので 3回 × 14日 = 42件に収める */
export const PLAN_DAYS = 14;

export type ReminderTime = { hour: number; minute: number; enabled: boolean };
export type Reminders = { times: ReminderTime[] };

export const DEFAULT_REMINDERS: Reminders = { times: [{ hour: 21, minute: 0, enabled: false }] };

export type PlannedNotification = { date: string; hour: number; minute: number; title: string; body: string };

export const BODIES = [
  '今日の分、飲んだ? 髪が待ってるよ',
  'まだみたい… 髪がそわそわしてるよ',
  '今日のうちに飲まないと、明日3本抜けちゃう!',
];

const minutesOf = (t: { hour: number; minute: number }) => t.hour * 60 + t.minute;

/** 有効な時刻だけを早い順に。同じ時刻は1つにまとめる */
export function activeTimes(r: Reminders): ReminderTime[] {
  const seen = new Set<number>();
  return r.times
    .filter((t) => t.enabled)
    .sort((a, b) => minutesOf(a) - minutesOf(b))
    .filter((t) => (seen.has(minutesOf(t)) ? false : (seen.add(minutesOf(t)), true)));
}

/**
 * 予約する通知の一覧。
 * today: 今日 (YYYY-MM-DD)、nowMinutes: 今の時刻(0時からの分)、takenToday: 今日もう飲んだか
 */
export function planNotifications(r: Reminders, today: string, nowMinutes: number, takenToday: boolean): PlannedNotification[] {
  const times = activeTimes(r);
  const out: PlannedNotification[] = [];
  for (let i = 0; i < PLAN_DAYS; i++) {
    const date = addDays(today, i);
    if (i === 0 && takenToday) continue;
    times.forEach((t, n) => {
      if (i === 0 && minutesOf(t) <= nowMinutes) return;
      const body = BODIES[Math.min(n, BODIES.length - 1)];
      out.push({ date, hour: t.hour, minute: t.minute, title: 'ハゲっち', body });
    });
  }
  return out;
}

/** 保存データを読む。古い形 {hour, minute, enabled} も読める。おかしければ既定値 */
export function parseReminders(raw: unknown): Reminders {
  const ok = (v: unknown, max: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
  const isTime = (v: unknown): v is ReminderTime => {
    if (typeof v !== 'object' || v === null) return false;
    const t = v as Record<string, unknown>;
    return ok(t.hour, 23) && ok(t.minute, 59) && typeof t.enabled === 'boolean';
  };
  if (isTime(raw)) return { times: [{ hour: raw.hour, minute: raw.minute, enabled: raw.enabled }] };
  if (typeof raw === 'object' && raw !== null) {
    const times = (raw as Record<string, unknown>).times;
    if (Array.isArray(times) && times.length >= 1 && times.length <= MAX_TIMES && times.every(isTime)) {
      return { times: times.map(({ hour, minute, enabled }) => ({ hour, minute, enabled })) };
    }
  }
  return DEFAULT_REMINDERS;
}
