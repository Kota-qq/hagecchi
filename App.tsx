import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { addDays, newGame, settle, toDateKey, type GameState } from './src/game';
import { applyReminder } from './src/notify';
import CalendarScreen from './src/screens/CalendarScreen';
import HomeScreen from './src/screens/HomeScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { DEFAULT_REMINDER, loadReminder, loadState, saveReminder, saveState, type Reminder } from './src/storage';
import TabBar, { type Tab } from './src/TabBar';
import { BG } from './src/theme';

export default function App() {
  const [state, setState] = useState<GameState | null>(null);
  const [reminder, setReminder] = useState<Reminder>(DEFAULT_REMINDER);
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
      const day = toDateKey(new Date());
      const saved = await loadState();
      if (saved) runSettle(saved, day);
      else commit(newGame(day));
      setReminder(await loadReminder());
    })();
    // 起動時に1回だけ読む
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && stateRef.current) runSettle(stateRef.current);
    });
    return () => sub.remove();
  }, [runSettle]);

  const changeReminder = async (r: Reminder) => {
    setReminder(r);
    await saveReminder(r);
    const ok = await applyReminder(r).catch(() => false);
    if (!ok) {
      const off = { ...r, enabled: false };
      setReminder(off);
      await saveReminder(off);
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
          {tab === 'settings' && <SettingsScreen reminder={reminder} onChange={changeReminder} />}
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
