/** カレンダータブ。飲んだ日・飲み忘れた日を月ごとに見る */
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { addDays, dayStatus, streak, type DayStatus, type GameState } from '../game';
import { BG, CARD, INK, MINT, MUTED, RED } from '../theme';

const WEEK = ['日', '月', '火', '水', '木', '金', '土'];

type Props = { state: GameState; day: string };

/** その月の1日を YYYY-MM-01 で */
const monthStart = (key: string) => `${key.slice(0, 7)}-01`;

function shiftMonth(start: string, n: number): string {
  const [y, m] = start.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 10);
}

export default function CalendarScreen({ state, day }: Props) {
  const [month, setMonth] = useState(() => monthStart(day));
  const taken = useMemo(() => new Set(state.takenDates), [state.takenDates]);

  const [y, m] = month.split('-').map(Number);
  const firstWeekday = new Date(y, m - 1, 1).getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => addDays(month, i)),
  ];
  while (cells.length % 7) cells.push(null);

  const inMonth = state.takenDates.filter((d) => d.startsWith(month.slice(0, 7))).length;
  const canNext = month < monthStart(day);
  const canPrev = month > monthStart(state.startDate);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>カレンダー</Text>

      <View style={styles.stats}>
        <Stat label="連続" value={streak(taken, day)} unit="日" />
        <Stat label="この月" value={inMonth} unit="日" />
        <Stat label="合計" value={state.takenDates.length} unit="日" />
      </View>

      <View style={styles.card}>
        <View style={styles.header}>
          <Pressable onPress={() => setMonth(shiftMonth(month, -1))} disabled={!canPrev} hitSlop={12}>
            <Text style={[styles.arrow, !canPrev && styles.off]}>‹</Text>
          </Pressable>
          <Text style={styles.month}>{y}年{m}月</Text>
          <Pressable onPress={() => setMonth(shiftMonth(month, 1))} disabled={!canNext} hitSlop={12}>
            <Text style={[styles.arrow, !canNext && styles.off]}>›</Text>
          </Pressable>
        </View>

        <View style={styles.grid}>
          {WEEK.map((w, i) => (
            <Text key={w} style={[styles.week, i === 0 && { color: RED }]}>{w}</Text>
          ))}
          {cells.map((d, i) => (
            <View key={d ?? `e${i}`} style={styles.cell}>
              {d && <DayCell date={d} status={dayStatus(state, taken, d, day)} />}
            </View>
          ))}
        </View>

        <View style={styles.legend}>
          <Legend status="taken" label="飲んだ" />
          <Legend status="missed" label="忘れた" />
          <Legend status="today" label="今日" />
        </View>
      </View>
    </ScrollView>
  );
}

function Stat({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}<Text style={styles.statUnit}>{unit}</Text></Text>
    </View>
  );
}

function DayCell({ date, status }: { date: string; status: DayStatus }) {
  const n = Number(date.slice(8));
  return (
    <View style={[styles.day, dayStyles[status]]}>
      <Text style={[styles.dayText, status === 'future' || status === 'before' ? styles.faint : null]}>{n}</Text>
      {status === 'missed' && <View style={styles.missDot} />}
    </View>
  );
}

function Legend({ status, label }: { status: DayStatus; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendMark, dayStyles[status]]}>
        {status === 'missed' && <View style={styles.missDot} />}
      </View>
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const dayStyles: Partial<Record<DayStatus, object>> = StyleSheet.create({
  taken: { backgroundColor: MINT, borderColor: INK, borderWidth: 2.5 },
  today: { borderColor: INK, borderWidth: 2.5, borderStyle: 'dashed' },
  // missed は下の赤い点だけ、future と before は飾りなし
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  content: { paddingTop: 12, paddingBottom: 32, paddingHorizontal: 16, gap: 16 },
  title: { fontSize: 28, fontWeight: '800', color: INK, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: CARD, borderRadius: 16, paddingVertical: 10, alignItems: 'center' },
  statLabel: { fontSize: 13, color: MUTED },
  statValue: { fontSize: 28, fontWeight: '800', color: INK },
  statUnit: { fontSize: 14, fontWeight: '600' },
  card: { backgroundColor: CARD, borderRadius: 18, padding: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, marginBottom: 8 },
  arrow: { fontSize: 32, fontWeight: '800', color: INK, paddingHorizontal: 8 },
  off: { opacity: 0.2 },
  month: { fontSize: 20, fontWeight: '800', color: INK },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  week: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 13, color: MUTED, marginBottom: 4 },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  day: { width: '82%', aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: 15, fontWeight: '700', color: INK },
  faint: { color: '#c4bcb0', fontWeight: '400' },
  missDot: { position: 'absolute', bottom: 3, width: 6, height: 6, borderRadius: 3, backgroundColor: RED },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendMark: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  legendText: { fontSize: 12, color: INK },
});
