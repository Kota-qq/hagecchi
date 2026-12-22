/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BODIES, DEFAULT_REMINDERS, PLAN_DAYS, activeTimes, parseReminders, planNotifications, type Reminders } from './reminders.ts';

const D = '2026-12-23';
const r = (...times: [number, number, boolean?][]): Reminders => ({
  times: times.map(([hour, minute, enabled = true]) => ({ hour, minute, enabled })),
});

test('有効な時刻だけを早い順に、同じ時刻は1つに', () => {
  const t = activeTimes(r([22, 0], [10, 0], [12, 0, false], [10, 0]));
  assert.deepEqual(t.map((x) => x.hour), [10, 22]);
});

test('今日の過ぎた時刻は予約しない', () => {
  const plan = planNotifications(r([10, 0], [12, 0], [21, 0]), D, 11 * 60, false);
  const today = plan.filter((p) => p.date === D).map((p) => p.hour);
  assert.deepEqual(today, [12, 21]);
});

test('ちょうどの時刻も過ぎた扱いにする', () => {
  const plan = planNotifications(r([10, 0]), D, 10 * 60, false);
  assert.equal(plan.filter((p) => p.date === D).length, 0);
});

test('今日もう飲んでいたら、今日の分は予約しない', () => {
  const plan = planNotifications(r([10, 0], [12, 0]), D, 8 * 60, true);
  assert.equal(plan.filter((p) => p.date === D).length, 0);
  assert.equal(plan.filter((p) => p.date === '2026-12-24').length, 2);
});

test('先の日数分を予約し、iOS の上限 64件に収まる', () => {
  const plan = planNotifications(r([10, 0], [12, 0], [21, 0]), D, 0, false);
  assert.equal(plan.length, PLAN_DAYS * 3);
  assert.ok(plan.length <= 64);
  assert.equal(plan.at(-1)?.date, '2027-01-05');
});

test('1回目・2回目・3回目で文言が変わる', () => {
  const plan = planNotifications(r([21, 0], [10, 0], [12, 0]), D, 0, false).filter((p) => p.date === D);
  assert.deepEqual(plan.map((p) => p.hour), [10, 12, 21]);
  assert.equal(new Set(plan.map((p) => p.body)).size, 3);
});

test('全部オフなら何も予約しない', () => {
  assert.equal(planNotifications(r([10, 0, false]), D, 0, false).length, 0);
});

test('保存データの読み込み: 古い形・新しい形・壊れた形', () => {
  assert.deepEqual(parseReminders({ hour: 9, minute: 30, enabled: true }), r([9, 30]));
  assert.deepEqual(parseReminders(r([10, 0], [12, 0, false])), r([10, 0], [12, 0, false]));
  assert.deepEqual(parseReminders(r([0, 0], [23, 59])), r([0, 0], [23, 59]));
  const t = (o: object) => ({ hour: 9, minute: 0, enabled: true, ...o });
  const bad: unknown[] = [
    null, 'x', { times: [] }, { times: 'x' }, r([1, 0], [2, 0], [3, 0], [4, 0]),
    { times: [t({ hour: 24 })] }, { times: [t({ minute: 60 })] }, { times: [t({ hour: -1 })] },
    { times: [t({ hour: 1.5 })] }, { times: [t({ hour: '9' })] }, { times: [{ hour: 9, minute: 0 }] },
    { times: [t({}), t({ minute: 99 })] }, { hour: 24, minute: 0, enabled: true },
  ];
  for (const b of bad) {
    assert.deepEqual(parseReminders(b), DEFAULT_REMINDERS, JSON.stringify(b));
  }
});

test('過ぎた時刻があっても、文言は何回目の時刻かで決まる', () => {
  const today = planNotifications(r([10, 0], [12, 0], [21, 0]), D, 11 * 60, false).filter((p) => p.date === D);
  assert.deepEqual(today.map((p) => p.body), [BODIES[1], BODIES[2]]);
});

test('オフの時刻が間にあっても、番号は詰める', () => {
  const today = planNotifications(r([10, 0], [12, 0, false], [21, 0]), D, 0, false).filter((p) => p.date === D);
  assert.deepEqual(today.map((p) => p.body), [BODIES[0], BODIES[1]]);
});

test('23:59 なら今日の分はなく、明日から14日分が続けて並ぶ', () => {
  const plan = planNotifications(r([10, 0]), D, 1439, false);
  assert.equal(plan.length, PLAN_DAYS - 1);
  assert.equal(plan[0].date, '2026-12-24');
  assert.equal(new Set(plan.map((p) => p.date)).size, plan.length);
});

test('activeTimes は渡した配列を書き換えない', () => {
  const input = r([22, 0], [10, 0]);
  const copy = structuredClone(input);
  activeTimes(input);
  assert.deepEqual(input, copy);
});
