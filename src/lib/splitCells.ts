// 한 칸에 적은 여러 실천을 빈칸에 나눠 적기 — '주 3회 헬스 + 하루 1만보'는 한 칸의 습관이 하나라 칸을 나눈다. RN 의존 없는 순수 모듈.
import type { Action, MandaratDoc } from '../types';
import type { KindConfig } from './kinds';
import { matchTargets, type KindPart } from './kindSuggest';
import { configCell } from './history';

export interface SplitCell {
  ai: number;
  text: string;
  cfg: KindConfig;
}

/**
 * 조각의 목표를 그 칸에 저장된 목표와 맞춘다 — 편집 창의 '바꾸기'와 같은 규칙(kindSuggest.matchTargets).
 * 조각은 저마다 t1부터 읽히므로, 그대로 입히면 이 칸에 남는 조각의 목표가 다른 목표의 이름표와 적은 값을 이어받는다.
 * 적은 값을 지우지 않고는 입힐 수 없으면 null.
 */
function fitted(a: Action, cfg: KindConfig): KindConfig | null {
  if (cfg.kind !== 'target') return cfg;
  const targets = matchTargets(a.targets, cfg.targets, a);
  return targets ? { ...cfg, targets } : null;
}

/**
 * 나눠 적을 자리 — 첫 조각은 이 칸, 나머지는 같은 영역의 빈칸에 차례(order: 칸 번호 차례)대로.
 * 빈칸이 모자라면 null(권하지 않는다 — 일부만 옮기면 적은 것이 사라진다). 조각의 목표를 그 칸에 입힐 수 없을 때도 null.
 */
export function splitCells(doc: Pick<MandaratDoc, 'themes'>, ti: number, ai: number, parts: readonly KindPart[] | undefined, order: readonly number[]): SplitCell[] | null {
  const actions = doc.themes[ti]?.actions;
  if (!actions || !parts || parts.length < 2) return null;
  const start = Math.max(0, order.indexOf(ai));
  const blanks = order.map((_, k) => order[(start + k) % order.length]).filter((j) => j !== ai && actions[j] && !actions[j].text.trim());
  if (blanks.length < parts.length - 1) return null;
  const cells: SplitCell[] = [];
  for (const [i, p] of parts.entries()) {
    const j = i === 0 ? ai : blanks[i - 1];
    const cfg = fitted(actions[j], p.cfg);
    if (!cfg) return null;
    cells.push({ ai: j, text: p.text, cfg });
  }
  return cells;
}

/** 나눠 적은 새 문서 — 글과 설정을 함께(편집 창이 칸마다 저장한 것과 같다) */
export function writeSplit<T extends Pick<MandaratDoc, 'themes' | 'dayLog'>>(doc: T, ti: number, cells: readonly SplitCell[], day: string, now: number): T {
  return cells.reduce<T>((d, c) => {
    const themes = d.themes.map((th, i) => (i === ti ? { ...th, actions: th.actions.map((x, j) => (j === c.ai ? { ...x, text: c.text } : x)) } : th));
    return configCell({ ...d, themes }, ti, c.ai, c.cfg, day, now);
  }, doc);
}
