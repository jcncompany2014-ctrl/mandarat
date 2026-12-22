// 만다라트 탭의 쓰기 안내 — 64칸을 다 쓸 때까지 지도 아래에서 다음 빈칸을 가리킨다.
// 여기는 셈과 고르기만(React · RN에 기대지 않는다 — tests/chartCoach.test.js). 그리는 곳은 src/components/plan/ChartCoach.tsx.
// 권하는 실천 · 채울 칸은 모두 src/lib/plan.ts에서 온다: 이름을 모르는 영역에는 아무것도 권하지 않는다.
import type { Lang } from '../i18n';
import type { MandaratDoc } from '../types';
import { GUIDE_FILL_TARGET } from './pick';
import { fillAreaPlan, fillChartPlan, planFor, type PlanCell, type PlanSuggestion } from './plan';

type Chart = Pick<MandaratDoc, 'themes'>;

/** 표의 실천 칸 수 */
export const CHART_CELLS = 64;
/** 안내에 보이는 권하는 실천 — 세 줄 */
export const COACH_PICKS = 3;
/** '빈칸 n개 한 번에 채우기'는 두 칸부터(한 칸은 권하는 줄 하나를 누르는 것과 같다) */
export const FILL_AREA_MIN = 2;
/** '남은 빈칸 모두 채우기'는 여덟 칸부터 */
export const FILL_ALL_MIN = 8;
/** 미리 보기에서 영역마다 보이는 줄 수 */
export const PREVIEW_LINES = 2;

export interface ChartCounts {
  /** 글이 적힌 칸 */
  written: number;
  /** 아직 빈칸 */
  blanks: number;
  /** 달성한 칸 */
  done: number;
}

/** 쓴 칸 · 빈칸 · 달성한 칸 */
export function chartCounts(doc: Chart): ChartCounts {
  let written = 0;
  let done = 0;
  let cells = 0;
  for (const t of doc.themes) {
    for (const a of t.actions) {
      cells++;
      if (a.text.trim()) written++;
      if (a.done) done++;
    }
  }
  return { written, blanks: cells - written, done };
}

/**
 * 지도 위 줄의 오른쪽 — 빈칸이 있는 동안은 '쓴 칸 8/64'(달성한 칸이 생기면 '· 달성 6칸'이 붙는다),
 * 64칸을 다 쓰면 '달성 24/64칸'.
 */
export type ChartFolio =
  | { kind: 'written'; written: number; done: number }
  | { kind: 'done'; done: number };

export function chartFolio(c: Pick<ChartCounts, 'written' | 'blanks' | 'done'>): ChartFolio {
  return c.blanks > 0 ? { kind: 'written', written: c.written, done: c.done } : { kind: 'done', done: c.done };
}

/**
 * 안내의 모습 —
 * 'first': 쓴 칸이 8칸 전(처음 화면 — 늘 펼쳐 둔다) ·
 * 'fold': 그 뒤 빈칸이 있는 동안(접힌 한 줄, 누르면 그 자리에서 펼친다) ·
 * 'none': 64칸을 다 썼다(안내가 없다).
 */
export type CoachMode = 'first' | 'fold' | 'none';

export interface CoachView extends ChartCounts {
  mode: CoachMode;
  /** 안내가 가리키는 칸 — 빈칸이 있는 첫 영역의 첫 빈칸. 다 쓴 표는 -1 */
  ti: number;
  ai: number;
}

/** 안내가 가리키는 칸 — 빈칸이 있는 첫 영역(영역 차례대로)의 첫 빈칸. 다 쓴 표는 null */
export function coachTarget(doc: Chart): { ti: number; ai: number } | null {
  for (let ti = 0; ti < doc.themes.length; ti++) {
    const ai = doc.themes[ti].actions.findIndex((a) => !a.text.trim());
    if (ai >= 0) return { ti, ai };
  }
  return null;
}

export function coachView(doc: Chart): CoachView {
  const counts = chartCounts(doc);
  const at = coachTarget(doc);
  if (!at) return { ...counts, mode: 'none', ti: -1, ai: -1 };
  return { ...counts, mode: counts.written < GUIDE_FILL_TARGET ? 'first' : 'fold', ...at };
}

/**
 * 안내가 펼쳐져 있는가 — 처음 화면은 늘, 그 뒤는 주인이 펼쳐 둔 영역(openTi)을 가리키는 동안.
 * 그 영역의 여덟 칸을 다 쓰면 안내는 다음 영역을 가리키고, 펼쳐 둔 영역과 달라져 저절로 접힌다.
 */
export function coachIsOpen(view: Pick<CoachView, 'mode' | 'ti'>, openTi: number | null): boolean {
  return view.mode === 'first' || (view.mode === 'fold' && openTi === view.ti);
}

export interface CoachOffer {
  /** 권하는 실천 — 세 줄까지. 이름을 모르는 영역은 [] */
  picks: PlanSuggestion[];
  /** '빈칸 n개 한 번에 채우기'가 적을 칸 — 두 칸이 안 되면 [](권하지 않는다) */
  area: PlanCell[];
  /** '남은 빈칸 모두 채우기'가 적을 칸 — 여덟 칸이 안 되거나, 이 영역을 채우는 것과 같으면 [] */
  all: PlanCell[];
}

/** 영역 ti를 가리키는 안내가 내놓는 것 */
export function coachOffer(doc: Chart, ti: number, l?: Lang, today?: Date): CoachOffer {
  const picks = planFor(doc, ti, l, today).slice(0, COACH_PICKS);
  const areaCells = fillAreaPlan(doc, ti, l, today);
  const allCells = fillChartPlan(doc, l, today);
  const area = areaCells.length >= FILL_AREA_MIN ? areaCells : [];
  const all = allCells.length >= FILL_ALL_MIN && allCells.length > areaCells.length ? allCells : [];
  return { picks, area, all };
}

export interface FillPreviewRow {
  ti: number;
  /** 이 영역에 적을 칸 수 */
  count: number;
  /** 먼저 적을 두 줄 */
  lines: string[];
  /** 그 두 줄 밖에 더 적을 수 */
  more: number;
}

export interface FillPreview {
  /** 적을 것이 있는 영역 — 영역 차례대로 */
  rows: FillPreviewRow[];
  /** 직접 쓸 영역 — 빈칸이 있는데 적을 것이 없는 영역(이름을 모르는 영역 · 권할 것이 떨어진 영역) */
  own: number[];
  /** 적을 칸의 수 */
  total: number;
}

/** '남은 빈칸 모두 채우기'의 미리 보기 — 영역마다 몇 칸, 먼저 적을 두 줄. 적을 것이 없는 영역은 따로 */
export function fillPreview(doc: Chart, cells: readonly PlanCell[]): FillPreview {
  const by = new Map<number, PlanCell[]>();
  for (const c of cells) {
    const list = by.get(c.ti);
    if (list) list.push(c);
    else by.set(c.ti, [c]);
  }
  const rows: FillPreviewRow[] = [];
  const own: number[] = [];
  doc.themes.forEach((t, ti) => {
    const list = by.get(ti);
    if (list?.length) {
      rows.push({ ti, count: list.length, lines: list.slice(0, PREVIEW_LINES).map((c) => c.text), more: Math.max(0, list.length - PREVIEW_LINES) });
    } else if (t.actions.some((a) => !a.text.trim())) {
      own.push(ti);
    }
  });
  return { rows, own, total: cells.length };
}

// ── 안내가 기억하는 것 ───────────────────────────────────────────────────────

/**
 * 펼쳐 둔 영역 — 앱이 켜져 있는 동안만(탭을 오가도 그대로, 다시 켜면 접혀 있다 — 지도가 화면의 주인이다).
 * 저장하지 않는다.
 */
export const coachMemory: { openTi: number | null } = { openTi: null };

const listeners = new Set<() => void>();

/** 안내를 여닫을 때 불린다(열려 있는 만다라트 탭이 듣는다) — 돌려받은 함수로 그만 듣는다 */
export function onCoachChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** 안내를 영역 ti에 펼친다(null이면 접는다) — 알림의 '다음 영역 쓰기' · 홈의 '이어 쓰기'도 이것을 부른다 */
export function setCoachOpen(ti: number | null): void {
  coachMemory.openTi = ti;
  listeners.forEach((fn) => fn());
}

/** 테스트 전용 — 앱을 막 켠 상태로 */
export function resetCoachMemory(): void {
  coachMemory.openTi = null;
  listeners.clear();
}
