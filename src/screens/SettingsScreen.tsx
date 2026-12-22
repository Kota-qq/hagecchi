/** 設定タブ。毎日の通知(3回まで)と注意書き */
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { MAX_TIMES, type ReminderTime, type Reminders } from '../reminders';
import { BG, CARD, INK, MINT, MUTED } from '../theme';

type Props = { reminders: Reminders; onChange: (r: Reminders) => void };

const LABELS = ['1回目', '2回目', '3回目'];
const hhmm = (t: { hour: number; minute: number }) => `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`;

export default function SettingsScreen({ reminders, onChange: save }: Props) {
  // 時刻を選んでいる行と、選び途中の時刻。「決定」を押すまで保存しない
  const [editing, setEditing] = useState<{ index: number; date: Date } | null>(null);
  // 「1回目・2回目…」が時刻の順になるよう、いつも早い順に並べて保存する
  // 並びが変わると行の番号がずれるので、変えたら時刻の選択は閉じる
  const onChange = (r: Reminders) => {
    setEditing(null);
    save({ times: [...r.times].sort((x, y) => x.hour * 60 + x.minute - (y.hour * 60 + y.minute)) });
  };
  const times = reminders.times;

  const update = (index: number, t: ReminderTime) => onChange({ times: times.map((x, i) => (i === index ? t : x)) });
  const remove = (index: number) => {
    onChange({ times: times.filter((_, i) => i !== index) });
  };
  const add = () => {
    // 最後の時刻の2時間後から、まだ使っていない時(0〜23)を探す
    const last = times[times.length - 1];
    const used = new Set(times.map((t) => t.hour));
    const hour = Array.from({ length: 24 }, (_, i) => (last.hour + 2 + i) % 24).find((h) => !used.has(h)) ?? 0;
    onChange({ times: [...times, { hour, minute: last.minute, enabled: true }] });
  };
  const open = (index: number) => {
    const t = times[index];
    const d = new Date();
    d.setHours(t.hour, t.minute, 0, 0);
    setEditing(editing?.index === index ? null : { index, date: d });
  };
  const decide = () => {
    if (!editing) return;
    update(editing.index, { hour: editing.date.getHours(), minute: editing.date.getMinutes(), enabled: true });
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>設定</Text>
      <View style={styles.card}>
        <Text style={styles.label}>毎日の通知</Text>
        <Text style={styles.help}>3回まで決められます。飲んだら、その日の残りの通知は出ません。</Text>
        {times.map((t, i) => (
          <View key={i}>
            <View style={styles.row}>
              <Text style={styles.nth}>{LABELS[i]}</Text>
              <Pressable onPress={() => open(i)} style={[styles.timeBox, editing?.index === i && styles.timeBoxOn]}>
                <Text style={[styles.time, !t.enabled && styles.off]}>{hhmm(t)}</Text>
              </Pressable>
              <View style={styles.spacer} />
              {times.length > 1 && (
                <Pressable onPress={() => remove(i)} hitSlop={10} style={styles.remove}>
                  <Text style={styles.removeText}>削除</Text>
                </Pressable>
              )}
              <Switch value={t.enabled} onValueChange={(enabled) => update(i, { ...t, enabled })} />
            </View>
            {editing?.index === i && (
              <View style={styles.picker}>
                <DateTimePicker
                  value={editing.date}
                  mode="time"
                  display="spinner"
                  minuteInterval={5}
                  locale="ja-JP"
                  onChange={(_, date) => date && setEditing({ index: i, date })}
                />
                <Pressable style={styles.decide} onPress={decide}>
                  <Text style={styles.decideText}>決定</Text>
                </Pressable>
              </View>
            )}
          </View>
        ))}
        {times.length < MAX_TIMES && (
          <Pressable style={styles.add} onPress={add}>
            <Text style={styles.addText}>+ 通知を追加</Text>
          </Pressable>
        )}
      </View>
      <Text style={styles.note}>
        髪が増えたり抜けたりするのはゲームの演出です。薬の効果とは関係ありません。{'\n'}
        記録はこの端末の中だけに保存されます。{'\n'}
        通知は2週間先まで予約しています。アプリを開くたびに延びます。
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  content: { paddingTop: 12, paddingBottom: 32, paddingHorizontal: 16, gap: 16 },
  title: { fontSize: 28, fontWeight: '800', color: INK, textAlign: 'center' },
  card: { padding: 16, borderRadius: 18, backgroundColor: CARD, gap: 12 },
  label: { fontSize: 18, fontWeight: '700', color: INK },
  help: { fontSize: 13, color: MUTED, marginTop: -6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nth: { fontSize: 14, color: MUTED, width: 44 },
  timeBox: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 10, backgroundColor: BG },
  timeBoxOn: { backgroundColor: MINT },
  time: { fontSize: 28, fontWeight: '800', color: INK },
  off: { opacity: 0.35 },
  spacer: { flex: 1 },
  remove: { paddingHorizontal: 4 },
  removeText: { fontSize: 13, color: MUTED },
  picker: { backgroundColor: BG, borderRadius: 14, marginTop: 8, paddingBottom: 10, alignItems: 'center' },
  decide: { backgroundColor: MINT, borderColor: INK, borderWidth: 3, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 32 },
  decideText: { fontSize: 16, fontWeight: '800', color: INK },
  add: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: BG },
  addText: { fontSize: 15, fontWeight: '700', color: INK },
  note: { fontSize: 12, color: MUTED, textAlign: 'center', lineHeight: 18 },
});
