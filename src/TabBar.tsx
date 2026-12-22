/** 画面下のタブ。太い線のアイコンで、キャラの絵とそろえる */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { CARD, INK, MINT, MUTED } from './theme';

export type Tab = 'home' | 'calendar' | 'settings';

const TABS: { key: Tab; label: string }[] = [
  { key: 'home', label: 'そだてる' },
  { key: 'calendar', label: 'カレンダー' },
  { key: 'settings', label: '設定' },
];

function Icon({ tab, active }: { tab: Tab; active: boolean }) {
  const stroke = active ? INK : MUTED;
  const fill = active ? MINT : 'none';
  const s = { stroke, strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28">
      {tab === 'home' && (
        <>
          <Rect x={8} y={4} width={12} height={21} rx={6} fill="none" {...s} />
          <Path d="M8 15 H20 V19 A6 6 0 0 1 8 19Z" fill={fill} {...s} />
          <Path d="M14 4 Q13 1 16 0.5" fill="none" {...s} />
        </>
      )}
      {tab === 'calendar' && (
        <>
          <Rect x={3} y={5} width={22} height={20} rx={4} fill="none" {...s} />
          <Path d="M3 11 H25 M9 3 V7 M19 3 V7" {...s} />
          <Circle cx={10} cy={17} r={2.5} fill={fill} {...s} />
        </>
      )}
      {tab === 'settings' && (
        <>
          <Path d="M5 8 H23 M5 14 H23 M5 20 H23" {...s} />
          <Circle cx={10} cy={8} r={2.6} fill={active ? MINT : '#fff'} {...s} />
          <Circle cx={18} cy={14} r={2.6} fill={active ? MINT : '#fff'} {...s} />
          <Circle cx={12} cy={20} r={2.6} fill={active ? MINT : '#fff'} {...s} />
        </>
      )}
    </Svg>
  );
}

export default function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map(({ key, label }) => {
        const active = key === tab;
        return (
          <Pressable key={key} style={styles.item} onPress={() => onChange(key)} accessibilityRole="tab" accessibilityState={{ selected: active }}>
            <Icon tab={key} active={active} />
            <Text style={[styles.label, { color: active ? INK : MUTED }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: CARD, borderTopWidth: 2, borderTopColor: '#e3dccb', paddingTop: 8 },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  label: { fontSize: 11, fontWeight: '700' },
});
