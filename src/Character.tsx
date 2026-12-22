/**
 * B カプセルの絵。design/characters.py と design/growth.py を移したもの。
 * 20本までは1本ずつ、それより多いと毛束のかたまりで描く。
 */
import { memo, type ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { GOAL, milestoneOf } from './game';

export type Mood = 'normal' | 'happy' | 'sad';

const INK = '#2b2622';
const BROWN = '#5b4438';
const BLOND = '#ffd95e';
const BODY = '#6fc3b2';
const KING_BODY = '#9a7fd8';
const CX = 100;
const CY = 120;
const R = 41;

const S = { stroke: INK, strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** 毎回同じ形になるよう、種つきの乱数を使う */
function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { uniform: (lo: number, hi: number) => lo + (hi - lo) * next() };
}

const at = (t: number, r: number): [number, number] => [CX + r * Math.sin(t), CY - r * Math.cos(t)];
const p = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

function strand(key: string, t: number, l: number, lean: number, color: string, w = 5) {
  const d = `M${p(at(t, R - 1))} Q${p(at(t, R + l * 0.6))} ${p(at(t + lean, R + l))}`;
  if (color === BROWN) {
    return <Path key={key} d={d} fill="none" stroke={INK} strokeWidth={w} strokeLinecap="round" />;
  }
  return (
    <G key={key}>
      <Path d={d} fill="none" stroke={INK} strokeWidth={w + 5} strokeLinecap="round" />
      <Path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" />
    </G>
  );
}

/** [体の後ろの髪, 前髪] */
function hair(n: number, color: string): [ReactNode, ReactNode] {
  const rnd = rng(11);
  if (n <= 0) return [null, null];
  if (n <= 20) {
    const sp = n === 1 ? 0 : 0.2 + n * 0.06;
    const lines = Array.from({ length: n }, (_, i) => {
      const t = n === 1 ? 0 : -sp + (2 * sp * i) / (n - 1);
      return strand(`s${i}`, t, 26 * rnd.uniform(0.85, 1.15), i * 2 >= n - 1 ? 0.28 : -0.28, color);
    });
    return [<G key="back">{lines}</G>, null];
  }
  const g = Math.min(1, n / GOAL);
  const L = 17 + 53 * g ** 0.8;
  const sp = 1.05 + 1.2 * g ** 0.7;
  const k = Math.round(7 + 12 * g);
  const step = (2 * sp) / k;
  let d = `M${p(at(-sp, R - 12))} L${p(at(-sp, R + L * 0.35))}`;
  const inner: ReactNode[] = [];
  for (let i = 0; i < k; i++) {
    const t0 = -sp + step * i;
    const mid = t0 + step / 2;
    const side = mid >= 0 ? 1 : -1;
    const tipT = mid + side * step * rnd.uniform(0.3, 0.95) + rnd.uniform(-0.5, 0.5) * step * g;
    const tipR = R + L * rnd.uniform(1 - 0.22 * g, 1.08 + 0.24 * g);
    d += ` Q${p(at(t0 + step * 0.15, R + L * 0.95))} ${p(at(tipT, tipR))} Q${p(at(t0 + step * 0.9, R + L * 0.8))} ${p(at(t0 + step, R + L * rnd.uniform(0.5, 0.66)))}`;
    inner.push(
      <Path
        key={`i${i}`}
        d={`M${p(at(mid, R + L * 0.12))} Q${p(at(mid, R + L * 0.4))} ${p(at(mid + side * step * 0.3, R + L * 0.58))}`}
        fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.55}
      />,
    );
  }
  d += ` L${p(at(sp, R - 12))}Z`;
  const stray = Array.from({ length: Math.round(2 + 12 * g) }, (_, i) =>
    strand(`x${i}`, rnd.uniform(-sp * 0.9, sp * 0.9), L * rnd.uniform(1.1, 1.35), rnd.uniform(-0.35, 0.35), BROWN, 3),
  );
  const drop = 5 + 7 * g;
  let b = `M61 ${(104 + drop * 0.4).toFixed(1)} Q64 77 100 76 Q136 77 139 ${(104 + drop * 0.4).toFixed(1)}`;
  const xs = [139, 124, 110, 95, 80, 61];
  const ys = [104, 90, 87, 87, 90, 104];
  for (let i = 0; i < 5; i++) {
    const x = (xs[i] + xs[i + 1]) / 2 - 3;
    const edge = i === 0 || i === 4;
    const y = Math.max(ys[i], ys[i + 1]) - (edge ? 6 : 0) + drop * (edge ? 0.7 : 1);
    const end: [number, number] = [xs[i + 1], i < 4 ? ys[i + 1] : 104 + drop * 0.4];
    b += ` Q${xs[i] - 3} ${(y - 3).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)} Q${xs[i + 1] + 3} ${(y - 5).toFixed(1)} ${p(end)}`;
  }
  return [
    <G key="back">{stray}<Path d={d} fill={color} {...S} />{inner}</G>,
    <Path key="front" d={`${b}Z`} fill={color} {...S} />,
  ];
}

function face(mood: Mood) {
  const y = 112;
  const a = 82;
  const b = 118;
  const cheeks = [a - 9, b + 9].map((x) => (
    <Ellipse key={`c${x}`} cx={x} cy={y + 13} rx={8} ry={5.5} fill="#f49a94" opacity={0.75} />
  ));
  if (mood === 'happy') {
    return (
      <G>
        {cheeks}
        {[a, b].map((x) => <Path key={x} d={`M${x - 7} ${y + 3} Q${x} ${y - 9} ${x + 7} ${y + 3}`} fill="none" {...S} />)}
        <Path d={`M90 ${y + 11} H110 Q108 ${y + 27} 100 ${y + 27} Q92 ${y + 27} 90 ${y + 11}Z`} fill="#e4675f" {...S} />
      </G>
    );
  }
  if (mood === 'sad') {
    return (
      <G>
        {cheeks}
        {[a - 13, b + 13].map((x) => (
          <Path key={`t${x}`} d={`M${x} ${y + 9} q-7 12 0 15 q7 -3 0 -15Z`} fill="#8fd0f0" stroke={INK} strokeWidth={2.5} />
        ))}
        <Path d={`M${a - 7} ${y - 6} L${a + 6} ${y} L${a - 7} ${y + 6}`} fill="none" {...S} />
        <Path d={`M${b + 7} ${y - 6} L${b - 6} ${y} L${b + 7} ${y + 6}`} fill="none" {...S} />
        <Path d={`M88 ${y + 21} Q92 ${y + 13} 96 ${y + 19} T104 ${y + 19} T112 ${y + 18}`} fill="none" {...S} />
      </G>
    );
  }
  return (
    <G>
      {cheeks}
      {[a, b].map((x) => <Ellipse key={x} cx={x} cy={y} rx={4.5} ry={6} fill={INK} />)}
      <Path d={`M94 ${y + 13} Q100 ${y + 19} 106 ${y + 13}`} fill="none" {...S} />
    </G>
  );
}

function capsule(mood: Mood, body: string) {
  const d = mood === 'happy' ? -20 : 14;
  return (
    <G>
      {[82, 118].map((x) => <Ellipse key={x} cx={x} cy={200} rx={12} ry={8} fill={body} {...S} />)}
      <Path d={`M62 154 q-20 ${d * 0.3} -19 ${d} q8 7 21 2`} fill={body} {...S} />
      <Path d={`M138 154 q20 ${d * 0.3} 19 ${d} q-8 7 -21 2`} fill={body} {...S} />
      <Path d="M58 142 V120 A42 42 0 0 1 142 120 V142Z" fill="#fff6e3" />
      <Path d="M58 142 H142 V157 A42 42 0 0 1 58 157Z" fill={body} />
      <Rect x={58} y={78} width={84} height={121} rx={42} fill="none" {...S} />
      <Path d="M58 145 H142" {...S} />
      {face(mood)}
    </G>
  );
}

const bedhead = (
  <G>
    <Path d="M104 84 Q108 48 134 34 Q128 46 133 54 Q124 62 126 88Z" fill={BROWN} {...S} />
    <Path d="M116 88 Q126 58 158 56 Q148 64 150 72 Q138 76 136 96Z" fill={BROWN} {...S} />
  </G>
);

function bird(key: string, x: number, y: number, s = 1) {
  return (
    <G key={key} transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-15 14 Q-19 -16 0 -17 Q19 -16 15 14Z" fill="#7cc4ec" {...S} />
      <Circle cx={-6} cy={-3} r={2.6} fill={INK} />
      <Circle cx={7} cy={-3} r={2.6} fill={INK} />
      <Path d="M-4 2 L5 2 L.5 8Z" fill="#ffb03a" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
    </G>
  );
}

function nest(y: number, inside: ReactNode) {
  const twigs: [number, number, number, number][] = [[76, 7, 15, 5], [97, 5, 14, 7], [114, 13, 13, -7], [84, 16, 13, -4], [67, 1, -8, -5], [133, 1, 8, -6]];
  return (
    <G>
      {inside}
      <Path d={`M64 ${y} Q100 ${y + 9} 136 ${y} Q134 ${y + 25} 100 ${y + 25} Q66 ${y + 25} 64 ${y}Z`} fill="#c98f4e" {...S} />
      {twigs.map(([x, dy, dx, ddy]) => (
        <Path key={`${x}`} d={`M${x} ${y + dy} l${dx} ${ddy}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      ))}
    </G>
  );
}

const eggs = (y: number) => [88, 110].map((x) => <Ellipse key={x} cx={x} cy={y} rx={9} ry={12} fill="#fffdf5" {...S} />);

const crown = (y: number) => (
  <G transform={`translate(0 ${y})`}>
    <Path d="M76 84 L70 54 L87 67 L100 46 L113 67 L130 54 L124 84 Q100 76 76 84Z" fill="#ffc53d" {...S} />
    <Circle cx={100} cy={70} r={4.5} fill="#e4675f" stroke={INK} strokeWidth={2.5} />
  </G>
);

/** 喜んでいるときのきらきら、悲しいときの抜けた毛 */
function effects(mood: Mood) {
  if (mood === 'happy') {
    return [[6, 62], [194, 54]].map(([x, y]) => (
      <Path key={x} d={`M${x} ${y - 8} L${x + 3} ${y - 3} L${x + 8} ${y} L${x + 3} ${y + 3} L${x} ${y + 8} L${x - 3} ${y + 3} L${x - 8} ${y} L${x - 3} ${y - 3}Z`} fill="#ffc94a" stroke={INK} strokeWidth={3} />
    ));
  }
  if (mood === 'sad') {
    return [[-8, 186], [190, 176], [196, 196]].map(([x, y]) => (
      <Path key={x} d={`M${x} ${y} q9 -7 15 3`} fill="none" {...S} />
    ));
  }
  return null;
}

type Props = { hairs: number; round: number; mood: Mood; size: number };

function Character({ hairs, round, mood, size }: Props) {
  const king = round >= 2;
  const [back, front] = hair(hairs, king ? BLOND : BROWN);
  // 髪のかたまりのてっぺんに巣をのせる
  const top = CY - R - (17 + 53 * Math.min(1, hairs / GOAL) ** 0.8);
  const m = milestoneOf(hairs);
  let behind: ReactNode = null;
  let above: ReactNode = null;
  if (king) {
    above = crown(-6 * Math.min(1, hairs / GOAL));
  } else if (m === 'bedhead') {
    behind = bedhead;
  } else if (m === 'nest') {
    above = nest(top - 1, eggs(top - 6));
  } else if (m === 'chicks') {
    above = nest(top - 1, [bird('a', 86, top - 12, 0.85), bird('b', 114, top - 12, 0.85)]);
  } else if (m === 'flock') {
    above = nest(top - 1, [bird('a', 80, top - 12, 0.85), bird('b', 120, top - 12, 0.85), bird('c', 100, top - 17)]);
  }
  return (
    <Svg width={size} height={(size * 250) / 280} viewBox="-40 -30 280 250">
      {behind}
      {back}
      {capsule(mood, king ? KING_BODY : BODY)}
      {front}
      {above}
      {effects(mood)}
    </Svg>
  );
}

export default memo(Character);
