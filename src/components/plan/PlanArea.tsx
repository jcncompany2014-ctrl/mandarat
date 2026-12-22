// 영역 화면의 '권하는 실천' 구역 — 이 영역의 빈칸에 적을 만한 실천을 줄로 내놓는다(src/lib/plan.ts · planArea.ts).
// 줄: 글 + 그 칸이 무엇이 되는지 한 줄('주 3회 습관' · '한 번 · 10월 21일까지') + 끝의 +. 누르면 첫 빈칸에 글과 유형 설정을 함께 적는다.
// 아래 줄: 왼쪽 '더 보기'(나머지 줄을 편다), 오른쪽 '빈칸 n개 한 번에 채우기'(+ 줄 아래 — 빈칸마다 하나씩).
// 적는 일은 모두 usePlanFill — 한 번의 저장, '빈칸 n개에 실천을 적었어요 · 되돌리기'. 누르기 전에는 아무것도 적지 않는다.
// 마지막 빈칸까지 적으면 구역이 사라진다(부르는 쪽이 areaPlan이 null이면 그리지 않는다).
import React, { memo, useRef, useState } from 'react';
import { AccessibilityInfo, View, type StyleProp, type ViewStyle } from 'react-native';
import { QuietAction } from '../common';
import { Icon } from '../Icon';
import { Row, RowRule, Section } from '../kit';
import type { M as Palette } from '../../theme/usePalette';
import { tap } from '../../lib/haptics';
import { offersFill, planMeta, planRows, PLAN_ROWS, type AreaPlan } from '../../lib/planArea';
import { screenReader } from '../../lib/useReducedMotion';
import { TID } from '../../lib/testIds';
import { usePlanFill } from '../../store/usePlanFill';
import { useMsg } from '../../i18n/react';

/** 자리 — 줄 끝의 + 16(처음 화면의 권하는 글 줄과 같다), 아래 줄 44 · 두 글 사이 24 */
const PLAN = { plus: 16, foot: 44, footGap: 24 } as const;

export const PlanArea = memo(function PlanArea({ M, ti, plan, style }: {
  M: Palette;
  ti: number;
  /** 내놓을 실천(areaPlan) — 부르는 쪽이 null이면 이 구역을 그리지 않는다 */
  plan: AreaPlan;
  style?: StyleProp<ViewStyle>;
}) {
  const m = useMsg();
  const fill = usePlanFill();
  const [open, setOpen] = useState(false);
  const { rows, more } = planRows(plan.all, open);
  // 설정이 정해진 실천이라 글에서 유형을 다시 알아보지 않는다 — 정해진 설정을 그대로 말로(많아야 열 줄)
  const metas = rows.map((s) => planMeta(s.config));
  const canFill = offersFill(plan);
  const n = plan.ai + 1;

  // '더 보기'로 편 뒤 화면 읽기 초점은 새로 보이는 첫 줄로(누른 글이 사라져 초점이 맨 위로 튀지 않게)
  const nextRow = useRef<View>(null);
  const showMore = () => {
    tap();
    setOpen(true);
    if (!screenReader()) return;
    setTimeout(() => {
      if (!nextRow.current) return;
      try { AccessibilityInfo.sendAccessibilityEvent(nextRow.current, 'focus'); } catch {}
    }, 150);
  };

  return (
    <View style={style}>
      <Section M={M} label={m.chart.areaPlanTitle} />
      {rows.map((s, i) => (
        <Row
          key={s.id}
          M={M}
          bare
          title={s.text}
          titleLines={2}
          meta={metas[i]}
          divider={i > 0}
          trailing={<Icon name="plus" size={PLAN.plus} color={M.ink} />}
          onPress={() => { tap(); fill([{ ...s, ti, ai: plan.ai }]); }}
          pressRef={i === PLAN_ROWS ? nextRow : undefined}
          testID={TID.planRow(i)}
          // '주 3회 30분 달리기, 주 3회 습관, 3번 칸에 쓰기' — 무엇을 어디에 적는지까지
          accessibilityLabel={m.chart.suggestSay({ text: `${s.text}${m.core.listSep}${metas[i]}`, n })}
        />
      ))}
      {(more > 0 || canFill) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: PLAN.footGap, minHeight: PLAN.foot }}>
          <RowRule M={M} inset={0} />
          {more > 0 && (
            <QuietAction
              M={M}
              label={m.chart.areaPlanMore}
              accessibilityLabel={m.chart.areaPlanMoreSay({ n: more })}
              onPress={showMore}
              testID={TID.planMore}
            />
          )}
          {canFill && (
            <QuietAction
              M={M}
              label={m.chart.areaPlanFill({ n: plan.fill.length })}
              onPress={() => { tap(); fill(plan.fill); }}
              testID={TID.planFillArea}
              style={{ marginLeft: 'auto' }}
            />
          )}
        </View>
      )}
    </View>
  );
});
