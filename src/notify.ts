/** 毎日決めた時刻の通知。端末の中だけで予約する(サーバーは使わない) */
import * as Notifications from 'expo-notifications';
import type { Reminder } from './storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// 時刻ボタンを連打しても予約が入れ違わないよう、1件ずつ順に処理する
let queue: Promise<unknown> = Promise.resolve();

/** 予約し直す。許可がもらえなければ false */
export function applyReminder(r: Reminder): Promise<boolean> {
  const run = queue.then(() => schedule(r));
  queue = run.catch(() => undefined);
  return run;
}

async function schedule(r: Reminder): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!r.enabled) return true;
  let { granted } = await Notifications.getPermissionsAsync();
  if (!granted) ({ granted } = await Notifications.requestPermissionsAsync());
  if (!granted) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'ハゲっち', body: '今日の分、飲んだ? 髪が待ってるよ' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute },
  });
  return true;
}
