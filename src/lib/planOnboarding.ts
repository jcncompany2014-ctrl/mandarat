// 처음 화면의 미리보기에 놓을 여덟 영역 — 고른 템플릿, 목표 글에 맞는 묶음(src/lib/plan.ts), 기본 영역 가운데 하나.
// 고른 템플릿이 늘 먼저다. 목표에 맞는 영역은 권하기만 한다: '기본 영역으로' 돌려놓을 수 있고,
// 돌려놓은 선택은 목표가 다른 묶음에 맞게 바뀔 때까지 남는다. React Native에 기대지 않는다(tests/planOnboarding.test.js).
import { lang as appLang, type Lang } from '../i18n';
import type { PackId } from '../data/plan/types';
import { packAreas, predictedPack } from './plan';

/** 목표 글에 맞는 묶음 — 기본 여덟 영역(balance)은 뺀다 */
export type GoalPack = Exclude<PackId, 'balance'>;

/** 타자가 이만큼 멈춘 뒤에 목표에 맞는 영역을 바꾼다(ms) — 적는 동안 미리보기가 깜빡이지 않게 */
export const GOAL_STILL_MS = 400;

/**
 * 기본 영역으로 돌려놓은 선택이 남는가 — 목표가 다른 묶음에 맞게 바뀌면 잊고(그 묶음을 다시 권한다),
 * 맞는 묶음이 없어진 것만으로는 잊지 않는다(같은 목표를 다시 적으면 돌려놓은 그대로).
 */
export function keptDecline(declined: GoalPack | null, pack: GoalPack | null): GoalPack | null {
  return pack && pack !== declined ? null : declined;
}

/** 이 목표로 시작할 때 영역을 가져올 묶음 — 목표에 맞고, 기본 영역으로 돌려놓지 않은 묶음. 없으면 null(기본 영역) */
export function goalPack(goal: string, declined: GoalPack | null): GoalPack | null {
  const pack = predictedPack(goal);
  return pack && pack !== declined ? pack : null;
}

export interface GoalAreas {
  /** 여덟 영역이 온 곳 — 고른 템플릿 · 목표에 맞는 묶음 · 기본 영역 */
  from: 'template' | 'goal' | 'default';
  /** 목표 글에 맞는 묶음 — 템플릿을 골랐거나 기본 영역으로 돌려놓았어도 그대로 알려 준다 */
  pack: GoalPack | null;
  /** 미리보기에 적을 여덟 이름 — 지도의 자리 차례대로 */
  names: string[];
  /** 영역을 바꾸는 글 링크 — 'default': 기본 영역으로, 'goal': 목표에 맞는 영역으로. 바꿀 것이 없으면 null */
  swap: 'default' | 'goal' | null;
  /** 미리보기를 가르는 이름 — 바뀌면 영역 이름이 새로 나타나고, 화면 읽기로 한 번 알린다 */
  key: string;
}

/**
 * 미리보기의 여덟 영역.
 * - 템플릿을 골랐으면 그 영역(목표가 무엇이든, 바꾸는 링크 없음 — 템플릿의 '되돌리기'가 따로 있다)
 * - 목표가 묶음에 맞으면 그 묶음의 영역 + '기본 영역으로'
 * - 그 묶음을 돌려놓았으면 기본 영역 + '목표에 맞는 영역으로'
 * - 맞는 묶음이 없으면 기본 영역
 */
export function goalAreas(
  input: {
    /** 목표 글 — 화면은 타자가 멈춘 뒤의 글을 넘긴다 */
    goal: string;
    template: { id: string; areas: readonly string[] } | null;
    /** 기본 영역으로 돌려놓은 묶음 */
    declined: GoalPack | null;
    /** 기본 여덟 영역(지금 문서의 영역 이름) */
    defaults: readonly string[];
  },
  l: Lang = appLang(),
): GoalAreas {
  const pack = predictedPack(input.goal);
  if (input.template) {
    return { from: 'template', pack, names: [...input.template.areas], swap: null, key: `template:${input.template.id}` };
  }
  if (pack && pack !== input.declined) {
    return { from: 'goal', pack, names: packAreas(pack, l).map((a) => a.name), swap: 'default', key: `goal:${pack}` };
  }
  return { from: 'default', pack, names: [...input.defaults], swap: pack ? 'goal' : null, key: 'default' };
}
