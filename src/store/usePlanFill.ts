import { useCallback } from 'react';
import { useMsg } from '../i18n/react';
import type { PlanCell } from '../lib/plan';
import { useActions } from './MandaratContext';
import { useSnapshotUndo } from './useSnapshotUndo';

/**
 * 예상한 실천으로 빈칸을 채우고 되돌리기 알림을 띄운다 — 만다라트 탭 · 영역 화면 · 편집 창이 함께 쓴다.
 * 한 번의 저장이라 '되돌리기' 한 번이면 채우기 전으로 돌아간다. 채운 칸의 수를 돌려준다(0이면 아무 일도 없다).
 */
export function usePlanFill() {
  const { getDoc, fillCells } = useActions();
  const undoable = useSnapshotUndo();
  const m = useMsg();
  return useCallback(
    (cells: readonly PlanCell[]): number => {
      const doc = getDoc();
      const open = cells.filter((c) => !doc.themes[c.ti]?.actions[c.ai]?.text.trim());
      if (open.length === 0) return 0;
      fillCells(open);
      undoable(m.chart.planFilled({ n: open.length }), doc);
      return open.length;
    },
    [getDoc, fillCells, undoable, m],
  );
}
