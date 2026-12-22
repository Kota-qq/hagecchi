/** 通知の予約。端末の中だけで予約する(サーバーは使わない) */
import * as Notifications from 'expo-notifications';
import { toDateKey } from './game';
import { activeTimes, planNotifications, type Reminders } from './reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// 時刻を続けて変えても予約が入れ違わないよう、1件ずつ順に処理する
let queue: Promise<unknown> = Promise.resolve();

/**
 * 予約を作り直す。askPermission が true なら許可を求める(設定を変えたとき)。
 * 許可がなければ false。
 */
export function applyReminders(r: Reminders, takenToday: boolean, askPermission: boolean): Promise<boolean> {
  const run = queue.then(() => schedule(r, takenToday, askPermission));
  queue = run.catch(() => undefined);
  return run;
}

async function schedule(r: Reminders, takenToday: boolean, askPermission: boolean): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (activeTimes(r).length === 0) return true;
  let { granted } = await Notifications.getPermissionsAsync();
  if (!granted && askPermission) ({ granted } = await Notifications.requestPermissionsAsync());
  if (!granted) return false;
  const now = new Date();
  const plan = planNotifications(r, toDateKey(now), now.getHours() * 60 + now.getMinutes(), takenToday);
  for (const p of plan) {
    const [y, m, d] = p.date.split('-').map(Number);
    await Notifications.scheduleNotificationAsync({
      content: { title: p.title, body: p.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(y, m - 1, d, p.hour, p.minute) },
    });
  }
  return true;
}
