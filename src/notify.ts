/** 通知の予約。端末の中だけで予約する(サーバーは使わない) */
import * as Notifications from 'expo-notifications';
import type { Reminders } from './reminders';
import { reschedule, type NotificationApi } from './reschedule';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const api: NotificationApi = {
  cancelAll: () => Notifications.cancelAllScheduledNotificationsAsync(),
  isGranted: async () => (await Notifications.getPermissionsAsync()).granted,
  requestPermission: async () => (await Notifications.requestPermissionsAsync()).granted,
  scheduleAt: async (date, title, body) => {
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
    });
  },
};

// 続けて呼ばれても予約が入れ違わないよう、1件ずつ順に処理する
let queue: Promise<unknown> = Promise.resolve();

/** 予約を作り直す。askPermission が true なら許可を求める(設定を変えたとき)。許可がなければ false */
export function applyReminders(r: Reminders, takenToday: boolean, askPermission: boolean): Promise<boolean> {
  const run = queue.then(() => reschedule(api, r, takenToday, askPermission, new Date()));
  queue = run.catch(() => undefined);
  return run;
}
