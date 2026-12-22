/** 設定タブ。毎日の通知と注意書き */
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { Reminder } from '../storage';
import { BG, CARD, INK, MUTED } from '../theme';

type Props = { reminder: Reminder; onChange: (r: Reminder) => void };

export default function SettingsScreen({ reminder, onChange }: Props) {
  const shift = (minutes: number) => {
    const t = (reminder.hour * 60 + reminder.minute + minutes + 24 * 60) % (24 * 60);
    onChange({ ...reminder, hour: Math.floor(t / 60), minute: t % 60 });
  };
  const hh = String(reminder.hour).padStart(2, '0');
  const mm = String(reminder.minute).padStart(2, '0');
  const off = !reminder.enabled;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>設定</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>毎日の通知</Text>
          <Switch value={reminder.enabled} onValueChange={(enabled) => onChange({ ...reminder, enabled })} />
        </View>
        <View style={[styles.row, off && { opacity: 0.4 }]}>
          {([[-60, '−1時間'], [-15, '−15分']] as const).map(([n, l]) => (
            <Pressable key={l} style={styles.small} onPress={() => shift(n)} disabled={off}><Text style={styles.smallText}>{l}</Text></Pressable>
          ))}
          <Text style={styles.time}>{hh}:{mm}</Text>
          {([[15, '+15分'], [60, '+1時間']] as const).map(([n, l]) => (
            <Pressable key={l} style={styles.small} onPress={() => shift(n)} disabled={off}><Text style={styles.smallText}>{l}</Text></Pressable>
          ))}
        </View>
      </View>
      <Text style={styles.note}>
        髪が増えたり抜けたりするのはゲームの演出です。薬の効果とは関係ありません。{'\n'}
        記録はこの端末の中だけに保存されます。
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  content: { paddingTop: 12, paddingBottom: 32, paddingHorizontal: 16, gap: 16 },
  title: { fontSize: 28, fontWeight: '800', color: INK, textAlign: 'center' },
  card: { padding: 16, borderRadius: 18, backgroundColor: CARD, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 18, fontWeight: '700', color: INK },
  time: { fontSize: 24, fontWeight: '800', color: INK },
  small: { paddingVertical: 8, paddingHorizontal: 6, borderRadius: 10, backgroundColor: BG },
  smallText: { fontSize: 13, color: INK },
  note: { fontSize: 12, color: MUTED, textAlign: 'center', lineHeight: 18 },
});
