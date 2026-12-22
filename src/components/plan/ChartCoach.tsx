import React, { memo, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text, a11yLangProp } from '../AppText';
import { Button, QuietAction } from '../common';
import { Icon } from '../Icon';
import { DyeMark, Row, TextLink } from '../kit';
import { ChartFillSheet } from './ChartFillSheet';
import { areaTitle } from '../../lib/areaPage';
import {
  coachIsOpen, coachMemory, coachOffer, coachView, onCoachChange, setCoachOpen, type CoachOffer, type CoachView,
} from '../../lib/chartCoach';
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
/**
 * 접힌 안내(목업 next/fill-chart-8.html .f-coach) — 지도 아래 6(인쇄된 한 줄이 있던 자리), 한 줄 54, 접는 글리프 20.
 * 펼치면 머리 줄(묻는 말 · 직접 쓰기) 위 8 · 아래 6, 묻는 말 앞 영역 표시는 첫 줄 가운데(줄 18 · 표시 8 → 위 5).
 * 수와 갈 길 사이 가운뎃점은 양옆을 조금 벌린다(글자 사이 2 — 목업의 양옆 6).
 */
const FOLD = { top: 6, row: GEO.row, glyph: 20, headTop: 8, headBottom: 6, markTop: 5, dotSpace: 2 } as const;

/** 채우기 줄 — 손끝 44, 두 동작 사이 16(좁으면 아래 줄로 넘어간다), 시트를 여는 글의 꺾쇠 16 */
const FILL = { h: 44, gap: 16, chevron: 16 } as const;

const tabular = { fontVariant: ['tabular-nums' as const] };

/** 만다라트 탭이 안내에서 알아야 하는 것 — 어느 칸을 가리키는지, 펼쳐져 있는지 */
export interface ChartCoachState {
  view: CoachView;
  /** 펼쳐져 있는가 — 처음 화면은 늘 */
  open: boolean;
  /** 가리키는 영역의 이름(없으면 '') */
  area: string;
}

/**
 * 안내의 상태 — 문서에서 가리키는 칸을 고르고, 주인이 여닫은 것(coachMemory)을 듣는다.
 * 만다라트 탭이 쓴다: 머리의 동작(처음에는 목표 고치기), 지도의 먹 테두리(펼친 동안 가리키는 칸), 아래 '다음 할 일'.
 * onShow: 밖에서 안내를 보여 달라고 부를 때(알림의 '다음 영역 쓰기') — 만다라트 탭이 크게 보던 블록을 접는다.
 */
export function useChartCoach(onShow?: () => void): ChartCoachState {
  const { doc } = useDoc();
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const show = useRef(onShow);
  show.current = onShow;
  useEffect(() => onCoachChange((asked) => {
    if (asked) show.current?.();
    redraw();
  }), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const view = useMemo(() => coachView(doc), [doc.themes]);
  const open = coachIsOpen(view, coachMemory.choice);
  const area = view.ti >= 0 ? areaTitle(doc, view.ti) : '';
  return useMemo(() => ({ view, open, area }), [view, open, area]);
}

/**
 * 만다라트 탭의 쓰기 안내 — 64칸을 다 쓸 때까지 지도 아래에 남는다(목업 first.png · next/fill-chart-8*.png).
 * - 처음(쓴 칸이 8칸 전): 먹 테두리 칸이 어디인지('■ 건강 · 1번 칸부터'), 묻는 말, 안내, 권하는 실천 셋, '직접 쓰기' 단추(그 칸의 편집 창, 차례로 쓰기).
 * - 그 뒤: 접힌 한 줄 '빈칸 56개 · 커리어부터 이어 쓰기'. 누르면 그 자리에서 묻는 말 · 권하는 실천 셋 · '직접 쓰기'(오른쪽 글)가 펼쳐진다.
 *   쓰는 중인 영역(1~7칸)은 펴 둔다 — 펼침의 규칙은 lib/chartCoach coachIsOpen.
 * 권하는 실천은 그 영역의 예상(src/lib/plan.ts planFor) — 누르면 그 칸에 글과 유형 · 일정을 함께 적는다(usePlanFill, 되돌리기).
 * 한 줄에 하나씩 본문 폭 그대로(칸 편집 창의 '이런 실천은 어때요' 줄과 같은 kit Row).
 * 줄 아래 '빈칸 n개 한 번에 채우기' — 그 영역의 남은 빈칸을 예상으로 한 번에(두 칸부터). 누르기 전에는 아무것도 적지 않는다.
 * 그 옆 더 조용한 글 '남은 빈칸 모두 채우기'(표에 채울 칸이 여덟부터)는 무엇을 적을지 먼저 보여 주는 시트(ChartFillSheet)를 연다.
 * 이름을 바꿔 맞는 예상이 없는 영역에는 범용 예시를 내놓지 않는다(묻는 말과 '직접 쓰기'만).
 */
export const ChartCoach = memo(function ChartCoach({ M, coach }: { M: M; coach: ChartCoachState }) {
  const m = useMsg();
  const { doc, clock } = useDoc();
  const { openEditor } = useUIActions();
  const fill = usePlanFill();
  const [sheet, setSheet] = useState(false);
  const allRef = useRef<View>(null);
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
  const onFillAll = () => { tap(); setSheet(true); };
  const onToggle = () => { tap(); setCoachOpen(ti, !open); };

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

  // 채우기 줄 — 이 영역은 조용한 글 동작(굵은 먹 글씨), 표 전체는 더 조용하게(보통 굵기 + 꺾쇠 — 시트를 연다). 손끝 44
  const fills = offer && (offer.area.length > 0 || offer.all.length > 0) ? (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: FILL.gap }}>
      {offer.area.length > 0 && (
        <QuietAction
          testID={TID.planFillArea}
          M={M}
          label={m.chart.fillArea({ n: offer.area.length })}
          onPress={onFillArea}
          accessibilityLabel={m.chart.fillAreaSay({ area, n: offer.area.length })}
        />
      )}
      {offer.all.length > 0 && (
        <Pressable
          ref={allRef}
          onPress={onFillAll}
          testID={TID.planFillAll}
          accessibilityRole="button"
          accessibilityLabel={m.chart.fillAll}
          {...a11yLangProp()}
          accessibilityHint={m.chart.fillAllHint}
          hitSlop={{ left: 8, right: 8 }}
          style={({ pressed }) => ({ minHeight: FILL.h, flexDirection: 'row', alignItems: 'center', gap: 2, opacity: pressed ? 0.5 : 1 })}
        >
          <Text style={[ROLE.rowRight, { color: M.ink, flexShrink: 1 }]} numberOfLines={2}>{m.chart.fillAll}</Text>
          <Icon name="chevR" size={FILL.chevron} color={M.ink} style={{ marginRight: -4 }} />
        </Pressable>
      )}
    </View>
  ) : null;

  let body: React.ReactNode = null;
  if (view.mode === 'first') {
    body = (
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
  } else if (view.mode === 'fold') {
    const blanks = m.chart.coachBlanks({ n: view.blanks });
    const from = m.chart.coachFrom({ area });
    body = (
      <View style={{ marginTop: FOLD.top, paddingHorizontal: GEO.gutter }}>
        <Pressable
          onPress={onToggle}
          testID={TID.planCoach}
          accessibilityRole="button"
          accessibilityLabel={`${blanks}${m.chart.sep}${from}`}
          {...a11yLangProp()}
          accessibilityHint={open ? m.chart.coachCloseHint : m.chart.coachOpenHint}
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          style={({ pressed }) => ({
            minHeight: FOLD.row, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, opacity: pressed ? 0.5 : 1,
          })}
        >
          {/* 수는 사실(ink2), 그 뒤가 갈 길(먹) — 한 줄로 읽는다 */}
          <Text style={[ROLE.kindName, tabular, { color: M.ink, flexShrink: 1 }]}>
            <Text style={[ROLE.scope, tabular, { color: M.ink2 }]}>{blanks}</Text>
            <Text style={{ color: M.print, letterSpacing: FOLD.dotSpace }}>{m.core.dot}</Text>
            {from}
          </Text>
          <Icon name="down" size={FOLD.glyph} color={M.ink} style={{ marginRight: -4, transform: open ? [{ rotate: '180deg' }] : undefined }} />
        </Pressable>
        {open && (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginTop: FOLD.headTop, marginBottom: FOLD.headBottom }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', flexShrink: 1, minWidth: 0 }}>
                <DyeMark M={M} area={ti} style={{ marginTop: FOLD.markTop }} />
                <Text accessibilityRole="header" style={[ROLE.section, { color: M.printStrong, flexShrink: 1 }]}>
                  {noOrphan(m.chart.startPrompt({ area }))}
                </Text>
              </View>
              <TextLink M={M} label={m.chart.startWrite} onPress={onWrite} role="button" />
            </View>
            {picks}
            {fills}
          </View>
        )}
      </View>
    );
  }

  return (
    <>
      {body}
      {/* 미리 보기 시트는 안내의 모습과 따로, 늘 같은 자리에 — 채운 뒤 안내가 바뀌거나 사라져도 시트가 내려가는 동안 그대로 남는다 */}
      {sheet && <ChartFillSheet M={M} onClose={() => setSheet(false)} returnFocusRef={allRef} />}
    </>
  );
});
