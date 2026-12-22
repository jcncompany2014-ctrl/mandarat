// 목표치의 지난 값 그림 — 잰 값의 꺾은선과 목표선의 자리. RN 의존 없는 순수 모듈(그림은 ActionSheet의 TargetTrend).
import type { TargetPoint } from './targets';
import { daysBetween } from './routine';

/** 그림에 담는 값의 수 — 더 많으면 가까운 것부터 */
export const TREND_MAX = 30;

export interface TrendShape {
  /** 꺾은선 — 날짜 간격대로(사이가 뜬 날은 그만큼 멀다) */
  dots: { x: number; y: number }[];
  /** 목표선의 높이 */
  goalY: number;
  from: string;
  to: string;
}

/** 값이 둘보다 적으면 null(한 점은 그림이 아니다). pad: 점이 가장자리에 잘리지 않게 두는 여유 */
export function trendShape(points: readonly TargetPoint[], goal: number, width: number, height: number, pad: number): TrendShape | null {
  const list = points.slice(-TREND_MAX);
  if (list.length < 2 || !(width > pad * 2) || !(height > pad * 2)) return null;
  const from = list[0].day;
  const to = list[list.length - 1].day;
  const days = Math.max(1, daysBetween(from, to));
  const values = [goal, ...list.map((p) => p.value)];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const x = (day: string) => pad + (daysBetween(from, day) / days) * (width - pad * 2);
  // 모든 값이 목표와 같으면 가운데에 곧게
  const y = (v: number) => (hi === lo ? height / 2 : pad + ((hi - v) / span) * (height - pad * 2));
  return { dots: list.map((p) => ({ x: x(p.day), y: y(p.value) })), goalY: y(goal), from, to };
}
