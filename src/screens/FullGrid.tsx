import React, { memo } from 'react';
import { PixelRatio, View } from 'react-native';
import { useWindowDimensions } from '../lib/screen';
import { Text, a11yLangProp } from '../components/AppText';
import { ColourMap, MAP_L3, MAP_MAX } from '../components/chart';
import { TextLink } from '../components/kit';
import { ROLE } from '../theme/type';
import { GEO } from '../theme/tokens';
import type { M } from '../theme/usePalette';
import type { Theme } from '../types';
import { TID } from '../lib/testIds';
import { chartCounts, chartFolio } from '../lib/chartCoach';
import type { ChartView } from '../lib/chartView';
import { useMsg } from '../i18n/react';

/**
 * 지도 묶음의 자리(목업 chart.html .sheet) — 머리 아래 18, 위 줄 20, 지도 위 12 · 아래 10, 아래 한 줄 20. 두 수 사이 가운뎃점은 양옆 6(4 + 2).
 * 아래 한 줄의 안내와 보기 바꾸기 사이 12(noteGap), 바꾸기가 아랫줄로 내려가면 줄 사이 6(noteRow)
 */
export const SHEET = { top: 18, line: 20, mapTop: 12, mapBottom: 10, figureGap: 4, sepGap: 2, noteGap: 12, noteRow: 6 } as const;

/** 펼침에서 지도 밖이 쓰는 높이 — 머리 72 · 위 18 · 위 줄 20 · 지도 위 12 · 아래 10 · 아래 한 줄 20 */
const GRID_CHROME = GEO.header + SHEET.top + SHEET.line + SHEET.mapTop + SHEET.mapBottom + SHEET.line;

const tabular = { fontVariant: ['tabular-nums' as const] };

/** 블록 → 지도 블록 단추의 testID */
const blockTestID = (b: number | 'c') => TID.gridBlock(b);

/**
 * 만다라트 탭의 지도 한 장(목업 chart.png · first.png · next/fill-chart-*.png) — 위 줄('2026 만다라트' · '달성 24/64칸'),
 * 색 지도 L2(영역 이름과 핵심 목표만, 실천은 색만), 아래 한 줄('영역을 누르면 실천 여덟 칸이 보여요').
 * 블록을 누르면 그 영역을 크게(onOpen) — 크게 본 모습은 GridScreen이 영역 화면(AreaPage)으로 그린다.
 * 빈칸이 있는 동안(lib/chartCoach chartFolio): 위 줄이 '쓴 칸 8/64'(달성한 칸이 생기면 '· 달성 6칸'), 쓰기 안내가 가리키는 칸에
 * 먹 테두리(focus), 아래 한 줄의 안내는 없다(그 자리에 쓰기 안내 — components/plan/ChartCoach). 64칸을 다 쓰면 '달성 24/64칸'과 아래 한 줄.
 * 보기(view · onView): 아래 한 줄 오른쪽의 '글자로 보기'가 색 지도를 글 지도(L3 — 81칸에 적은 글을 모두)로 바꾼다. 글 지도는 칸이 글을
 * 담게 화면 여백을 8까지 넘겨 넓힌다. 블록을 누르면 어느 보기에서나 그 영역을 크게. onView가 없으면(처음 화면) 바꾸기를 그리지 않는다.
 * availH: 펼침(V5-A)에서 이 쪽이 스크롤 없이 보여 줄 수 있는 높이 — 지도가 그 안에 들어가게 줄인다. 폰 · 한 단은 없다.
 */
export const FullGrid = memo(function FullGrid({
  M, themes, goal, year, todayKeys, focus, availH, onOpen, folioRef, view = 'colour', onView,
}: {
  M: M;
  themes: readonly Theme[];
  goal: string;
  /** 지금 표의 해(archive.chartYear) — 위 줄 '2026 만다라트' */
  year: number;
  /** 오늘 할 일 'ti-ai' — 블록 단추의 화면 읽기 '오늘 n칸' */
  todayKeys?: ReadonlySet<string>;
  /** 먹 테두리를 두를 칸 [줄, 칸] — 쓰기 안내가 가리키는 다음 빈칸 */
  focus?: readonly [number, number] | null;
  availH?: number;
  onOpen: (b: number | 'c') => void;
  /** 크게 보기를 닫은 뒤 화면 읽기 초점을 돌려줄 자리(위 줄) */
  folioRef?: React.Ref<View>;
  /** 지도의 보기 — 색 지도(기본) · 글 지도 */
  view?: ChartView;
  /** 보기를 바꾼다 — 주면 지도 아래 오른쪽에 '글자로 보기 · 색으로 보기' */
  onView?: (v: ChartView) => void;
}) {
  const m = useMsg();
  const { width: winW } = useWindowDimensions();
  const body = Math.max(0, winW - GEO.gutter * 2);
  const text = view === 'text';
  // 글 지도는 화면 여백을 8까지 넘긴다(본문은 제자리)
  const measure = text ? Math.max(0, winW - MAP_L3.margin * 2) : body;
  // 지도 폭 — 본문 폭(아이패드 520까지, 글 지도는 640까지), 펼침에서는 쪽 높이에 들어가게
  const fitW = availH != null ? fitMapW(measure, availH) : measure;
  const mapW = Math.floor(Math.min(fitW, text ? MAP_L3.max : MAP_MAX));
  // 본문 안에서의 왼쪽 — 글 지도가 본문보다 넓으면 음수(여백으로 넘친다)
  const mapLeft = PixelRatio.roundToNearestPixel((body - mapW) / 2);

  // 빈칸이 있는 동안은 '쓴 칸'(writing), 다 쓰면 '달성'
  const folio = chartFolio(chartCounts({ themes }));
  const writing = folio.kind === 'written';
  const n = writing ? folio.written : folio.done;
  const doneToo = writing && folio.done > 0;
  const folioSay = writing
    ? `${m.chart.writtenOf64Say({ n })}${doneToo ? `${m.chart.sep}${m.chart.folioDoneSay({ n: folio.done })}` : ''}`
    : m.chart.doneOf64Say({ done: n });

  return (
    <View style={{ marginTop: SHEET.top, paddingHorizontal: GEO.gutter }}>
      {/* 위 줄 — 양식 이름과 칸 수(한 덩어리로 읽는다) */}
      <View
        ref={folioRef}
        accessible
        accessibilityLabel={`${m.chart.formName({ y: year })}${m.chart.sep}${folioSay}`}
        {...a11yLangProp()}
        style={{ minHeight: SHEET.line, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: SHEET.figureGap }}
      >
        <Text style={[ROLE.label, { color: M.print, flexShrink: 1 }]} numberOfLines={1}>{m.chart.formName({ y: year })}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: SHEET.figureGap }}>
          <Text style={[ROLE.label, { color: M.print }]} numberOfLines={1}>{writing ? m.chart.writtenFolio : m.chart.done}</Text>
          {/* 쓰는 동안은 '쓴 칸 8/64'(칸이 앞에 있다), 다 쓰면 '달성 24/64칸' */}
          <Text style={[ROLE.wordOn, tabular, { color: M.ink }]} numberOfLines={1} maxFontSizeMultiplier={1.4}>
            {writing ? `${n}/64` : m.chart.of64({ n })}
          </Text>
          {/* 달성한 칸이 생기면 함께 — '· 달성 6칸' */}
          {doneToo && (
            <>
              <Text style={[ROLE.label, { color: M.print, marginHorizontal: SHEET.sepGap }]}>{m.core.dot.trim()}</Text>
              <Text style={[ROLE.label, { color: M.print }]} numberOfLines={1}>{m.chart.done}</Text>
              <Text style={[ROLE.wordOn, tabular, { color: M.ink }]} numberOfLines={1} maxFontSizeMultiplier={1.4}>
                {m.chart.folioCells({ n: folio.done })}
              </Text>
            </>
          )}
        </View>
      </View>

      {/* 지도 — 온 픽셀에 놓는다. testID는 지도 바깥 그대로(도구가 이 틀의 왼쪽 위 블록을 누른다) */}
      <View testID={TID.gridTable} style={{ marginTop: SHEET.mapTop, marginLeft: mapLeft, width: mapW, alignSelf: 'flex-start' }}>
        <ColourMap
          themes={themes}
          goal={goal}
          level={text ? 'L3' : 'L2'}
          width={mapW}
          focus={focus}
          todayKeys={todayKeys}
          onPressBlock={onOpen}
          accessibilityHint={m.chart.mapBlockHint}
          blockTestID={blockTestID}
        />
      </View>

      {/* 아래 한 줄 — 왼쪽 안내(다 쓴 뒤에만), 오른쪽 보기 바꾸기. 한 줄에 다 들지 않으면(일본어 · 좁은 화면) 바꾸기가 아랫줄 오른쪽으로 */}
      {(!writing || onView) && (
        <View
          style={{
            minHeight: SHEET.line, marginTop: SHEET.mapBottom, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center',
            columnGap: SHEET.noteGap, rowGap: SHEET.noteRow,
          }}
        >
          {!writing && <Text style={[ROLE.note, { color: M.print, flexShrink: 1 }]}>{m.chart.mapNote}</Text>}
          {onView && (
            <TextLink
              M={M}
              label={text ? m.chart.viewColour : m.chart.viewText}
              onPress={() => onView(text ? 'colour' : 'text')}
              icon={null}
              role="button"
              testID={TID.gridView}
              style={{ marginLeft: 'auto' }}
            />
          )}
        </View>
      )}
    </View>
  );
});

/** 펼침 쪽 높이 availH에 지도(정사각형)가 들어가는 폭 — 본문 폭보다 넓어지지 않는다 */
export function fitMapW(measure: number, availH: number): number {
  return Math.max(0, Math.min(measure, Math.floor(availH - GRID_CHROME)));
}
