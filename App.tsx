import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { addDays, hasTakenToday, newGame, settle, toDateKey, type GameState } from './src/game';
import { applyReminders } from './src/notify';
import { DEFAULT_REMINDERS, type Reminders } from './src/reminders';
import CalendarScreen from './src/screens/CalendarScreen';
import HomeScreen from './src/screens/HomeScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { loadReminders, loadState, saveReminders, saveState } from './src/storage';
import TabBar, { type Tab } from './src/TabBar';
import { BG } from './src/theme';

export default function App() {
  const [state, setState] = useState<GameState | null>(null);
  const [reminders, setReminders] = useState<Reminders>(DEFAULT_REMINDERS);
  const [lost, setLost] = useState(0);
  const [tab, setTab] = useState<Tab>('home');
  // 隠しメニューで日付をずらして試すためのずれ(保存しない)
  const [dayOffset, setDayOffset] = useState(0);

  const today = useCallback(() => addDays(toDateKey(new Date()), dayOffset), [dayOffset]);

  const commit = useCallback((next: GameState) => {
    setState(next);
    saveState(next).catch(() => Alert.alert('保存できませんでした'));
  }, []);

  /** 飲み忘れた日の分を抜く。起動したとき・アプリに戻ったとき・飲む前に呼ぶ */
  const runSettle = useCallback(
    (base: GameState, day = today()) => {
      const r = settle(base, day);
      if (r.lost > 0) setLost(r.lost);
      if (r.state !== base) commit(r.state);
      return r.state;
    },
    [commit, today],
  );

  // AppState の通知から最新の state を読むため
  const stateRef = useRef<GameState | null>(null);
  stateRef.current = state;

  useEffect(() => {
    (async () => {
      // 通知の設定を先に読む。state が入った時点で、正しい設定で予約し直すため
      setReminders(await loadReminders());
      const day = toDateKey(new Date());
      const saved = await loadState();
      if (saved) runSettle(saved, day);
      else commit(newGame(day));
    })();
    // 起動時に1回だけ読む
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 通知の予約を作り直す。今日飲んだかは、隠しメニューのずれを入れない本当の今日で見る
  const remindersRef = useRef(reminders);
  remindersRef.current = reminders;
  const refreshNotifications = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    applyReminders(remindersRef.current, hasTakenToday(s, toDateKey(new Date())), false).catch(() => undefined);
  }, []);

  // 起動したとき・飲んだときに予約し直す(設定を変えたときは changeReminders が予約する)
  useEffect(refreshNotifications, [state?.takenDates, refreshNotifications]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active' || !stateRef.current) return;
      runSettle(stateRef.current);
      refreshNotifications(); // 2週間先まで予約を延ばす
    });
    return () => sub.remove();
  }, [runSettle, refreshNotifications]);

  const changeReminders = async (r: Reminders) => {
    setReminders(r);
    await saveReminders(r);
    const taken = state ? hasTakenToday(state, toDateKey(new Date())) : false;
    const ok = await applyReminders(r, taken, true).catch(() => false);
    if (!ok) {
      const off = { times: r.times.map((t) => ({ ...t, enabled: false })) };
      setReminders(off);
      await saveReminders(off);
      Alert.alert('通知を送れません', '設定アプリで「ハゲっち」の通知を許可してください。');
    }
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.body}>
          {state && tab === 'home' && (
            <HomeScreen
              state={state}
              day={today()}
              dayOffset={dayOffset}
              lost={lost}
              settleNow={() => runSettle(state)}
              commit={commit}
              clearLost={() => setLost(0)}
              onShiftDay={(n) => {
                setDayOffset((o) => o + n);
                setLost(0);
                runSettle(state, addDays(today(), n));
              }}
              onReset={() => { setDayOffset(0); setLost(0); commit(newGame(toDateKey(new Date()))); }}
            />
          )}
          {state && tab === 'calendar' && <CalendarScreen state={state} day={today()} />}
          {tab === 'settings' && <SettingsScreen reminders={reminders} onChange={changeReminders} />}
        </View>
        <TabBar tab={tab} onChange={setTab} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  body: { flex: 1 },
});
