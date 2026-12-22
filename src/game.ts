/** 育成のルール。画面や保存から切り離した純粋な関数だけを置く。 */

export const GOAL = 365;
export const LOSS_PER_MISSED_DAY = 3;

export type GameState = {
  /** 今の髪の本数 */
  hairs: number;
  /** 1 = 1周目、2 以上 = 進化後 */
  round: number;
  /** 最後に「飲んだ!」を押した日 (YYYY-MM-DD) */
  lastTakenDate: string | null;
  /** 飲み忘れの判定を済ませた最後の日 (YYYY-MM-DD) */
  settledThrough: string;
  /** 始めた日 (YYYY-MM-DD)。カレンダーで、これより前は飲み忘れにしない */
  startDate: string;
  /** 飲んだ日の一覧 (YYYY-MM-DD、古い順)。カレンダー用 */
  takenDates: string[];
};

/** 端末の時刻での日付を YYYY-MM-DD で返す */
export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dayNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

export function newGame(today: string): GameState {
  return { hairs: 0, round: 1, lastTakenDate: null, settledThrough: addDays(today, -1), startDate: today, takenDates: [] };
}

/**
 * 前回の判定から昨日までの、飲まなかった日の数だけ髪を抜く。
 * 「飲んだ!」は必ず settle のあとに呼ぶので、判定していない日のうち飲んだ日は lastTakenDate だけになる。
 */
export function settle(state: GameState, today: string): { state: GameState; lost: number } {
  const from = dayNumber(state.settledThrough) + 1;
  const to = dayNumber(today) - 1;
  if (to < from) return { state, lost: 0 };
  let missed = to - from + 1;
  if (state.lastTakenDate) {
    const taken = dayNumber(state.lastTakenDate);
    if (taken >= from && taken <= to) missed -= 1;
  }
  const hairs = Math.max(0, state.hairs - missed * LOSS_PER_MISSED_DAY);
  return {
    state: { ...state, hairs, settledThrough: addDays(today, -1) },
    lost: state.hairs - hairs,
  };
}

export function hasTakenToday(state: GameState, today: string): boolean {
  return state.lastTakenDate === today;
}

/** 「飲んだ!」。1日1回だけ1本増える。365本で止まり、進化を待つ。 */
export function takePill(state: GameState, today: string): GameState {
  if (hasTakenToday(state, today)) return state;
  return {
    ...state,
    hairs: Math.min(GOAL, state.hairs + 1),
    lastTakenDate: today,
    takenDates: [...state.takenDates, today],
  };
}

export function canEvolve(state: GameState): boolean {
  return state.hairs >= GOAL;
}

/** 365本で進化し、2周目は1本から。進化は忘れても戻らない。 */
export function evolve(state: GameState): GameState {
  if (!canEvolve(state)) return state;
  return { ...state, round: state.round + 1, hairs: 1 };
}

export type Milestone = 'none' | 'bedhead' | 'nest' | 'chicks' | 'flock';

/** 本数ごとの見た目の節目 */
export function milestoneOf(hairs: number): Milestone {
  if (hairs >= GOAL) return 'flock';
  if (hairs >= 200) return 'chicks';
  if (hairs >= 100) return 'nest';
  if (hairs >= 30) return 'bedhead';
  return 'none';
}

/** 保存データを読み込むとき、形が崩れていたら null を返す */
export function parseState(raw: unknown): GameState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const s = raw as Record<string, unknown>;
  // 形だけでなく、実在する日付かも確かめる(2026-13-45 などは弾く)
  const isDate = (v: unknown) =>
    typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v;
  if (!Number.isInteger(s.hairs) || (s.hairs as number) < 0 || (s.hairs as number) > GOAL) return null;
  if (!Number.isInteger(s.round) || (s.round as number) < 1) return null;
  if (!(s.lastTakenDate === null || isDate(s.lastTakenDate))) return null;
  if (!isDate(s.settledThrough)) return null;
  const lastTakenDate = s.lastTakenDate as string | null;
  const settledThrough = s.settledThrough as string;
  // 飲んだ日の一覧がない古い保存データは、最後に飲んだ日だけで始める
  let takenDates: string[];
  if (s.takenDates === undefined) takenDates = lastTakenDate ? [lastTakenDate] : [];
  else if (Array.isArray(s.takenDates) && s.takenDates.every(isDate)) takenDates = s.takenDates as string[];
  else return null;
  let startDate: string;
  if (s.startDate === undefined) {
    const first = takenDates[0];
    const afterSettled = addDays(settledThrough, 1);
    startDate = first && first < afterSettled ? first : afterSettled;
  } else if (isDate(s.startDate)) startDate = s.startDate as string;
  else return null;
  return { hairs: s.hairs as number, round: s.round as number, lastTakenDate, settledThrough, startDate, takenDates };
}

export type DayStatus = 'taken' | 'missed' | 'today' | 'future' | 'before';

/** カレンダーの1日の状態 */
export function dayStatus(state: GameState, taken: ReadonlySet<string>, date: string, today: string): DayStatus {
  if (taken.has(date)) return 'taken';
  if (date > today) return 'future';
  if (date === today) return 'today';
  if (date < state.startDate) return 'before';
  return 'missed';
}

/** 今日から数えて何日続けて飲んでいるか(今日まだなら昨日から数える) */
export function streak(taken: ReadonlySet<string>, today: string): number {
  let d = taken.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (taken.has(d)) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}
