import React, { memo, useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '../Icon';
import { Row, Section, hitFor } from '../kit';
import { PRETENDARD } from '../../theme/fonts';
import type { M } from '../../theme/usePalette';
import { useUIActions } from '../../navigation/ui';
import { useActions, useDoc, dateKey } from '../../store/MandaratContext';
import { animateLayout } from '../../lib/layoutAnim';
import { check as checkHaptic, tap } from '../../lib/haptics';
import { TRY_SPACE as S, todayTry, tryLeft, tryMeta, type TodayTry as TodayTryPick } from '../../lib/todayTry';
import { TID } from '../../lib/testIds';
import { useWindowDimensions } from '../../lib/screen';
import { useMsg } from '../../i18n/react';

export type { TodayTryPick };

/**
 * 오늘 권할 칸 — 오늘 화면(목록 보기)에 들어올 때 한 번 고르고, 날이 바뀌면 다시 고른다.
 * 그 사이에는 빠지기만 한다: 오늘 목록에 담긴 줄은 사라지고 빈자리를 다른 칸이 채우지 않는다(손가락 밑에서 줄이 바뀌지 않게).
 * 담기를 되돌리면 그 줄이 제자리로 돌아온다. 화면을 나갔다 들어오면 그때의 기록으로 다시 고른다.
 */
export function useTodayTry(): TodayTryPick[] {
  const { doc, clock } = useDoc();
  const day = dateKey();
  const [picked, setPicked] = useState(() => ({ day, list: todayTry(doc, new Date()) }));
  if (picked.day !== day) setPicked({ day, list: todayTry(doc, new Date()) });
  return useMemo(() => tryLeft(doc, new Date(), picked.list), [doc, picked, clock]); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * 오늘 해 볼 것 — 적어 두었지만 저절로는 '오늘'에 오지 않는 칸(마감 없는 한 번 · 마감이 먼 한 번 · 쌓기)을 조용히 권한다.
 * 목록 아래 · '실천에서 더 고르기' 위에 놓인다. 권할 것이 없으면 아무것도 그리지 않는다.
 *
 * 줄(kit Row): 글 + 정보 줄(영역 표시 · 영역 이름 · '한 번' · '쌓기 7/12권' · '한 번 · 11월 28일까지') | 끝의 +.
 * 줄이든 +든 누르면 실천 시트의 '오늘 할 일에 담기'와 같은 일을 한다 — 같은 알림 · 같은 되돌리기.
 * 화면 읽기: 줄 하나가 단추 하나('혼자 여행, 모험, 한 번, 오늘 할 일에 담기'). 담은 결과는 알림이 읽어 준다(ui.showToast).
 *
 * Props
 * - offers: useTodayTry()의 값 — 빈 목록 ↔ 목록이 바뀌어도 다시 고르지 않게 목록(TodayList)이 들고 내려 준다.
 * - head: 구역 머리 '오늘 해 볼 것'을 그릴지(기본 true). 빈 목록에서는 물음 한 줄('오늘은 무엇부터 할까요?')이 머리라 뺀다.
 * - more: 빈 목록에서 줄들 아래에 놓는 '실천에서 더 고르기'(목록에서는 화면이 그 줄을 따로 그린다).
 */
export const TodayTry = memo(function TodayTry({ M, offers, head = true, more }: {
  M: M;
  offers: TodayTryPick[];
  head?: boolean;
  more?: () => void;
}) {
  const m = useMsg();
  const { doc } = useDoc();
  const { getDoc, toggleToday } = useActions();
  const { showToast } = useUIActions();

  const add = useCallback((key: string) => {
    // 담기는 뒤집기(toggleToday)라 두 번 누르면 도로 빠진다 — 이미 담겼으면 아무것도 하지 않는다
    if (getDoc().todayKeys.includes(key)) return;
    checkHaptic();
    animateLayout();
    toggleToday(key);
    showToast(m.sheet.todayAdded, {
      label: m.common.undo,
      onPress: () => {
        if (!getDoc().todayKeys.includes(key)) return;
        animateLayout();
        toggleToday(key);
      },
    });
  }, [getDoc, toggleToday, showToast, m]);

  // 글자를 크게 쓰면(더 큰 텍스트) 오늘 줄과 같이 제목이 세 줄까지 접히고 정보 줄도 다 보인다 — 줄이 자랄 뿐 잘리지 않는다
  const big = (useWindowDimensions().fontScale || 1) >= S.wrapScale;

  if (offers.length === 0) return null;
  const now = new Date();
  return (
    <View style={head ? { marginTop: S.top } : null}>
      {head && <Section M={M} label={m.today.tryTitle} />}
      {offers.map((t, i) => {
        const text = doc.themes[t.ti]?.actions[t.ai]?.text ?? '';
        const area = doc.themes[t.ti]?.title.trim() || m.today.areaFallback({ n: t.ti + 1 });
        const meta = tryMeta(doc, t, now);
        return (
          <Row
            key={t.key}
            M={M}
            // 구역 머리 아래에서는 머리와 같은 x에서 시작하는 줄(상자 칸 없음), 빈 목록에서는 물음 글과 같은 x(38)
            bare={head}
            title={text}
            titleLines={big ? S.wrapLines : 1}
            area={t.ti}
            areaName={area}
            meta={meta.text}
            metaLines={big ? 0 : 1}
            divider={i > 0 || !head}
            trailing={(
              <Pressable
                onPress={() => add(t.key)}
                testID={TID.todayTryAdd(i)}
                hitSlop={hitFor(S.plus)}
                // 화면 읽기 · 키보드에는 줄 하나가 단추 — 같은 일을 하는 +를 한 번 더 읽지도, 따로 멈추지도 않는다
                accessible={false}
                importantForAccessibility="no"
                tabIndex={-1}
                style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
              >
                <Icon name="plus" size={S.plus} color={M.ink} />
              </Pressable>
            )}
            onPress={() => add(t.key)}
            testID={TID.todayTry(i)}
            accessibilityRole="button"
            accessibilityLabel={m.today.trySay({ text, area, meta: meta.speech })}
          />
        );
      })}
      {more && (
        <Row
          M={M}
          title={m.today.pickMore}
          titleStyle={{ fontFamily: PRETENDARD[600] }}
          lead={<Icon name="plus" size={18} color={M.ink} />}
          trailing={<Icon name="chevR" size={16} color={M.ink} style={{ marginRight: -4 }} />}
          onPress={() => { tap(); more(); }}
          accessibilityRole="button"
          accessibilityLabel={m.today.pickMore}
          style={{ marginTop: S.moreTop }}
        />
      )}
    </View>
  );
});
