// 숫자와 단위 다듬기 — 쌓기(kinds)와 목표치(targets)가 함께 쓴다(서로 불러오지 않게 따로 둔다). RN 의존 없음.
import { MONEY_SPACE } from '../i18n/ko/kindSuggest.data';

export const MAX_NUM = 1_000_000_000;

/** 소수 둘째 자리까지 — 0.1 + 0.2 같은 부동소수 찌꺼기를 남기지 않는다 */
export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** 저장본·입력 숫자 검증: 유한한 수를 범위 안으로(벗어나면 undefined) */
export function cleanNum(v: unknown, min = 0, max = MAX_NUM): number | undefined {
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined;
  const n = round2(v) + 0; // -0 → 0 (JSON을 거쳐도 같은 값이 되게)
  return n >= min && n <= max ? n : undefined;
}

/**
 * 입력 글자 → 숫자. 쉼표·공백은 무시한다('1,000' → 1000).
 * 숫자 키패드로 치다 만 꼴도 받는다('.5' → 0.5, '7.' → 7). 숫자가 아니면('1..5' · '7권' · '-3') undefined
 */
export function parseNum(text: string): number | undefined {
  const t = text.replace(/[,\s]/g, '');
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(t)) return undefined;
  return round2(Number(t));
}

/** 잰 값 — parseNum과 같되 음수도 받는다('-3' · '−2.5': 기온 · 디옵터 · 수익률). 쓸 수 없는 크기면 undefined */
export function parseReading(text: string): number | undefined {
  const t = text.trim();
  const minus = /^[-−]/.test(t);
  const n = parseNum(minus ? t.slice(1) : t);
  if (n === undefined || n > MAX_NUM) return undefined;
  return minus ? -n + 0 : n;
}

/** 단위 정리 — 앞뒤 공백, 8글자까지. '만원'은 읽기 쉽게 '만 원'으로 */
export function cleanUnit(v: unknown): string {
  if (typeof v !== 'string') return '';
  const t = v.trim();
  return (MONEY_SPACE.get(t) ?? t).slice(0, 8);
}
