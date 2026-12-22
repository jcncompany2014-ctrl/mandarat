// 처음 화면의 '목표에 맞는 여덟 영역' — 미리보기가 따를 영역(usePlanAreas)과 그 아래 한 줄의 말 · 글 링크.
// 한 해 마무리의 '새 표' 쪽도 빈 표를 고르면 같은 훅과 글 링크를 쓴다(src/overlays/YearClose.tsx).
// 무엇을 보일지는 src/lib/planOnboarding.ts가 정한다(순수). 여기서는 타자가 멈추기를 기다리고, 바뀐 것을 화면 읽기로 한 번 알린다.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TextLink } from '../kit';
import type { M } from '../../theme/usePalette';
import { lang, type Messages } from '../../i18n';
import { useMsg } from '../../i18n/react';
import { tap } from '../../lib/haptics';
import { announce } from '../../lib/useReducedMotion';
import { TID } from '../../lib/testIds';
import { predictedPack } from '../../lib/plan';
import { GOAL_STILL_MS, goalAreas, goalPack, keptDecline, type GoalAreas, type GoalPack } from '../../lib/planOnboarding';

/** 고른 템플릿에서 이 훅이 읽는 것 */
interface PickedTemplate { id: string; name: string; areas: readonly { title: string }[] }

export interface PlanAreas {
  /** 미리보기의 여덟 영역 — 적는 동안에는 그대로 두고, 타자가 멈춘 뒤의 목표를 따른다 */
  view: GoalAreas;
  /** 목표 글을 기다리지 않고 바로 따른다 — 칸을 떠날 때, 예시 · 템플릿처럼 글이 한 번에 바뀔 때 */
  settle: (text: string) => void;
  /** 글 링크 — 기본 영역으로 돌려놓거나, 목표에 맞는 영역으로 다시 바꾼다 */
  swap: () => void;
  /** 이 글로 시작할 때 영역을 가져올 묶음 — 지금 적힌 글 그대로 본다(타자가 멈추기를 기다리지 않는다). 없으면 null */
  packFor: (text: string) => GoalPack | null;
}

/**
 * 처음 화면의 여덟 영역 — 고른 템플릿이 먼저, 다음은 목표에 맞는 묶음, 없으면 기본 영역.
 * 목표를 적는 동안에는 바꾸지 않는다: 타자가 GOAL_STILL_MS만큼 멈추거나 settle을 부른 뒤에 바꾼다.
 * 영역이 바뀌면 화면 읽기로 한 번 알린다(템플릿 · 목표에 맞는 영역 · 기본 영역) — say가 false인 동안은 알리지 않는다
 * (새 표 쪽에서 빈 표가 아닌 것을 골랐을 때: 그 말이 맞지 않는다).
 */
export function usePlanAreas(typed: string, picked: PickedTemplate | null, defaults: readonly string[], say = true): PlanAreas {
  const t = useMsg();
  const o = t.onboarding;
  const [settled, setSettled] = useState(typed);
  // 기본 영역으로 돌려놓은 묶음 — 목표가 다른 묶음에 맞게 바뀌면 잊는다
  const [declined, setDeclined] = useState<GoalPack | null>(null);

  const settle = useCallback((text: string) => {
    const s = text.trim();
    setSettled(s);
    setDeclined((d) => keptDecline(d, predictedPack(s)));
  }, []);

  useEffect(() => {
    if (typed === settled) return;
    const id = setTimeout(() => settle(typed), GOAL_STILL_MS);
    return () => clearTimeout(id);
  }, [typed, settled, settle]);

  const l = lang();
  const defaultsKey = defaults.join('\n');
  const view = useMemo(
    () => goalAreas({
      goal: settled,
      template: picked ? { id: picked.id, areas: picked.areas.map((a) => a.title) } : null,
      declined,
      defaults: defaultsKey.split('\n'),
    }, l),
    [settled, picked, declined, defaultsKey, l],
  );

  // 영역이 바뀔 때마다 한 번 — 무엇으로 시작하게 되는지 읽어 준다
  const said = useRef(view.key);
  useEffect(() => {
    if (view.key === said.current) return;
    said.current = view.key;
    if (!say) return;
    if (view.from === 'template') announce(o.templateAreas({ name: picked?.name ?? '' }));
    else if (view.from === 'goal') announce(o.goalAreasSay({ areas: view.names.join(t.chart.sep) }));
    else announce(o.defaultAreas);
  }, [view.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const swap = useCallback(() => {
    tap();
    setDeclined(view.swap === 'default' ? view.pack : null);
  }, [view.swap, view.pack]);

  const packFor = useCallback((text: string) => goalPack(text, declined), [declined]);

  return { view, settle, swap, packFor };
}

/** 미리보기 아래 한 줄의 말 — 목표에 맞는 영역을 보이는 중이거나 돌려놓았을 때. 그 밖에는 null(화면이 제 말을 쓴다) */
export function planAreasCaption(o: Messages['onboarding'], swap: GoalAreas['swap']): string | null {
  if (swap === 'default') return o.goalAreasCaption;
  if (swap === 'goal') return o.defaultAreas;
  return null;
}

/**
 * 그 말 옆의 글 링크 — '기본 영역으로' ↔ '목표에 맞는 영역으로'. 바꿀 것이 없으면 그리지 않는다.
 * 한 자리에서 글만 바뀐다(화면 읽기의 초점이 누른 자리에 남는다). 읽는 이름은 보이는 글 그대로, 무엇이 바뀌는지는 힌트로.
 */
export function PlanAreasLink({ M, swap, onPress }: { M: M; swap: GoalAreas['swap']; onPress: () => void }) {
  const o = useMsg().onboarding;
  if (!swap) return null;
  const toDefault = swap === 'default';
  return (
    <TextLink
      M={M}
      testID={toDefault ? TID.onbPredictedOff : TID.onbPredicted}
      label={toDefault ? o.goalAreasOff : o.goalAreasOn}
      hint={toDefault ? o.goalAreasOffHint : o.goalAreasOnHint}
      onPress={onPress}
      icon={null}
      role="button"
    />
  );
}
