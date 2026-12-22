import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, Animated, AppState, Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions,
} from 'react-native';
import Character, { type Mood } from './src/Character';
import DebugMenu from './src/DebugMenu';
import {
  GOAL, addDays, canEvolve, evolve, hasTakenToday, newGame, settle, takePill, toDateKey, type GameState,
} from './src/game';
import { applyReminder } from './src/notify';
import { DEFAULT_REMINDER, loadReminder, loadState, saveReminder, saveState, type Reminder } from './src/storage';

const INK = '#2b2622';

export default function App() {
  const { width } = useWindowDimensions();
  const [state, setState] = useState<GameState | null>(null);
  const [reminder, setReminder] = useState<Reminder>(DEFAULT_REMINDER);
  const [lost, setLost] = useState(0);
  const [debugOpen, setDebugOpen] = useState(false);
  // 隠しメニューで日付をずらして試すためのずれ(保存しない)
  const [dayOffset, setDayOffset] = useState(0);
  const bounce = useRef(new Animated.Value(1)).current;
  const plus = useRef(new Animated.Value(0)).current;

  const today = useCallback(() => addDays(toDateKey(new Date()), dayOffset), [dayOffset]);

  const commit = useCallback((next: GameState) => {
    setState(next);
    saveState(next).catch(() => Alert.alert('保存できませんでした'));
  }, []);

  /** 飲み忘れた日の分を抜く。起動したときとアプリに戻ったときに呼ぶ */
  const runSettle = useCallback(
    (base: GameState) => {
      const r = settle(base, today());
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
      const saved = (await loadState()) ?? newGame(toDateKey(new Date()));
      const r = settle(saved, toDateKey(new Date()));
      if (r.lost > 0) setLost(r.lost);
      commit(r.state);
      setReminder(await loadReminder());
    })();
  }, [commit]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && stateRef.current) runSettle(stateRef.current);
    });
    return () => sub.remove();
  }, [runSettle]);

  if (!state) return <View style={styles.root} />;

  const day = today();
  const taken = hasTakenToday(state, day);
  const king = state.round >= 2;
  const mood: Mood = taken ? 'happy' : lost > 0 ? 'sad' : 'normal';

  const onTake = () => {
    const settled = runSettle(state);
    const next = takePill(settled, day);
    if (next === settled) return;
    setLost(0);
    commit(next);
    bounce.setValue(0.9);
    plus.setValue(0);
    Animated.parallel([
      Animated.spring(bounce, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }),
      Animated.timing(plus, { toValue: 1, duration: 900, useNativeDriver: true }),
    ]).start();
  };

  const onEvolve = () => {
    commit(evolve(state));
    setLost(0);
  };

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

  const shiftTime = (minutes: number) => {
    const t = (reminder.hour * 60 + reminder.minute + minutes + 24 * 60) % (24 * 60);
    changeReminder({ ...reminder, hour: Math.floor(t / 60), minute: t % 60 });
  };

  const message = canEvolve(state)
    ? '365本! 進化できるよ'
    : taken
      ? 'ごくっ! 1本生えた'
      : lost > 0
        ? `飲み忘れて ${lost} 本抜けちゃった…`
        : state.hairs === 0
          ? '飲んだら1本生えるよ'
          : '今日の分、飲んだ?';

  const hh = String(reminder.hour).padStart(2, '0');
  const mm = String(reminder.minute).padStart(2, '0');

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <StatusBar style="dark" />
      <Pressable onLongPress={() => setDebugOpen((v) => !v)} delayLongPress={1200}>
        <Text style={styles.title}>ハゲっち</Text>
      </Pressable>

      <View style={styles.stage}>
        <Animated.View style={{ transform: [{ scale: bounce }] }}>
          <Character hairs={state.hairs} round={state.round} mood={mood} size={Math.min(width - 32, 420)} />
        </Animated.View>
        <Animated.Text
          style={[
            styles.plus,
            {
              opacity: plus.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
              transform: [{ translateY: plus.interpolate({ inputRange: [0, 1], outputRange: [0, -40] }) }],
            },
          ]}
        >
          +1本
        </Animated.Text>
      </View>

      <Text style={styles.count}>
        {king ? `${state.round}周目 ` : ''}
        {state.hairs}
        <Text style={styles.unit}> / {GOAL}本</Text>
      </Text>
      <Text style={styles.message}>{message}</Text>

      {canEvolve(state) ? (
        <Pressable style={[styles.button, styles.evolve]} onPress={onEvolve}>
          <Text style={styles.buttonText}>進化する!</Text>
        </Pressable>
      ) : (
        <Pressable style={[styles.button, taken && styles.done]} onPress={onTake} disabled={taken}>
          <Text style={styles.buttonText}>{taken ? '今日は飲んだ ✓' : '飲んだ!'}</Text>
        </Pressable>
      )}

      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>毎日の通知</Text>
          <Switch value={reminder.enabled} onValueChange={(enabled) => changeReminder({ ...reminder, enabled })} />
        </View>
        <View style={[styles.row, !reminder.enabled && { opacity: 0.4 }]}>
          <Pressable style={styles.small} onPress={() => shiftTime(-60)} disabled={!reminder.enabled}><Text style={styles.smallText}>−1時間</Text></Pressable>
          <Pressable style={styles.small} onPress={() => shiftTime(-15)} disabled={!reminder.enabled}><Text style={styles.smallText}>−15分</Text></Pressable>
          <Text style={styles.time}>{hh}:{mm}</Text>
          <Pressable style={styles.small} onPress={() => shiftTime(15)} disabled={!reminder.enabled}><Text style={styles.smallText}>+15分</Text></Pressable>
          <Pressable style={styles.small} onPress={() => shiftTime(60)} disabled={!reminder.enabled}><Text style={styles.smallText}>+1時間</Text></Pressable>
        </View>
      </View>

      {debugOpen && (
        <DebugMenu
          state={state}
          day={day}
          dayOffset={dayOffset}
          onChange={(next) => { setLost(0); commit(next); }}
          onShiftDay={(n) => {
            setDayOffset((o) => o + n);
            const r = settle(state, addDays(day, n));
            setLost(r.lost);
            commit(r.state);
          }}
          onReset={() => { setDayOffset(0); setLost(0); commit(newGame(toDateKey(new Date()))); }}
        />
      )}

      <Text style={styles.note}>
        髪が増えたり抜けたりするのはゲームの演出です。薬の効果とは関係ありません。{'\n'}
        記録はこの端末の中だけに保存されます。
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fffdf8' },
  content: { alignItems: 'center', paddingTop: 64, paddingBottom: 48, paddingHorizontal: 16 },
  title: { fontSize: 28, fontWeight: '800', color: INK },
  stage: { alignItems: 'center', marginTop: 8 },
  plus: { position: 'absolute', top: 24, fontSize: 28, fontWeight: '800', color: '#e4675f' },
  count: { fontSize: 44, fontWeight: '800', color: INK, marginTop: 4 },
  unit: { fontSize: 20, fontWeight: '600' },
  message: { fontSize: 18, color: INK, marginTop: 4, marginBottom: 16 },
  button: {
    backgroundColor: '#6fc3b2', borderColor: INK, borderWidth: 4, borderRadius: 40,
    paddingVertical: 18, paddingHorizontal: 56,
  },
  evolve: { backgroundColor: '#ffc53d' },
  done: { backgroundColor: '#d9d3c4' },
  buttonText: { fontSize: 26, fontWeight: '800', color: INK },
  card: {
    alignSelf: 'stretch', marginTop: 28, padding: 16, borderRadius: 18, backgroundColor: '#f3efe4', gap: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 18, fontWeight: '700', color: INK },
  time: { fontSize: 24, fontWeight: '800', color: INK },
  small: { paddingVertical: 8, paddingHorizontal: 6, borderRadius: 10, backgroundColor: '#fffdf8' },
  smallText: { fontSize: 13, color: INK },
  note: { marginTop: 24, fontSize: 12, color: '#7a726a', textAlign: 'center', lineHeight: 18 },
});
