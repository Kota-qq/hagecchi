/** そだてるタブ。キャラと「飲んだ!」ボタン */
import { useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Character, { type Mood } from '../Character';
import DebugMenu from '../DebugMenu';
import { GOAL, canEvolve, evolve, hasTakenToday, takePill, type GameState } from '../game';
import { BG, GOLD, INK, MINT, RED } from '../theme';

type Props = {
  state: GameState;
  day: string;
  dayOffset: number;
  lost: number;
  /** 飲み忘れの判定を済ませた state を返す */
  settleNow: () => GameState;
  commit: (next: GameState) => void;
  clearLost: () => void;
  onShiftDay: (n: number) => void;
  onReset: () => void;
};

export default function HomeScreen({ state, day, dayOffset, lost, settleNow, commit, clearLost, onShiftDay, onReset }: Props) {
  const { width } = useWindowDimensions();
  const [debugOpen, setDebugOpen] = useState(false);
  const bounce = useRef(new Animated.Value(1)).current;
  const plus = useRef(new Animated.Value(0)).current;

  const taken = hasTakenToday(state, day);
  const evolved = state.round >= 2;
  const mood: Mood = taken ? 'happy' : lost > 0 ? 'sad' : 'normal';

  const onTake = () => {
    const settled = settleNow();
    const next = takePill(settled, day);
    if (next === settled) return;
    clearLost();
    commit(next);
    bounce.setValue(0.9);
    plus.setValue(0);
    Animated.parallel([
      Animated.spring(bounce, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true }),
      Animated.timing(plus, { toValue: 1, duration: 900, useNativeDriver: true }),
    ]).start();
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

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Pressable onLongPress={() => setDebugOpen((v) => !v)} delayLongPress={1200}>
        <Text style={styles.title}>ハゲっち</Text>
      </Pressable>

      <View style={styles.stage}>
        <Animated.View style={{ transform: [{ scale: bounce }] }}>
          <Character hairs={state.hairs} round={state.round} mood={mood} size={Math.min(width - 32, 400)} />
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
        {evolved ? `${state.round}周目 ` : ''}
        {state.hairs}
        <Text style={styles.unit}> / {GOAL}本</Text>
      </Text>
      <Text style={styles.message}>{message}</Text>

      {canEvolve(state) ? (
        <Pressable style={[styles.button, styles.evolve]} onPress={() => { clearLost(); commit(evolve(state)); }}>
          <Text style={styles.buttonText}>進化する!</Text>
        </Pressable>
      ) : (
        <Pressable style={[styles.button, taken && styles.done]} onPress={onTake} disabled={taken}>
          <Text style={styles.buttonText}>{taken ? '今日は飲んだ ✓' : '飲んだ!'}</Text>
        </Pressable>
      )}

      {debugOpen && (
        <DebugMenu
          state={state}
          day={day}
          dayOffset={dayOffset}
          onChange={(next) => { clearLost(); commit(next); }}
          onShiftDay={onShiftDay}
          onReset={onReset}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  content: { alignItems: 'center', paddingTop: 12, paddingBottom: 32, paddingHorizontal: 16 },
  title: { fontSize: 28, fontWeight: '800', color: INK },
  stage: { alignItems: 'center', marginTop: 4 },
  plus: { position: 'absolute', top: 24, fontSize: 28, fontWeight: '800', color: RED },
  count: { fontSize: 44, fontWeight: '800', color: INK, marginTop: 4 },
  unit: { fontSize: 20, fontWeight: '600' },
  message: { fontSize: 18, color: INK, marginTop: 4, marginBottom: 16 },
  button: { backgroundColor: MINT, borderColor: INK, borderWidth: 4, borderRadius: 40, paddingVertical: 18, paddingHorizontal: 56 },
  evolve: { backgroundColor: GOLD },
  done: { backgroundColor: '#d9d3c4' },
  buttonText: { fontSize: 26, fontWeight: '800', color: INK },
});
