// 영역 화면과 칸 편집 창이 권하는 실천(src/lib/plan.ts)을 내놓을 때의 순수 도우미 —
// 줄 아래 한 줄('주 3회 습관' · '한 번 · 10월 21일까지'), 구역에 보일 줄, 편집 창의 고르기 줄과 그 설정.
// 권하는 실천의 설정은 정해져 있다 — 글에서 유형을 다시 알아보지 않는다(유형 알아보기를 부르지 않는다).
// React Native에 기대지 않는다(tests/planArea.test.js).
import { lang as appLang, msg, type Lang } from '../i18n';
import { areaGroup, fillAreaPlan, planFor, type PlanCell, type PlanSuggestion } from './plan';
import type { KindConfig } from './kinds';
import { normalizeDays, normalizePerWeek } from './routine';
import type { MandaratDoc } from '../types';

/** 처음에 보이는 줄 수 — 나머지는 '더 보기'. 편집 창의 고르기 줄도 이만큼 */
export const PLAN_ROWS = 3;
/** '빈칸 n개 한 번에 채우기'를 내놓는 가장 적은 칸 수 — 한 칸이면 줄의 +와 같은 일이다 */
export const PLAN_FILL_MIN = 2;

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

/** 'YYYY-MM-DD' → 그날 0시(꼴이 아니면 null) */
function keyDate(key: string | undefined): Date | null {
  const m = key ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(key) : null;
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/**
 * 권하는 실천이 칸에서 무엇이 되는지 한 줄 — '주 3회 습관' · '토요일 습관' · '300km 쌓기' · '마음가짐' · '한 번 · 10월 21일까지'.
 * 유형 제안의 이름(kinds.suggest*: 권하는 글을 적은 뒤의 '…으로 담았어요'와 편집 창의 '…로 바꿀까요?'가 쓰는 말)을 그대로 쓴다.
 * 한 번 하는 일은 유형 이름(kinds.labelOnce)에 마감 날짜를 잇는다 — 해가 다르면 해까지.
 * 보이는 말과 읽는 말이 같다(날짜는 '10월 21일'처럼 말로 적는다).
 */
export function planMeta(c: KindConfig, l: Lang = appLang(), today: Date = new Date()): string {
  const m = msg(l);
  const k = m.kinds;
  if (c.kind === 'once') {
    const d = keyDate(c.due);
    return m.chart.areaPlanMeta({ label: k.labelOnce, d, y: d && d.getFullYear() !== today.getFullYear() ? d.getFullYear() : 0 });
  }
  let label: string;
  if (c.kind === 'habit') {
    const days = normalizeDays(c.days);
    const pw = normalizePerWeek(c.perWeek);
    label = days.length === 0 && pw > 0 ? k.suggestPerWeek({ n: pw }) : k.suggestDays({ dows: days.length > 0 ? days : EVERY_DAY });
  } else if (c.kind === 'count') {
    label = k.suggestCount({ n: c.goal ?? 0, unit: c.unit ?? '' });
  } else {
    label = k.suggestMind;
  }
  return m.chart.areaPlanMeta({ label, d: null, y: 0 });
}

// ── 영역 화면의 구역 ─────────────────────────────────────────────────────────

/** 영역 화면에 내놓을 권하는 실천 */
export interface AreaPlan {
  /** 줄의 +가 적는 칸 — 이 영역의 첫 빈칸 */
  ai: number;
  /** 권할 실천 모두 — 표에 아직 없는 것, 권하는 차례대로 */
  all: PlanSuggestion[];
  /** 빈칸마다 하나씩 채울 때 적힐 칸들(칸 차례대로) — 권할 것이 모자라면 그만큼만 */
  fill: PlanCell[];
}

/**
 * 영역 ti에 내놓을 권하는 실천 — 빈칸이 없거나(다 적은 영역) 권할 것이 없으면 null.
 * 이름을 모르는 말로 바꾼 영역(areaGroup이 null)도 null이다 — 범용 글로 메우지 않는다.
 */
export function areaPlan(doc: Pick<MandaratDoc, 'themes'>, ti: number, l: Lang = appLang(), today: Date = new Date()): AreaPlan | null {
  const th = doc.themes[ti];
  if (!th) return null;
  const ai = th.actions.findIndex((a) => !a.text.trim());
  if (ai < 0) return null;
  const all = planFor(doc, ti, l, today);
  if (all.length === 0) return null;
  return { ai, all, fill: fillAreaPlan(doc, ti, l, today) };
}

/** 구역에 보일 줄 — 처음에는 셋(PLAN_ROWS), '더 보기'를 누르면(open) 모두. more는 아직 접혀 있는 줄 수 */
export function planRows<T>(all: readonly T[], open: boolean): { rows: T[]; more: number } {
  const rows = open ? [...all] : all.slice(0, PLAN_ROWS);
  return { rows, more: all.length - rows.length };
}

/** '빈칸 n개 한 번에 채우기'를 내놓는가 — 두 칸은 채울 수 있을 때만 */
export function offersFill(plan: Pick<AreaPlan, 'fill'>): boolean {
  return plan.fill.length >= PLAN_FILL_MIN;
}

// ── 칸 편집 창 ───────────────────────────────────────────────────────────────

/** 편집 창의 빈 칸 아래 고르기 줄 하나 */
export interface EditorHelp {
  key: string;
  text: string;
  /** 권하는 실천이면 그 칸이 무엇이 되는지(planMeta) — 글만 넣는 예시에는 없다 */
  meta?: string;
  /** 권하는 실천이면 그 설정 — 누르면 글과 함께 유형 고르기에 입힌다 */
  config?: KindConfig;
}

/**
 * 편집 창의 빈 칸 아래에 내놓을 권하는 실천(셋까지, 표에 이미 있는 글은 빠진다) — 설정과 그 한 줄을 함께.
 * 이름이 맞는 무리가 없는 영역은 null(편집 창이 이전처럼 영역 이름의 적는 예시를 보인다).
 * 무리는 있는데 남은 것이 없으면 [] — 범용 예시로 메우지 않는다.
 */
export function planHelp(doc: Pick<MandaratDoc, 'themes'>, ti: number, l: Lang = appLang(), today: Date = new Date()): EditorHelp[] | null {
  if (!areaGroup(doc, ti)) return null;
  return planFor(doc, ti, l, today).slice(0, PLAN_ROWS).map((s) => ({ key: s.id, text: s.text, meta: planMeta(s.config, l, today), config: s.config }));
}

/**
 * 편집 창의 설정(base: 유형 고르기 · 요일/횟수 · 숫자 칸 · 마감이 보는 값)에 권하는 실천의 설정을 입힌다 — 사람이 그렇게 고른 것과 같다.
 * 저장하면 한 번에 채우기(fillPlanCells)가 적는 칸과 같은 칸이 된다. 그 유형에 쓰이지 않는 값은 base 그대로(유형을 바꿔 보면 돌아온다).
 */
export function withPlanConfig(base: KindConfig, plan: KindConfig): KindConfig {
  if (plan.kind === 'habit') {
    const days = normalizeDays(plan.days);
    const pw = normalizePerWeek(plan.perWeek);
    // 편집 창은 요일이 비어 있으면 '횟수로'(주 N회)로 본다
    return days.length === 0 && pw > 0
      ? { ...base, kind: 'habit', days: [], perWeek: pw }
      : { ...base, kind: 'habit', days: days.length > 0 ? days : EVERY_DAY };
  }
  if (plan.kind === 'count') {
    return { ...base, kind: 'count', goal: plan.goal, unit: plan.unit ?? '', step: plan.step ?? 1, count: plan.count ?? 0 };
  }
  if (plan.kind === 'once') {
    const next: KindConfig = { ...base, kind: 'once' };
    if (plan.due) next.due = plan.due;
    else delete next.due;
    return next;
  }
  return { ...base, kind: 'mind' };
}

/**
 * 편집 창에서 권하는 실천을 고른 뒤 글이 어디에 있는가 — 유형을 무엇으로 정할지가 여기서 갈린다.
 * - 'none': 권하는 실천을 고르지 않았다 → 이전처럼 글에서 유형을 알아본다
 * - 'on': 고른 글 그대로 → 그 실천의 설정을 그대로 둔다(글에서 다시 알아보지 않는다)
 * - 'edited': 글을 고쳤다 → 이제 그 사람의 글이다. 이전처럼 글에서 알아본다
 * - 'cleared': 다 지웠다 → 고르기 전으로 돌아간다(권한 마감 · 숫자가 다른 글에 남지 않게)
 */
export type PlanPick = 'none' | 'on' | 'edited' | 'cleared';
export function planPick(picked: string | null | undefined, text: string): PlanPick {
  if (!picked) return 'none';
  if (picked === text) return 'on';
  return text.trim() ? 'edited' : 'cleared';
}
