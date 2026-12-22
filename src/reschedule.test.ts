/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reschedule, type NotificationApi } from './reschedule.ts';
import type { Reminders } from './reminders.ts';

function fakeApi(granted: boolean, grantOnRequest = false) {
  const log: string[] = [];
  const api: NotificationApi = {
    cancelAll: async () => { log.push('cancel'); },
    isGranted: async () => granted,
    requestPermission: async () => { log.push('request'); return grantOnRequest; },
    scheduleAt: async (d) => { log.push(`${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${d.getMinutes()}`); },
  };
  return { api, log };
}

const R: Reminders = { times: [{ hour: 10, minute: 0, enabled: true }, { hour: 12, minute: 0, enabled: true }] };
const NOW = new Date(2026, 11, 23, 9, 0);

test('先に全部取り消してから予約する', async () => {
  const { api, log } = fakeApi(true);
  assert.equal(await reschedule(api, R, false, false, NOW), true);
  assert.equal(log[0], 'cancel');
  assert.deepEqual(log.slice(1, 3), ['12/23 10:0', '12/23 12:0']);
});

test('飲んだ直後は今日の分を予約しない', async () => {
  const { api, log } = fakeApi(true);
  await reschedule(api, R, true, false, NOW);
  assert.ok(!log.some((l) => l.startsWith('12/23 ')));
  assert.ok(log.includes('12/24 10:0'));
});

test('許可がなければ、取り消すだけで予約しない', async () => {
  const { api, log } = fakeApi(false);
  assert.equal(await reschedule(api, R, false, false, NOW), false);
  assert.deepEqual(log, ['cancel']);
});

test('設定を変えたときだけ許可を求める', async () => {
  const a = fakeApi(false, true);
  assert.equal(await reschedule(a.api, R, false, true, NOW), true);
  assert.deepEqual(a.log.slice(0, 2), ['cancel', 'request']);
  assert.ok(a.log.length > 2);
});

test('全部オフなら許可も求めない', async () => {
  const { api, log } = fakeApi(false, true);
  const off: Reminders = { times: [{ hour: 10, minute: 0, enabled: false }] };
  assert.equal(await reschedule(api, off, false, true, NOW), true);
  assert.deepEqual(log, ['cancel']);
});
