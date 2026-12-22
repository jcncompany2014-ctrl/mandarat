import React, { memo, useMemo } from 'react';
import { View } from 'react-native';
import { Text } from '../AppText';
import { Button, QuietAction } from '../common';
import { Icon } from '../Icon';
import { DyeMark, Row } from '../kit';
import { areaTitle } from '../../lib/areaPage';
import { coachOffer, coachView, type CoachOffer, type CoachView } from '../../lib/chartCoach';
import { tap } from '../../lib/haptics';
import type { PlanSuggestion } from '../../lib/plan';
import { noOrphan } from '../../lib/text';
import { TID } from '../../lib/testIds';
import { useUIActions } from '../../navigation/ui';
import { useDoc } from '../../store/MandaratContext';
import { usePlanFill } from '../../store/usePlanFill';
import { GEO } from '../../theme/tokens';
import { ROLE } from '../../theme/type';
import type { M } from '../../theme/usePalette';
import { useMsg } from '../../i18n/react';

/** 처음 화면의 자리(목업 first.html .invite) — 지도 아래 24, 줄 사이 6, 권하는 글(줄 셋) 위 18 · 줄 끝의 + 16, 단추 위 24(채우기 줄이 있으면 12) */
const INVITE = { top: 24, gap: 6, picksTop: 18, ctaTop: 24, ctaTopAfterFill: 12, plus: 16 } as const;

/** 만다라트 탭이 안내에서 알아야 하는 것 — 어느 칸을 가리키는지, 펼쳐져 있는지 */
export interface ChartCoachState {
  view: CoachView;
  /** 펼쳐져 있는가 — 처음 화면은 늘 */
  open: boolean;
  /** 가리키는 영역의 이름(없으면 '') */
  area: string;
}

/**
 * 안내의 상태 — 문서에서 가리키는 칸을 고른다.
 * 만다라트 탭이 쓴다: 머리의 동작(처음에는 목표 고치기), 지도의 먹 테두리(펼친 동안 가리키는 칸), 아래 '다음 할 일'.
 */
export function useChartCoach(): ChartCoachState {
  const { doc } = useDoc();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const view = useMemo(() => coachView(doc), [doc.themes]);
  const open = view.mode === 'first';
  const area = view.ti >= 0 ? areaTitle(doc, view.ti) : '';
  return useMemo(() => ({ view, open, area }), [view, open, area]);
}

/**
 * 만다라트 탭의 쓰기 안내(목업 first.png) — 쓴 칸이 8칸이 되기 전. 먹 테두리 칸이 어디인지('■ 건강 · 1번 칸부터'),
 * 묻는 말, 안내, 권하는 실천 셋, '직접 쓰기'(그 칸의 편집 창, 차례로 쓰기).
 * 권하는 실천은 그 영역의 예상(src/lib/plan.ts planFor) — 누르면 그 칸에 글과 유형 · 일정을 함께 적는다(usePlanFill, 되돌리기).
 * 한 줄에 하나씩 본문 폭 그대로(칸 편집 창의 '이런 실천은 어때요' 줄과 같은 kit Row).
 * 줄 아래 '빈칸 n개 한 번에 채우기' — 그 영역의 남은 빈칸을 예상으로 한 번에(두 칸부터). 누르기 전에는 아무것도 적지 않는다.
 * 이름을 바꿔 맞는 예상이 없는 영역에는 범용 예시를 내놓지 않는다(묻는 말과 '직접 쓰기'만).
 */
export const ChartCoach = memo(function ChartCoach({ M, coach }: { M: M; coach: ChartCoachState }) {
  const m = useMsg();
  const { doc, clock } = useDoc();
  const { openEditor } = useUIActions();
  const fill = usePlanFill();
  const { view, open, area } = coach;
  const { ti, ai } = view;

  // 권하는 실천 · 채울 칸 — 펼친 동안만 고른다. 마감 날짜가 오늘에서 세어지므로 날이 바뀌면(clock) 다시
  const offer = useMemo<CoachOffer | null>(
    () => (open && ti >= 0 ? coachOffer(doc, ti) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, ti, doc.themes, clock, m],
  );

  const onPick = (s: PlanSuggestion) => { tap(); fill([{ ...s, ti, ai }]); };
  const onWrite = () => { tap(); openEditor({ kind: 'action', ti, ai, seq: true }); };
  const onFillArea = () => { if (offer) { tap(); fill(offer.area); } };

  const picks = offer && offer.picks.length > 0 ? (
    <View>
      {offer.picks.map((s, i) => (
        <Row
          key={s.id}
          M={M}
          bare
          title={s.text}
          divider={i > 0}
          trailing={<Icon name="plus" size={INVITE.plus} color={M.ink} />}
          onPress={() => onPick(s)}
          testID={TID.planRow(i)}
          accessibilityLabel={m.chart.suggestSay({ text: s.text, n: ai + 1 })}
        />
      ))}
    </View>
  ) : null;

  // 채우기 줄 — 조용한 글 동작(굵은 먹 글씨, 손끝 44)
  const fills = offer && offer.area.length > 0 ? (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 16 }}>
      <QuietAction
        testID={TID.planFillArea}
        M={M}
        label={m.chart.fillArea({ n: offer.area.length })}
        onPress={onFillArea}
        accessibilityLabel={m.chart.fillAreaSay({ area, n: offer.area.length })}
      />
    </View>
  ) : null;

  if (view.mode !== 'first') return null;
  return (
    <View style={{ marginTop: INVITE.top, paddingHorizontal: GEO.gutter }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <DyeMark M={M} area={ti} />
        <Text style={[ROLE.label, { color: M.print, flexShrink: 1 }]} numberOfLines={1}>{m.chart.startFrom({ area, n: ai + 1 })}</Text>
      </View>
      <Text accessibilityRole="header" style={[ROLE.prompt, { color: M.ink, marginTop: INVITE.gap }]}>
        {noOrphan(m.chart.startPrompt({ area }))}
      </Text>
      <Text style={[ROLE.note, { color: M.print, marginTop: INVITE.gap }]}>{m.chart.startNote}</Text>
      {picks && <View style={{ marginTop: INVITE.picksTop }}>{picks}</View>}
      {fills}
      <Button M={M} label={m.chart.startWrite} onPress={onWrite} style={{ marginTop: fills ? INVITE.ctaTopAfterFill : INVITE.ctaTop }} />
    </View>
  );
});
