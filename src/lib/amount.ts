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

/** 단위의 길이 한도 — 한글 · 가나 · 한자 8글자, 영문 · 숫자는 그 폭의 절반이라 16글자 */
export const UNIT_MAX = 8;

/** 폭이 넓은 글자(한글 · 가나 · 한자 · 전각)인가 — 단위의 길이를 폭으로 센다 */
const wideChar = (ch: string): boolean => {
  const c = ch.codePointAt(0) ?? 0;
  return c > 0x2e7f || (c >= 0x1100 && c <= 0x11ff);
};

/** 단위 입력 칸의 글자 수 한도 — 넓은 글자가 섞였으면 8, 영문 · 숫자만이면 16 */
export function unitMaxLength(v: string): number {
  return Array.from(v).some(wideChar) ? UNIT_MAX : UNIT_MAX * 2;
}

/**
 * 단위 정리 — 앞뒤 공백, 넓은 글자 8개의 폭까지(영문은 16글자). '만원'은 읽기 쉽게 '만 원'으로.
 * 글자 수로 8에서 자르면 영어 단위가 낱말 가운데서 끊겼다('followers' → 'follower', 'experiments' → 'experime').
 */
export function cleanUnit(v: unknown): string {
  if (typeof v !== 'string') return '';
  const t = v.trim();
  let width = 0;
  let out = '';
  for (const ch of MONEY_SPACE.get(t) ?? t) {
    width += wideChar(ch) ? 2 : 1;
    if (width > UNIT_MAX * 2) break;
    out += ch;
  }
  return out.trimEnd();
}
