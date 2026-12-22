// '오늘 해 볼 것' — 적어 두었지만 저절로는 '오늘'에 오지 않는 칸을 하루에 몇 개 골라 권한다
// (RN 의존 없는 순수 모듈 — 단위 테스트 대상, tests/todayTry.test.js).
//
// 저절로 담기는 것은 습관(정한 날)과 마감이 사흘 안으로 다가온 한 번뿐이다(routine.autoToday).
// 마감 없는 한 번, 마감이 먼 한 번, 쌓기는 '실천에서 더 고르기'를 열어 고르지 않으면 눈앞에 오지 않는다.
// 여기서는 그런 칸을 많아야 셋 고른다 — 권하기만 하고, 오늘 목록에 담는 것은 사람이 누를 때다.
//
// 고르는 법
// - 후보: 글이 있고 · 달성하지 않았고 · 오늘 목록에 없는 칸 가운데
//   마감 없는 한 번(noDue) · 마감이 사흘보다 먼 한 번(later) · 목표에 못 미친 쌓기(count). 습관과 마음가짐은 권하지 않는다.
// - 영역마다 하나. 오늘 목록에 아무것도 없는 영역이 먼저, 그 안에서는 지난 7일 기록이 적은 영역이 먼저.
// - noDue · count가 later보다 먼저. later는 마감이 가까운 것부터.
// - 쌓기끼리는 손댄 지 오래된 것이 먼저.
// - 같은 날에는 같은 답이고 날이 바뀌면 차례가 돈다 — 차례는 날짜에서 셈한다(무작위도 저장도 없다).
// - 오늘 남은 줄이 많을수록 덜 권한다(여섯 줄부터는 권하지 않는다). 다 한 날(하루 마감)에도 권하지 않는다.
import type { Action, MandaratDoc } from '../types';
import { DUE_SOON, dayNum, daysBetween, kindOf, todayItems, ymd } from './routine';
import { addDays, cleanNum, countInfo, countSpeech, countText } from './kinds';
import { targetsInfo, targetsLine } from './targets';
import { msg, type Lang } from '../i18n';

/** 권하는 까닭 — 마감 없는 한 번 · 쌓기 · 마감이 먼 한 번 */
export type TryWhy = 'noDue' | 'count' | 'target' | 'later';

export interface TodayTry {
  ti: number;
  ai: number;
  /** `${ti}-${ai}` — 오늘 목록에 담을 때 쓰는 열쇠 */
  key: string;
  why: TryWhy;
}

type Doc = Pick<MandaratDoc, 'themes' | 'dayLog' | 'todayKeys' | 'todayExtra'>;

/** 한 번에 권하는 수 */
export const TRY_MAX = 3;
/** 오늘 남은 줄이 이만큼이면 더 권하지 않는다 */
export const TRY_FULL = 6;
/** 영역의 요즘 움직임을 보는 날 수(오늘 포함) */
export const TRY_DAYS = 7;

/**
 * 오늘 화면의 자리(pt) — 목록 아래 구역 머리까지 · 빈 목록에서 줄들 아래 '실천에서 더 고르기'까지 · 줄 끝 +의 크기.
 * wrapScale · wrapLines: 글자를 이만큼 키우면 제목을 한 줄에 묶지 않는다(오늘 줄 TodayRow와 같은 값).
 */
export const TRY_SPACE = { top: 24, moreTop: 6, plus: 16, wrapScale: 1.35, wrapLines: 3 } as const;

/** 영역 수 — 차례를 도는 한 바퀴 */
const AREAS = 8;
/** 날마다 첫 영역이 이만큼 옮겨 간다 — 셋을 권하니 셋씩(8과 서로소라 여덟 날에 모든 영역이 한 번씩 첫 자리) */
const AREA_STRIDE = 3;
/**
 * 영역이 한 바퀴 돌 때마다 영역 안의 차례가 이만큼 옮겨 간다 — 한 영역의 칸은 많아야 여덟이고 11은 2~8과 서로소라,
 * 영역이 같은 박자(여덟 날 가운데 같은 날)로만 나와도 그 영역의 모든 칸이 차례를 얻는다.
 */
const RING_STRIDE = 11;

const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * 이 칸을 권할 수 있는 까닭 — 권할 칸이 아니면 null.
 * (오늘 목록에 이미 있는지는 따로 본다 — todayTry · tryLeft)
 */
export function tryWhy(a: Action | undefined, todayKey: string): TryWhy | null {
  if (!a || !a.text.trim() || a.done) return null;
  const kind = kindOf(a);
  if (kind === 'count') return countInfo(a).reached ? null : 'count';
  if (kind === 'target') return targetsInfo(a).all ? null : 'target';
  if (kind !== 'once') return null;
  if (!a.due) return 'noDue';
  return daysBetween(todayKey, a.due) > DUE_SOON ? 'later' : null;
}

/**
 * 오늘 권할 수 있는 수 — 오늘 남은 줄이 셋까지면 max, 넷이면 하나 덜, … 여섯부터 0.
 * 오늘 할 일을 다 한 날(하루 마감)은 0, 오늘 목록이 비어 있으면 max.
 */
export function tryRoom(doc: Doc, today: Date, max = TRY_MAX): number {
  const items = todayItems(doc, today);
  const total = items.length + doc.todayExtra.length;
  const open = items.filter((it) => !it.done).length + doc.todayExtra.filter((x) => !x.done).length;
  if (total > 0 && open === 0) return 0;
  return Math.max(0, Math.min(Math.floor(max), TRY_FULL - open));
}

/** 영역별 지난 TRY_DAYS일(오늘 포함)의 기록 수 — 실천 체크와 직접 적은 할 일 모두 */
function areaActivity(dayLog: Doc['dayLog'], todayKey: string): number[] {
  const out = Array.from({ length: AREAS }, () => 0);
  for (let i = 0; i < TRY_DAYS; i++) {
    for (const k of dayLog[addDays(todayKey, -i)] ?? []) {
      const ti = Number.parseInt(k, 10);
      if (ti >= 0 && ti < AREAS) out[ti] += 1;
    }
  }
  return out;
}

/** 쌓기에 마지막으로 더한 날 'YYYY-MM-DD' — 더한 적이 없으면 ''(가장 오래된 것으로 친다) */
function lastAdded(a: Action, todayKey: string): string {
  if (kindOf(a) === 'target') return targetsInfo(a, undefined, todayKey).last;
  let last = '';
  for (const [day, v] of Object.entries(a.log ?? {})) {
    if (day <= todayKey && day > last && (cleanNum(v) ?? 0) > 0) last = day;
  }
  return last;
}

interface Cand {
  pick: TodayTry;
  /** 쌓기: 마지막으로 더한 날 · 마감이 먼 한 번: 마감일 · 그 밖: '' */
  at: string;
}

interface AreaPick extends Cand {
  /** 이 영역에 오늘 할 일이 있다(1) · 없다(0) */
  busy: number;
  /** 이 영역의 지난 7일 기록 수 */
  active: number;
  /** 오늘 이 영역의 차례(작을수록 먼저) */
  turn: number;
}

/**
 * 오늘 권할 칸 — 많아야 max개, 영역마다 하나.
 * 같은 문서 · 같은 날이면 늘 같은 답이다(하루 안의 시각은 보지 않는다).
 */
export function todayTry(doc: Doc, today: Date, max = TRY_MAX): TodayTry[] {
  const room = tryRoom(doc, today, max);
  if (room <= 0) return [];
  const tk = ymd(today);
  const items = todayItems(doc, today);
  const listed = new Set(items.map((it) => it.key));
  const busy = new Set<number>([...items.map((it) => it.ti), ...doc.todayExtra.map((x) => x.ti)]);
  const active = areaActivity(doc.dayLog, tk);
  // 날짜에서 셈한 차례 — 여덟 날이 한 바퀴(phase), 바퀴 수(lap)
  const day = dayNum(tk);
  const phase = mod(day, AREAS);
  const lap = Math.floor(day / AREAS);

  const now: AreaPick[] = [];
  const later: AreaPick[] = [];
  for (let ti = 0; ti < Math.min(AREAS, doc.themes.length); ti++) {
    const counts: Cand[] = [];
    const open: Cand[] = [];
    let far: Cand | null = null;
    const actions = doc.themes[ti].actions;
    for (let ai = 0; ai < actions.length; ai++) {
      const a = actions[ai];
      const key = `${ti}-${ai}`;
      if (listed.has(key)) continue;
      const why = tryWhy(a, tk);
      if (!why) continue;
      const pick: TodayTry = { ti, ai, key, why };
      if (why === 'count' || why === 'target') counts.push({ pick, at: lastAdded(a, tk) });
      else if (why === 'noDue') open.push({ pick, at: '' });
      else if (a.due && (!far || a.due < far.at)) far = { pick, at: a.due };
    }
    const area = { busy: busy.has(ti) ? 1 : 0, active: active[ti] ?? 0, turn: mod(ti - AREA_STRIDE * phase, AREAS) };
    // 영역 안의 차례 — 쌓기(손댄 지 오래된 것부터) 다음에 마감 없는 한 번(칸 순서). 날마다 한 칸씩 돈다
    counts.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : x.pick.ai - y.pick.ai));
    const ring = [...counts, ...open];
    if (ring.length > 0) now.push({ ...ring[mod(phase + RING_STRIDE * lap, ring.length)], ...area });
    else if (far) later.push({ ...far, ...area });
  }

  const byArea = (x: AreaPick, y: AreaPick) => x.busy - y.busy || x.active - y.active;
  now.sort((x, y) => {
    const area = byArea(x, y);
    if (area) return area;
    // 같은 처지의 영역끼리는 쌓기가 먼저(손댄 지 오래된 것부터) — 쌓기는 담아도 그날 하루만 목록에 있어 다시 권해야 한다
    const xc = x.pick.why === 'count' || x.pick.why === 'target';
    const yc = y.pick.why === 'count' || y.pick.why === 'target';
    if (xc !== yc) return xc ? -1 : 1;
    if (xc && x.at !== y.at) return x.at < y.at ? -1 : 1;
    return x.turn - y.turn;
  });
  later.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : byArea(x, y) || x.turn - y.turn));
  return [...now, ...later].slice(0, room).map((c) => c.pick);
}

/**
 * 권해 둔 칸 가운데 아직 권할 수 있는 것 — 오늘 목록에 담겼거나 · 달성했거나 · 지웠거나 · 습관으로 바꾼 칸은 빠진다.
 * 빈자리를 다른 칸으로 채우지 않는다(화면에 있는 동안 줄이 손가락 밑에서 바뀌지 않게). 까닭이 바뀐 칸은 새 까닭으로.
 */
export function tryLeft(doc: Doc, today: Date, picks: readonly TodayTry[]): TodayTry[] {
  if (picks.length === 0) return [];
  const tk = ymd(today);
  const listed = new Set(todayItems(doc, today).map((it) => it.key));
  return picks.flatMap((p) => {
    if (listed.has(p.key)) return [];
    const why = tryWhy(doc.themes[p.ti]?.actions[p.ai], tk);
    if (!why) return [];
    return [why === p.why ? p : { ...p, why }];
  });
}

/** 'YYYY-MM-DD' → 그날 0시 */
function keyDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * 줄의 정보 — '쌓기 7/12권' · '한 번' · '한 번 · 11월 28일까지'(해가 다르면 해까지).
 * speech는 소리로 읽을 말('쌓기, 12권 중 7권' — '7/12권'은 날짜로 읽힌다).
 */
export function tryMeta(doc: Pick<MandaratDoc, 'themes'>, pick: TodayTry, today: Date, l?: Lang): { text: string; speech: string } {
  const m = msg(l);
  const a = doc.themes[pick.ti]?.actions[pick.ai];
  const once = m.kinds.labelOnce;
  if (a && pick.why === 'count' && kindOf(a) === 'count') {
    const c = countInfo(a);
    return { text: `${m.kinds.labelCount} ${countText(c, l)}`, speech: `${m.kinds.labelCount}${m.core.listSep}${countSpeech(c, l)}` };
  }
  if (a && pick.why === 'target' && kindOf(a) === 'target') {
    const line = targetsLine(targetsInfo(a), l);
    // 목표가 하나면 계획에 유형 이름이 이미 있다('목표 9% 미만')
    return { text: line.long, speech: line.speech };
  }
  if (a?.due && pick.why === 'later') {
    const d = keyDate(a.due);
    const by = m.today.tryBy({ d, y: d.getFullYear() === today.getFullYear() ? 0 : d.getFullYear() });
    return { text: `${once}${m.core.dot}${by}`, speech: `${once}${m.core.listSep}${by}` };
  }
  return { text: once, speech: once };
}
