import React, { useState } from 'react';
import { View } from 'react-native';
import { Text, a11yLangProp } from '../AppText';
import { Button, Sheet, useSheetDismiss } from '../common';
import { DYE, DyeMark, RowRule, Section } from '../kit';
import { SheetHead } from '../TemplateSheet';
import { areaTitle } from '../../lib/areaPage';
import { fillPreview, type FillPreview, type FillPreviewRow } from '../../lib/chartCoach';
import { success } from '../../lib/haptics';
import { fillChartPlan, type PlanCell } from '../../lib/plan';
import { TID } from '../../lib/testIds';
import { useActions } from '../../store/MandaratContext';
import { usePlanFill } from '../../store/usePlanFill';
import { ROLE } from '../../theme/type';
import type { M } from '../../theme/usePalette';
import type { MandaratDoc } from '../../types';
import { useMsg } from '../../i18n/react';

/**
 * 미리 보기의 자리 — 영역 줄 위아래 12, 이름 줄 아래 2, 적을 글은 이름과 같은 세로줄(영역 표시 + 사이)에서.
 * 직접 쓸 영역은 그 아래 22, 이름 사이 가로 16 · 세로 6.
 */
const PREVIEW = { rowPad: 12, nameGap: 2, indent: DYE.size + DYE.gap, ownTop: 22, ownGapX: 16, ownGapY: 6 } as const;

const tabular = { fontVariant: ['tabular-nums' as const] };

/** 시트를 연 때의 표와 그 표에 적을 것 — 적은 뒤 시트가 내려가는 동안에도 같은 줄을 보여 준다 */
interface Plan {
  doc: MandaratDoc;
  cells: PlanCell[];
  preview: FillPreview;
}

/**
 * '남은 빈칸 모두 채우기'의 미리 보기 시트 — 적기 전에 무엇을 적을지 보여 준다.
 * 영역마다 영역 표시 · 이름 · 몇 칸 · 먼저 적을 두 줄(lib/chartCoach fillPreview), 권할 것이 없는 영역은 '직접 쓸 영역'으로 따로.
 * 바닥의 '빈칸 n개 채우기'를 눌러야 적는다(usePlanFill — 한 번의 저장이라 되돌리기 한 번이면 채우기 전으로).
 */
export function ChartFillSheet({ M, onClose, returnFocusRef }: {
  M: M;
  onClose: () => void;
  /** 닫힌 뒤 화면 읽기 초점을 돌려줄 곳(시트를 연 글) */
  returnFocusRef?: React.RefObject<React.ComponentRef<typeof View> | null>;
}) {
  const m = useMsg();
  const { getDoc } = useActions();
  const [plan] = useState<Plan>(() => {
    const doc = getDoc();
    const cells = fillChartPlan(doc);
    return { doc, cells, preview: fillPreview(doc, cells) };
  });
  const { doc, cells, preview } = plan;
  return (
    <Sheet
      M={M}
      onClose={onClose}
      maxHeightPct={0.88}
      ownClose
      pad
      returnFocusRef={returnFocusRef}
      footer={<Confirm M={M} cells={cells} />}
    >
      <View style={{ paddingBottom: 8 }}>
        <SheetHead M={M} title={m.chart.fillAll} body={m.chart.fillSheetBody({ n: preview.total })} />
        {preview.rows.map((r, i) => (
          <AreaLines key={r.ti} M={M} row={r} name={areaTitle(doc, r.ti)} divider={i > 0} />
        ))}
        {preview.own.length > 0 && <OwnAreas M={M} names={preview.own.map((ti) => ({ ti, name: areaTitle(doc, ti) }))} />}
      </View>
    </Sheet>
  );
}

/** 영역 한 줄 — ■ 이름 · 오른쪽에 몇 칸, 그 아래 먼저 적을 두 줄('외 6개'는 인쇄 색으로 끝에) */
function AreaLines({ M, row, name, divider }: { M: M; row: FillPreviewRow; name: string; divider: boolean }) {
  const m = useMsg();
  const count = m.chart.fillSheetCells({ n: row.count });
  const more = row.more > 0 ? m.chart.fillSheetMore({ n: row.more }) : '';
  const said = [...row.lines, more].filter(Boolean).join(m.core.listSep);
  return (
    <View
      accessible
      accessibilityLabel={m.chart.fillSheetAreaSay({ area: name, n: row.count, text: said })}
      {...a11yLangProp()}
      style={{ paddingVertical: PREVIEW.rowPad }}
    >
      {divider && <RowRule M={M} inset={0} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center' }}>
          <DyeMark M={M} area={row.ti} />
          <Text style={[ROLE.rowTitle, { color: M.ink, flexShrink: 1 }]} numberOfLines={1}>{name}</Text>
        </View>
        <Text style={[ROLE.rowRight, tabular, { color: M.ink }]} numberOfLines={1}>{count}</Text>
      </View>
      <View style={{ marginTop: PREVIEW.nameGap, marginLeft: PREVIEW.indent }}>
        {row.lines.map((text, i) => {
          const last = i === row.lines.length - 1;
          return (
            <Text key={i} style={[ROLE.rowMeta, { color: M.ink2 }]} numberOfLines={last && more ? 2 : 1}>
              {text}
              {last && !!more && <Text style={{ color: M.print }}>{` ${more}`}</Text>}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

/** 직접 쓸 영역 — 권할 것이 없는 영역의 이름만(■ 이름), 한 덩어리로 읽는다 */
function OwnAreas({ M, names }: { M: M; names: { ti: number; name: string }[] }) {
  const m = useMsg();
  return (
    <View style={{ marginTop: PREVIEW.ownTop }}>
      <Section M={M} label={m.chart.fillOwn} tone="label" />
      <View
        accessible
        accessibilityLabel={names.map((a) => a.name).join(m.core.listSep)}
        {...a11yLangProp()}
        style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: PREVIEW.ownGapX, rowGap: PREVIEW.ownGapY }}
      >
        {names.map((a) => (
          <View key={a.ti} style={{ flexDirection: 'row', alignItems: 'center', maxWidth: '100%' }}>
            <DyeMark M={M} area={a.ti} />
            <Text style={[ROLE.rowMeta, { color: M.ink2, flexShrink: 1 }]} numberOfLines={1}>{a.name}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** 바닥의 주 단추 — 눌러야 적는다. 적은 뒤 시트를 내린다(알림의 '되돌리기'가 그 뒤에 보인다) */
function Confirm({ M, cells }: { M: M; cells: readonly PlanCell[] }) {
  const m = useMsg();
  const fill = usePlanFill();
  const dismiss = useSheetDismiss();
  return (
    <Button
      testID={TID.planFillConfirm}
      M={M}
      label={m.chart.fillConfirm({ n: cells.length })}
      disabled={cells.length === 0}
      onPress={() => {
        success();
        fill(cells);
        dismiss(true);
      }}
    />
  );
}
