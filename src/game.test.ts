/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays, canEvolve, dayStatus, streak, evolve, milestoneOf, newGame, parseState, settle, takePill, toDateKey,
  type GameState,
} from './game.ts';

const D = '2026-12-23';
const game = (over: Partial<GameState> = {}): GameState => ({ ...newGame(D), ...over });

test('飲んだら1本増え、同じ日に2回押しても増えない', () => {
  const s1 = takePill(game(), D);
  assert.equal(s1.hairs, 1);
  assert.equal(takePill(s1, D).hairs, 1);
  assert.equal(takePill(s1, addDays(D, 1)).hairs, 2);
});

test('始めた日は飲み忘れにならない', () => {
  assert.equal(settle(game({ hairs: 5 }), D).lost, 0);
});

test('昨日飲んでいれば抜けない', () => {
  const s = takePill(game({ hairs: 5 }), D);
  const r = settle(s, addDays(D, 1));
  assert.equal(r.lost, 0);
  assert.equal(r.state.hairs, 6);
});

test('飲み忘れた日1日につき3本抜ける', () => {
  const s = takePill(game({ hairs: 10 }), D); // 23日に飲んで 11本
  const r = settle(s, addDays(D, 3)); // 24, 25 日を忘れた
  assert.equal(r.lost, 6);
  assert.equal(r.state.hairs, 5);
});

test('0本より下にはならない', () => {
  const r = settle(game({ hairs: 2 }), addDays(D, 5));
  assert.equal(r.state.hairs, 0);
  assert.equal(r.lost, 2);
});

test('同じ日に何度判定しても二重に抜けない', () => {
  const r1 = settle(game({ hairs: 20 }), addDays(D, 2));
  const r2 = settle(r1.state, addDays(D, 2));
  assert.equal(r1.lost, 6); // 23, 24 日を忘れた
  assert.equal(r2.lost, 0);
});

test('365本で止まり、進化すると2周目の1本になる', () => {
  const s = takePill(game({ hairs: 364 }), D);
  assert.equal(s.hairs, 365);
  assert.equal(takePill(s, addDays(D, 1)).hairs, 365);
  assert.ok(canEvolve(s));
  const e = evolve(s);
  assert.deepEqual([e.round, e.hairs], [2, 1]);
  assert.equal(evolve(game({ hairs: 100 })).round, 1);
});

test('進化後は忘れても周が戻らない', () => {
  const r = settle(game({ round: 2, hairs: 1 }), addDays(D, 10));
  assert.deepEqual([r.state.round, r.state.hairs], [2, 0]);
});

test('節目の見た目', () => {
  assert.equal(milestoneOf(29), 'none');
  assert.equal(milestoneOf(30), 'bedhead');
  assert.equal(milestoneOf(100), 'nest');
  assert.equal(milestoneOf(200), 'chicks');
  assert.equal(milestoneOf(365), 'flock');
});

test('日付は月またぎ・年またぎでも正しく進む', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
  assert.equal(toDateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('壊れた保存データは読み込まない', () => {
  assert.equal(parseState(null), null);
  assert.equal(parseState({ hairs: -1, round: 1, lastTakenDate: null, settledThrough: D }), null);
  assert.equal(parseState({ hairs: 3, round: 1, lastTakenDate: 'x', settledThrough: D }), null);
  const ok = { hairs: 3, round: 1, settledThrough: D, startDate: D, takenDates: [] };
  assert.deepEqual(parseState(ok), ok);
});

test('始めた日に飲まなければ、翌日に3本抜ける', () => {
  const r = settle(game({ hairs: 5 }), addDays(D, 1));
  assert.equal(r.lost, 3);
  assert.equal(r.state.hairs, 2);
});

test('数日あけて開き、判定してから飲み、翌日また判定する', () => {
  let s = takePill(game({ hairs: 10 }), D); // 23日 11本
  const r1 = settle(s, addDays(D, 4)); // 24〜26日を忘れた
  assert.equal(r1.lost, 9);
  s = takePill(r1.state, addDays(D, 4)); // 27日に飲む
  assert.equal(s.hairs, 3);
  const r2 = settle(s, addDays(D, 5));
  assert.equal(r2.lost, 0);
  assert.equal(r2.state.hairs, 3);
});

test('端末の日付が戻っても何も起きない', () => {
  const r = settle(game({ hairs: 7 }), addDays(D, -3));
  assert.equal(r.lost, 0);
  assert.equal(r.state.hairs, 7);
});

test('2周目でも365本でまた進化できる', () => {
  const e = evolve(game({ round: 2, hairs: 365 }));
  assert.deepEqual([e.round, e.hairs], [3, 1]);
});

test('節目の手前は前の見た目のまま', () => {
  assert.equal(milestoneOf(0), 'none');
  assert.equal(milestoneOf(99), 'bedhead');
  assert.equal(milestoneOf(199), 'nest');
  assert.equal(milestoneOf(364), 'chicks');
});

test('いろいろな壊れ方の保存データを弾く', () => {
  const ok = { hairs: 3, round: 1, settledThrough: D, startDate: D, takenDates: [D] };
  const bad: unknown[] = [
    'text', [1, 2], 42,
    { ...ok, hairs: 366 }, { ...ok, hairs: 1.5 }, { ...ok, hairs: '3' },
    { ...ok, round: 0 }, { ...ok, takenDates: [20261223] },
    { ...ok, settledThrough: undefined }, { ...ok, settledThrough: '2026-13-45' },
    { ...ok, takenDates: ['2027-02-30'] },
    { ...ok, takenDates: 'x' }, { ...ok, takenDates: ['2026-12-32'] }, { ...ok, startDate: 5 },
  ];
  for (const b of bad) assert.equal(parseState(b), null, JSON.stringify(b));
  assert.deepEqual(parseState(ok), ok);
});

test('飲んだ日が一覧に残る', () => {
  let s = takePill(game(), D);
  s = takePill(s, D);
  s = takePill(s, addDays(D, 2));
  assert.deepEqual(s.takenDates, [D, addDays(D, 2)]);
});

test('一覧のない古い保存データは、最後に飲んだ日から作り直す', () => {
  const old = { hairs: 3, round: 1, lastTakenDate: '2026-12-20', settledThrough: '2026-12-22' };
  const s = parseState(old);
  assert.deepEqual(s?.takenDates, ['2026-12-20']);
  assert.equal(s?.startDate, '2026-12-20');
  const never = parseState({ ...old, lastTakenDate: null });
  assert.deepEqual([never?.takenDates, never?.startDate], [[], '2026-12-23']);
});

test('カレンダーの日の状態', () => {
  const s = game({ startDate: '2026-12-10' });
  const taken = new Set(['2026-12-11']);
  const t = '2026-12-13';
  assert.equal(dayStatus(s, taken, '2026-12-09', t), 'before');
  assert.equal(dayStatus(s, taken, '2026-12-10', t), 'missed');
  assert.equal(dayStatus(s, taken, '2026-12-11', t), 'taken');
  assert.equal(dayStatus(s, taken, t, t), 'today');
  assert.equal(dayStatus(s, taken, '2026-12-14', t), 'future');
});

test('連続日数は、今日まだ飲んでいなければ昨日から数える', () => {
  const taken = new Set(['2026-12-20', '2026-12-21', '2026-12-22']);
  assert.equal(streak(taken, '2026-12-23'), 3);
  assert.equal(streak(new Set([...taken, '2026-12-23']), '2026-12-23'), 4);
  assert.equal(streak(taken, '2026-12-25'), 0);
});

test('古い保存データの始めた日: 最後に飲んだ日が判定済みの翌日以降なら、判定済みの翌日', () => {
  const base = { hairs: 3, round: 1, settledThrough: '2026-12-22' };
  assert.equal(parseState({ ...base, lastTakenDate: '2026-12-23' })?.startDate, '2026-12-23');
  assert.equal(parseState({ ...base, lastTakenDate: '2026-12-25' })?.startDate, '2026-12-23');
  assert.equal(parseState({ ...base, lastTakenDate: '2026-12-22' })?.startDate, '2026-12-22');
  assert.equal(parseState({ ...base, lastTakenDate: 'x' }), null);
});

test('読み込みは何度通しても同じ結果になる', () => {
  const once = parseState({ hairs: 3, round: 1, lastTakenDate: '2026-12-20', settledThrough: '2026-12-22' });
  assert.deepEqual(parseState(once), once);
});

test('飲んだ日の一覧は、読み込むときに重複を除いて古い順に並べる', () => {
  const s = parseState({ hairs: 3, round: 1, settledThrough: D, startDate: '2026-12-01', takenDates: ['2026-12-05', '2026-12-01', '2026-12-05'] });
  assert.deepEqual(s?.takenDates, ['2026-12-01', '2026-12-05']);
});

test('飲み忘れの判定は飲んだ日の一覧で数える', () => {
  const s = game({ hairs: 10, takenDates: ['2026-12-23', '2026-12-25'] });
  const r = settle(s, '2026-12-27'); // 23〜26 のうち 24, 26 を忘れた
  assert.equal(r.lost, 6);
});

test('進化しても飲んだ日と始めた日は残る', () => {
  const s = game({ hairs: 365, startDate: '2025-12-01', takenDates: ['2026-12-20'] });
  const e = evolve(s);
  assert.deepEqual([e.startDate, e.takenDates], ['2025-12-01', ['2026-12-20']]);
});

test('カレンダーの日の状態の優先順位', () => {
  const s = game({ startDate: '2026-12-10' });
  const t = '2026-12-13';
  // 今日飲んだら「今日」より「飲んだ」
  assert.equal(dayStatus(s, new Set([t]), t, t), 'taken');
  // 始めた日より前でも、飲んだ日は「飲んだ」
  assert.equal(dayStatus(s, new Set(['2026-12-08']), '2026-12-08', t), 'taken');
  // 始めた日が今日で、まだ飲んでいない
  assert.equal(dayStatus(game({ startDate: t }), new Set(), t, t), 'today');
  // 端末の日付が始めた日より前に戻った
  assert.equal(dayStatus(s, new Set(), '2026-12-05', '2026-12-05'), 'today');
  assert.equal(dayStatus(s, new Set(), '2026-12-04', '2026-12-05'), 'before');
});

test('連続日数: 空・穴あき・年またぎ', () => {
  assert.equal(streak(new Set(), D), 0);
  assert.equal(streak(new Set(['2026-12-20', '2026-12-21', '2026-12-23']), '2026-12-23'), 1);
  assert.equal(streak(new Set(['2026-12-30', '2026-12-31', '2027-01-01']), '2027-01-02'), 3);
});
