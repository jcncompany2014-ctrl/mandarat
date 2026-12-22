import { useCallback } from 'react';
import { areaTitle } from '../../lib/areaPage';
import { nextCoachArea, showCoach } from '../../lib/chartCoach';
import { announce } from '../../lib/useReducedMotion';
import { useUIActions } from '../../navigation/ui';
import { showGridAt } from '../../screens/gridMemory';
import { useActions } from '../../store/MandaratContext';
import { useMsg } from '../../i18n/react';

/**
 * 영역의 여덟째 칸을 쓴 뒤의 알림 — 빈칸이 있는 다음 영역이 있으면 '다음 영역 쓰기'를 붙인다(목업 next/fill-toast.png).
 * 누르면 만다라트 탭의 지도로 가서 쓰기 안내를 그 영역에 펼친다(권하는 실천 · 직접 쓰기) — 열려 있는 시트가 있으면 내려간 뒤에.
 * 64칸을 다 썼으면 알림만 띄운다. 돌려주는 함수: (알림 글, 막 다 쓴 영역) → void. 칸 편집 창이 저장한 직후에 부른다.
 */
export function useNextAreaToast() {
  const m = useMsg();
  const { getDoc } = useActions();
  const { go, showToast, afterOverlays } = useUIActions();
  return useCallback(
    (message: string, doneTi: number) => {
      const ti = nextCoachArea(getDoc(), doneTi);
      if (ti < 0) {
        showToast(message);
        return;
      }
      showToast(message, {
        label: m.chart.nextAreaGo,
        onPress: () => afterOverlays(() => {
          const doc = getDoc();
          // 그 사이 그 영역도 다 썼다면 지금 빈칸이 있는 첫 영역으로
          const at = doc.themes[ti]?.actions.some((a) => !a.text.trim()) ? ti : nextCoachArea(doc, -1);
          showGridAt(null);
          if (at >= 0) {
            showCoach(at);
            announce(m.chart.startPrompt({ area: areaTitle(doc, at) }));
          }
          go('grid');
        }),
      }, { say: m.chart.nextAreaToastSay({ message }) });
    },
    [m, getDoc, go, showToast, afterOverlays],
  );
}
