// 목표치 칸 — 재서 적는 값(체지방 9% 미만 · 토익 900점)과, 한 칸에 담은 여러 목표(최대 4개). RN 의존 없는 순수 모듈.
// 정한 것(targets)과 적은 것(tlog)을 따로 둔다 — 맞추기(syncProject)에서 정한 것은 설정 묶음 하나로, 적은 것은 날마다 하나로 합친다.
// 재는 목표는 마지막에 적은 값으로만 본다(다시 멀어지면 달성이 풀린다). 더하는 목표는 처음 수 + 날마다 더한 수.
import type { Action, ActionKind, MandaratDoc, Target, TargetMode, TargetOp } from '../types';
import { MAX_NUM, cleanNum, cleanUnit, round2 } from './amount';
import { kindOf, setDayLog } from './routine';
import { msg, type Lang } from '../i18n';

/** 한 칸에 담는 목표 수 — 시트 한 장에서 한눈에 보이는 만큼 */
export const MAX_TARGETS = 4;
/** 목표 이름의 최대 글자 수 */
export const TARGET_NAME_MAX = 20;

export const TARGET_OPS: readonly TargetOp[] = ['ge', 'gt', 'le', 'lt', 'to'];
export const TARGET_MODES: readonly TargetMode[] = ['level', 'sum', 'check'];

/** 번호 이름표('t1' …) — 편집 창에서 직접 만든 첫 목표와, 예전 저장본의 목표들 */
const NUM_ID_RE = /^t[1-9]\d{0,3}$/;
/** 이름표 — 번호('t1'), 또는 't' 뒤에 글자로 시작하는 여덟 자('tk3f09xab' — 글에서 읽은 목표 · 나중에 더한 목표 · 방법을 바꾼 목표) */
const ID_RE = /^t(?:[1-9]\d{0,3}|[a-z][0-9a-z]{7})$/;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const ALNUM = `0123456789${LETTERS}`;
/** 날짜 'YYYY-MM-DD' — 다른 기록과 같은 규칙(src/data/defaults.ts DATE_RE). 없는 달 · 날에 적힌 값은 받지 않는다 */
const DAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

type Tlog = Record<string, Record<string, number>>;

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const own = <T>(o: Readonly<Record<string, T>> | undefined, k: string): T | undefined =>
  (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);

// ── 저장본 다듬기 ─────────────────────────────────────────────────────────────

/** 목표 하나 — 모양이 틀리면 null. 그 방법에 쓰이지 않는 값은 버린다 */
function cleanTarget(v: unknown): Target | null {
  if (!isRecord(v) || typeof v.id !== 'string' || !ID_RE.test(v.id)) return null;
  const mode = TARGET_MODES.includes(v.mode as TargetMode) ? (v.mode as TargetMode) : 'level';
  const name = typeof v.name === 'string' ? v.name.trim().slice(0, TARGET_NAME_MAX) : '';
  if (mode === 'check') return { id: v.id, name, mode, goal: 1 };
  // 재는 목표는 0도 목표다('빚 0원'), 더하는 목표는 0보다 커야 한다
  const goal = cleanNum(v.goal, mode === 'level' ? -MAX_NUM : 0.01);
  if (goal === undefined) return null;
  const unit = cleanUnit(v.unit);
  if (mode === 'level') {
    const op = TARGET_OPS.includes(v.op as TargetOp) ? (v.op as TargetOp) : 'ge';
    return { id: v.id, name, mode, goal, ...(unit ? { unit } : {}), ...(op !== 'ge' ? { op } : {}) };
  }
  const step = cleanNum(v.step, 0.01) ?? 1;
  const base = cleanNum(v.base, 0) ?? 0;
  return { id: v.id, name, mode, goal, ...(unit ? { unit } : {}), ...(step !== 1 ? { step } : {}), ...(base > 0 ? { base } : {}) };
}

/** 목표 묶음 — 같은 이름표는 앞의 것만, 네 개까지. 하나도 없으면 undefined */
export function cleanTargets(v: unknown): Target[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const seen = new Set<string>();
  const out: Target[] = [];
  for (const x of v) {
    const t = cleanTarget(x);
    if (!t || seen.has(t.id) || out.length >= MAX_TARGETS) continue;
    seen.add(t.id);
    out.push(t);
  }
  return out.length > 0 ? out : undefined;
}

/** 적은 값 — 정한 목표의 것만, 날짜와 수가 맞는 것만. 하나도 없으면 undefined */
export function cleanTlog(v: unknown, targets: readonly Target[] | undefined): Tlog | undefined {
  if (!isRecord(v) || !targets) return undefined;
  const out: Tlog = {};
  for (const t of targets) {
    const days = own(v, t.id);
    if (!isRecord(days)) continue;
    const kept: Record<string, number> = {};
    for (const [day, n] of Object.entries(days)) {
      if (!DAY_RE.test(day)) continue;
      const c = t.mode === 'check' ? (n ? 1 : undefined) : cleanNum(n, t.mode === 'level' ? -MAX_NUM : 0.01);
      if (c !== undefined) kept[day] = c;
    }
    if (Object.keys(kept).length > 0) out[t.id] = kept;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** 편집 창에서 직접 만드는 첫 목표의 이름표 — 지금까지 쓴 번호 다음 번호(목표가 없던 칸이면 't1') */
export function nextTargetId(targets: readonly Target[] | undefined, tlog?: Tlog): string {
  const used = [...(targets ?? []).map((t) => t.id), ...Object.keys(tlog ?? {})].filter((id) => NUM_ID_RE.test(id)).map((id) => Number(id.slice(1)));
  return `t${Math.max(0, ...used) + 1}`;
}

/** 여덟 자 이름표 — pick(i): 자리마다 0 이상 1 미만의 수 */
const MODES: readonly TargetMode[] = ['level', 'sum', 'check'];
const WORD_ID_RE = /^t[a-z][0-9a-z]{7}$/;

/**
 * 여덟 자 이름표의 첫 글자 — 그 이름표가 어느 방법의 목표에 붙은 것인지 함께 담는다(a·d·g… 재기, b·e·h… 더하기, c·f·i… 하기).
 * 저장할 때 방법이 이름표와 다르면 새 이름표를 준다(targetsConfig) — 글에서 읽은 목표의 방법을 처음 저장하기 전에 바꿔도,
 * 같은 글을 읽은 다른 기기의 목표(방법이 다르다)와 이름표가 같아지지 않는다.
 */
function letterFor(mode: TargetMode, n: number): string {
  return LETTERS[3 * (n % 8) + Math.max(0, MODES.indexOf(mode))];
}

/** 여덟 자 이름표가 붙은 방법. 번호 이름표('t1')는 방법을 담지 않는다(null) */
function modeOfId(id: string): TargetMode | null {
  return WORD_ID_RE.test(id) ? MODES[(id.charCodeAt(1) - 97) % 3] : null;
}

function wordId(pick: (i: number) => number, mode: TargetMode): string {
  const at = (n: number, x: number) => Math.min(n - 1, Math.max(0, Math.floor(x * n) || 0));
  let id = `t${letterFor(mode, at(8, pick(0)))}`;
  for (let i = 1; i < 8; i++) id += ALNUM[at(ALNUM.length, pick(i))];
  return id;
}

/**
 * 목표가 있던 칸에 나중에 더하는 목표의 이름표 — 무작위 여덟 자(이미 쓴 것은 피한다).
 * 다음 번호를 쓰면 두 기기가 저마다 더한 다른 목표가 같은 이름표가 되고, 뺀 목표의 번호도 다시 쓰게 된다 —
 * 맞추고 나면 한 목표에 적은 값이 다른 목표의 값으로 읽힌다.
 */
export function randomTargetId(targets: readonly Target[] | undefined, tlog?: Tlog, random: () => number = Math.random, mode: TargetMode = 'level'): string {
  const used = new Set([...(targets ?? []).map((t) => t.id), ...Object.keys(tlog ?? {})]);
  // 겹치면 자리를 밀어 다시 뽑는다 — 무작위가 같은 수만 내도(시험 · 깨진 구현) 멈추지 않게
  for (let n = 0; ; n++) {
    const id = wordId((i) => {
      const r = random();
      return ((Number.isFinite(r) ? r : 0) + n * (0.37 + i * 0.011)) % 1;
    }, mode);
    if (!used.has(id)) return id;
  }
}

/** FNV-1a 32비트를 한 번 더 섞은 수(murmur3 fmix32) — basis를 달리하면 서로 다른 수가 나온다 */
function hash32(s: string, basis: number): number {
  let h = basis;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** 글에서 정해지는 여덟 자 이름표 — 같은 글이면 어느 기기에서나 같다 */
function hashId(s: string, mode: TargetMode): string {
  let a = hash32(s, 0x811c9dc5);
  let b = hash32(s, 0x9747b28c);
  let id = `t${letterFor(mode, a % 8)}`;
  a = Math.floor(a / 8);
  for (let i = 0; i < 3; i++) {
    id += ALNUM[a % 36];
    a = Math.floor(a / 36);
  }
  for (let i = 0; i < 4; i++) {
    id += ALNUM[b % 36];
    b = Math.floor(b / 36);
  }
  return id;
}

/**
 * 목표가 없던 칸이 글에서 처음 읽는 목표의 이름표 — 방법 · 단위 · 이름에서 정해지는 여덟 자(used: 같은 글에서 앞서 읽은 목표).
 * 두 기기가 같은 글을 저마다 읽으면 같은 이름표가 되어, 맞춘 뒤에 양쪽에서 적은 값이 한 목표로 모인다.
 * 서로 다른 글을 읽으면 다른 이름표가 된다 — 번호('t1')를 쓰면 다른 목표끼리 같은 이름표가 되어 한 목표에 적은 값이 다른 목표의 값으로 읽힌다.
 */
export function firstTargetId(t: Pick<Target, 'mode' | 'name' | 'unit'>, used: readonly Target[] = []): string {
  const taken = new Set(used.map((x) => x.id));
  for (let n = 0; ; n++) {
    const id = hashId(`${t.mode}|${t.unit ?? ''}|${t.name}|${n}`, t.mode);
    if (!taken.has(id)) return id;
  }
}

/**
 * 방법을 바꾼 목표의 이름표 — 예전 이름표와 새 방법에서 정해지는 여덟 자.
 * 두 기기가 같은 목표를 같은 방법으로 바꾸면 같은 이름표가 되어, 맞춘 뒤에 양쪽에서 적은 값이 한 목표로 모인다.
 */
function methodId(id: string, mode: TargetMode, used: ReadonlySet<string>): string {
  for (let n = 0; ; n++) {
    const next = hashId(`${id}>${mode}>${n}`, mode);
    if (!used.has(next)) return next;
  }
}

/** 두 묶음이 칸에 같은 결과를 내는가(차례까지) */
export function sameTargets(x: readonly Target[] | undefined, y: readonly Target[] | undefined): boolean {
  const key = (l: readonly Target[] | undefined) => JSON.stringify((cleanTargets(l) ?? []).map((t) => [t.id, t.name, t.mode, t.goal, t.unit ?? '', t.op ?? 'ge', t.step ?? 1, t.base ?? 0]));
  return key(x) === key(y);
}

// ── 지금 어디까지 ─────────────────────────────────────────────────────────────

export interface TargetPoint { day: string; value: number }

export interface TargetInfo {
  t: Target;
  /** 재는 목표: 마지막에 적은 값 · 더하는 목표: 지금까지의 수 · 하는 목표: 0/1. 아직 적은 값이 없으면 undefined(재는 목표만) */
  cur?: number;
  /** 재는 목표: 처음 적은 값 */
  first?: number;
  /** 마지막에 적은 날 */
  last?: string;
  met: boolean;
  /** 0~100 — 재는 목표는 처음 잰 값에서 목표까지 온 만큼(한 번만 쟀으면 0), 닿기 전에는 99까지 */
  pct: number;
  /** 목표까지 남은 만큼(닿았거나 아직 안 쟀으면 0) */
  left: number;
  /** 그날(day) 적은 값 */
  today?: number;
  /** 재는 목표: 적은 값들(오래된 것부터) */
  points: TargetPoint[];
}

/** 값이 목표에 닿았는가 — '도달'은 처음 잰 값에서 목표 쪽으로 넘어섰는지로 본다(70kg을 63에서도 82에서도 향할 수 있다) */
export function meets(op: TargetOp, goal: number, value: number, first: number): boolean {
  if (op === 'ge') return value >= goal;
  if (op === 'gt') return value > goal;
  if (op === 'le') return value <= goal;
  if (op === 'lt') return value < goal;
  return first < goal ? value >= goal : first > goal ? value <= goal : value === goal;
}

export function targetInfo(t: Target, days: Readonly<Record<string, number>> | undefined, day?: string): TargetInfo {
  const keys = Object.keys(days ?? {}).sort();
  const log = days ?? {};
  const last = keys[keys.length - 1];
  const today = day !== undefined ? own(log, day) : undefined;
  const common = { t, ...(last ? { last } : {}), ...(today !== undefined ? { today } : {}) };
  if (t.mode === 'check') {
    const met = keys.length > 0;
    return { ...common, cur: met ? 1 : 0, met, pct: met ? 100 : 0, left: met ? 0 : 1, points: [] };
  }
  if (t.mode === 'sum') {
    const cur = Math.min(MAX_NUM, round2(keys.reduce((s, k) => s + log[k], t.base ?? 0)));
    const met = cur >= t.goal;
    const pct = met ? 100 : Math.min(99, Math.round((cur / t.goal) * 100));
    return { ...common, cur, met, pct, left: met ? 0 : round2(t.goal - cur), points: [] };
  }
  const points = keys.map((k) => ({ day: k, value: log[k] }));
  if (points.length === 0) return { ...common, met: false, pct: 0, left: 0, points };
  const first = points[0].value;
  const cur = points[points.length - 1].value;
  const met = meets(t.op ?? 'ge', t.goal, cur, first);
  const span = t.goal - first;
  const pct = met ? 100 : span === 0 ? 0 : Math.max(0, Math.min(99, Math.round(((cur - first) / span) * 100)));
  return { ...common, cur, first, met, pct, left: met ? 0 : round2(Math.abs(t.goal - cur)), points };
}

export interface TargetsInfo {
  items: TargetInfo[];
  met: number;
  total: number;
  /** 모두 닿았다 */
  all: boolean;
  /** 0~100 — 목표마다의 진행을 고르게 */
  pct: number;
  /** 그날(day) 하나라도 적었다 */
  today: boolean;
  /** 마지막에 적은 날 — 없으면 '' */
  last: string;
}

/** 칸의 목표들 — day까지 적은 것만 보려면 until을 준다(한 해 돌아보기의 지난 모습) */
export function targetsInfo(a: Pick<Action, 'targets' | 'tlog'>, day?: string, until?: string): TargetsInfo {
  const items = (a.targets ?? []).map((t) => {
    const days = own(a.tlog, t.id);
    const seen = until && days ? Object.fromEntries(Object.entries(days).filter(([k]) => k <= until)) : days;
    return targetInfo(t, seen, day);
  });
  const total = items.length;
  const met = items.filter((x) => x.met).length;
  const all = total > 0 && met === total;
  const mean = total > 0 ? Math.round(items.reduce((s, x) => s + x.pct, 0) / total) : 0;
  return {
    items, met, total, all,
    pct: all ? 100 : Math.min(99, mean),
    today: items.some((x) => x.today !== undefined),
    last: items.reduce((m, x) => (x.last && x.last > m ? x.last : m), ''),
  };
}

/** 그날 하나라도 적었는가 */
export function targetsOn(a: Pick<Action, 'targets' | 'tlog'>, day: string): boolean {
  return (a.targets ?? []).some((t) => own(own(a.tlog, t.id), day) !== undefined);
}

/** 적은 날 모두 */
export function targetDays(a: Pick<Action, 'targets' | 'tlog'>): Set<string> {
  const out = new Set<string>();
  for (const t of a.targets ?? []) for (const d of Object.keys(own(a.tlog, t.id) ?? {})) out.add(d);
  return out;
}

/** 달성된 날 — 거슬러 올라가 모두 닿아 있던 가장 이른 날. 지금 모두 닿지 않았으면(직접 달성) 모른다(null) */
export function targetsDoneDay(a: Pick<Action, 'targets' | 'tlog'>): string | null {
  let found: string | null = null;
  for (const day of [...targetDays(a)].sort().reverse()) {
    if (!targetsInfo(a, undefined, day).all) break;
    found = day;
  }
  return found;
}

// ── 적기 ────────────────────────────────────────────────────────────────────

type CellDoc = Pick<MandaratDoc, 'themes' | 'dayLog'>;

/** 목표 하나의 기록을 바꾼 새 문서 — 바뀐 날의 그날 기록(dayLog)과, 모두 닿는 선을 넘나들 때의 칸 달성을 함께 맞춘다 */
function withDays<T extends CellDoc>(doc: T, ti: number, ai: number, id: string, fn: (days: Record<string, number>, t: Target) => Record<string, number> | null): T {
  const a = doc.themes[ti]?.actions[ai];
  if (!a || kindOf(a) !== 'target') return doc;
  const t = a.targets?.find((x) => x.id === id);
  if (!t) return doc;
  const before = own(a.tlog, id) ?? {};
  const days = fn({ ...before }, t);
  if (!days) return doc;
  const touched = [...new Set([...Object.keys(before), ...Object.keys(days)])].filter((d) => before[d] !== days[d]);
  if (touched.length === 0) return doc;
  const tlog: Tlog = { ...(a.tlog ?? {}) };
  if (Object.keys(days).length > 0) tlog[id] = days;
  else delete tlog[id];
  const { tlog: _old, ...rest } = a;
  const next: Action = Object.keys(tlog).length > 0 ? { ...rest, tlog } : rest;
  const was = targetsInfo(a).all;
  const now = targetsInfo(next).all;
  // 선을 넘을 때만 — 직접 달성으로 표시해 둔 것은 그대로 둔다(쌓기와 같다)
  if (was !== now) next.done = now;
  const key = `${ti}-${ai}`;
  let dayLog = doc.dayLog;
  for (const d of touched) dayLog = setDayLog(dayLog, key, d, targetsOn(next, d));
  return { ...doc, dayLog, themes: doc.themes.map((th, i) => (i === ti ? { ...th, actions: th.actions.map((x, j) => (j === ai ? next : x)) } : th)) };
}

/** 재는 목표 — 그날 잰 값을 적는다(null이면 그날 것을 지운다). 바뀐 게 없으면 같은 객체 */
export function readTarget<T extends CellDoc>(doc: T, ti: number, ai: number, id: string, value: number | null, day: string): T {
  return withDays(doc, ti, ai, id, (days, t) => {
    if (t.mode !== 'level') return null;
    const v = value === null ? undefined : cleanNum(value, -MAX_NUM);
    if (v === undefined) {
      if (value !== null) return null;
      delete days[day];
    } else days[day] = v;
    return days;
  });
}

/** 더하는 목표 — 그날 delta만큼 더하거나 뺀다(그날 더한 것보다 많이 빼면 앞선 날의 것을 가까운 날부터 줄이고, 처음 수 아래로는 내려가지 않는다) */
export function addTarget<T extends CellDoc>(doc: T, ti: number, ai: number, id: string, delta: number, day: string): T {
  if (!Number.isFinite(delta) || delta === 0) return doc;
  return withDays(doc, ti, ai, id, (days, t) => {
    if (t.mode !== 'sum') return null;
    if (delta > 0) {
      const cur = targetInfo(t, days).cur ?? 0;
      const add = round2(Math.min(delta, MAX_NUM - cur));
      if (add <= 0) return null;
      days[day] = round2((days[day] ?? 0) + add);
      return days;
    }
    let left = round2(-delta);
    for (const d of [day, ...Object.keys(days).filter((x) => x !== day).sort().reverse()]) {
      if (left <= 0) break;
      const have = days[d] ?? 0;
      const cut = Math.min(have, left);
      left = round2(left - cut);
      const rest = round2(have - cut);
      if (rest > 0) days[d] = rest;
      else delete days[d];
    }
    return days;
  });
}

/** 하는 목표 — 해냈으면 그날에, 다시 누르면 지운다 */
export function checkTarget<T extends CellDoc>(doc: T, ti: number, ai: number, id: string, day: string): T {
  return withDays(doc, ti, ai, id, (days, t) => (t.mode !== 'check' ? null : Object.keys(days).length > 0 ? {} : { [day]: 1 }));
}

// ── 설정 입히기(kinds.applyConfig) ─────────────────────────────────────────────

/**
 * 칸에 목표 묶음을 입힐 때 바뀌는 값 — targets · tlog · done.
 * - 쌓기에서 왔고 목표 수 · 단위가 같은 더하는 목표가 있으면 지금까지 쌓은 수와 날마다 더한 수를 이어받는다 — 보이는 수는 쌓기 때와 같다.
 * - 빠진 목표의 기록은 지운다. 방법이 바뀐 목표(재기 ↔ 더하기)는 새 이름표를 받고, 그 기록도 뜻이 달라져 지운다.
 * - 정한 것이 바뀌면 모두 닿았는지로 칸 달성을 다시 정한다. 다른 유형에서 처음 올 때 이미 달성한 칸은 달성 그대로.
 */
export function targetsConfig(a: Action, targets: Target[] | undefined, was: ActionKind): Pick<Action, 'targets' | 'tlog' | 'done'> {
  if (!targets) return { targets: a.targets, tlog: a.tlog, done: a.done };
  const prev = new Map((a.targets ?? []).map((t) => [t.id, t]));
  // 방법이 바뀐 목표는 이름표도 바꾼다 — 그대로 두면 다른 기기가 예전 방법으로 적은 값이 맞춘 뒤에 새 방법의 값으로 읽힌다
  // (잰 값 70이 더한 수 70으로). 새 이름표에는 적은 값이 없으므로 예전 기록은 아래에서 함께 빠진다
  const used = new Set([...prev.keys(), ...Object.keys(a.tlog ?? {}), ...targets.map((t) => t.id)]);
  let list = targets.map((t) => {
    const old = prev.get(t.id);
    // 여덟 자 이름표는 붙은 방법을 스스로 담고 있다 — 아직 저장한 적 없는 목표의 방법을 바꾼 것도 여기서 걸린다
    const was = modeOfId(t.id) ?? old?.mode;
    if (!was || was === t.mode) return t;
    const id = methodId(t.id, t.mode, used);
    used.add(id);
    return { ...t, id };
  });
  const tlog: Tlog = {};
  for (const t of list) {
    const days = own(a.tlog, t.id);
    if (days && prev.get(t.id)?.mode === t.mode) tlog[t.id] = days;
  }
  if (was === 'count' && (a.count ?? 0) > 0) {
    const goal = cleanNum(a.goal, 0.01);
    const heir = list.find((t) => t.mode === 'sum' && !tlog[t.id] && t.goal === goal && (t.unit ?? '') === cleanUnit(a.unit));
    if (heir) {
      const logged = Object.fromEntries(Object.entries(a.log ?? {}).filter(([, n]) => n > 0));
      const count = a.count ?? 0;
      // 쌓기에서 줄인 수는 그날 더한 수에서만 빠진다(kinds.addCount) — 앞선 날에 더한 수의 합이 지금까지의 수보다 클 수 있다.
      // 넘치는 만큼을 가까운 날부터 덜어 내, 바꾼 뒤에도 쌓기가 보이던 수 그대로 보이게 한다(더하는 목표에서 뺄 때와 같은 차례 — addTarget)
      let over = round2(Object.values(logged).reduce((s, n) => s + n, 0) - count);
      for (const d of Object.keys(logged).sort().reverse()) {
        if (over <= 0) break;
        const cut = Math.min(logged[d], over);
        over = round2(over - cut);
        const rest = round2(logged[d] - cut);
        if (rest > 0) logged[d] = rest;
        else delete logged[d];
      }
      const sum = round2(Object.values(logged).reduce((s, n) => s + n, 0));
      const base = round2(Math.max(0, count - sum));
      if (Object.keys(logged).length > 0) tlog[heir.id] = logged;
      list = list.map((t) => (t === heir ? { ...t, ...(base > 0 ? { base } : {}) } : t));
    }
  }
  const next = { targets: list, ...(Object.keys(tlog).length > 0 ? { tlog } : { tlog: undefined }) };
  const all = targetsInfo(next).all;
  const done = was === 'target' ? (sameTargets(a.targets, list) ? a.done : all) : was === 'count' ? all : a.done || all;
  return { ...next, done };
}

// ── 말 ──────────────────────────────────────────────────────────────────────

/** 목표 한 마디 — '9% 미만' · '31kg 이상' · '24권' · '하기' */
export function targetGoalText(t: Target, l?: Lang): string {
  const k = msg(l).kinds;
  if (t.mode === 'check') return k.targetCheck;
  const amount = k.amount({ n: t.goal, unit: t.unit ?? '' });
  return t.mode === 'sum' ? amount : k.targetGoal({ amount, op: t.op ?? 'ge' });
}

/** 지금 값 한 마디 — '12.5%' · '3/24권' · 아직이면 '' */
export function targetNowText(x: TargetInfo, l?: Lang): string {
  const k = msg(l).kinds;
  if (x.t.mode === 'check') return x.met ? k.targetMet : '';
  if (x.cur === undefined) return '';
  return x.t.mode === 'sum' ? k.countText({ count: x.cur, total: x.t.goal, unit: x.t.unit ?? '' }) : k.amount({ n: x.cur, unit: x.t.unit ?? '' });
}

/** 지금 값을 소리로 — '체지방 12.5%, 목표 9% 미만' */
export function targetSpeech(x: TargetInfo, l?: Lang): string {
  const k = msg(l).kinds;
  const goal = targetGoalText(x.t, l);
  if (x.t.mode === 'check') return [x.t.name, x.met ? k.targetMet : k.targetNotYet].filter(Boolean).join(' ');
  if (x.t.mode === 'sum') return [x.t.name, k.countSpeech({ count: x.cur ?? 0, total: x.t.goal, unit: x.t.unit ?? '' })].filter(Boolean).join(' ');
  return k.targetSay({ name: x.t.name, now: x.cur === undefined ? '' : k.amount({ n: x.cur, unit: x.t.unit ?? '' }), goal });
}

/** 목표치 칸의 한 줄(kinds.kindLine) */
export function targetsLine(info: TargetsInfo, l?: Lang): { short: string; long: string; plan: string; planSpeech: string; speech: string } {
  const k = msg(l).kinds;
  const sep = msg(l).core.dot;
  const plan = info.total === 1 ? k.targetPlan({ goal: targetGoalText(info.items[0].t, l) }) : k.targetsN({ n: info.total });
  const planSpeech = plan;
  if (info.total === 0) return { short: k.labelTarget, long: k.labelTarget, plan: k.labelTarget, planSpeech: k.labelTarget, speech: k.labelTarget };
  const speech = info.items.map((x) => targetSpeech(x, l)).join(msg(l).core.listSep);
  const said = info.items.map((x) => ({ x, now: targetNowText(x, l) })).filter((p) => p.now);
  if (info.total === 1) {
    const now = said[0]?.now ?? '';
    // 더하는 목표는 '3/24권'에 목표가 이미 있다
    const long = !now ? plan : info.items[0].t.mode === 'level' ? k.targetNow({ now, goal: targetGoalText(info.items[0].t, l) }) : now;
    return { short: now || plan, long, plan, planSpeech, speech };
  }
  const short = k.targetsMet({ met: info.met, total: info.total });
  const long = said.length === 0 ? plan : said.map(({ x, now }) => [x.t.name, now].filter(Boolean).join(' ')).join(sep);
  return { short, long, plan, planSpeech, speech };
}
