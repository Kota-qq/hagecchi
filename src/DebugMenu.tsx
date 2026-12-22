/** 動作確認用の隠しメニュー。タイトルを長押しすると出る */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { GameState } from './game';

type Props = {
  state: GameState;
  day: string;
  dayOffset: number;
  onChange: (next: GameState) => void;
  onShiftDay: (n: number) => void;
  onReset: () => void;
};

const PRESETS: [string, number, number][] = [
  ['0本', 1, 0], ['1本', 1, 1], ['7本', 1, 7], ['20本', 1, 20], ['30本', 1, 30], ['100本', 1, 100],
  ['200本', 1, 200], ['364本', 1, 364], ['365本', 1, 365], ['進化後 1本', 2, 1], ['進化後 100本', 2, 100], ['進化後 365本', 2, 365],
];

export default function DebugMenu({ state, day, dayOffset, onChange, onShiftDay, onReset }: Props) {
  return (
    <View style={styles.box}>
      <Text style={styles.head}>隠しメニュー</Text>
      <Text style={styles.info}>
        今日 {day}{dayOffset ? `(${dayOffset > 0 ? '+' : ''}${dayOffset}日)` : ''} / 最後に飲んだ日 {state.lastTakenDate ?? 'なし'}
      </Text>
      <View style={styles.wrap}>
        {PRESETS.map(([label, round, hairs]) => (
          <Btn key={label} label={label} onPress={() => onChange({ ...state, round, hairs })} />
        ))}
      </View>
      <View style={styles.wrap}>
        <Btn label="1日進める" onPress={() => onShiftDay(1)} />
        <Btn label="今日の「飲んだ」を取り消す" onPress={() => onChange({ ...state, lastTakenDate: null, takenDates: state.takenDates.filter((d) => d !== day) })} />
        <Btn label="はじめから" onPress={onReset} />
      </View>
    </View>
  );
}

function Btn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.btn} onPress={onPress}>
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch', marginTop: 20, padding: 12, borderRadius: 14, borderWidth: 2, borderColor: '#c9a', borderStyle: 'dashed', gap: 8 },
  head: { fontWeight: '800', fontSize: 16 },
  info: { fontSize: 12, color: '#555' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  btn: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: '#efe7f5' },
  btnText: { fontSize: 13 },
});
