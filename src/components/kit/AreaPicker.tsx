import React, { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { Text, a11yLangProp } from '../AppText';
import { DyeMark } from './DyeMark';
import { AREA, DYE } from './metrics';
import { ROLE } from '../../theme/type';
import type { M } from '../../theme/usePalette';
import { select } from '../../lib/haptics';
import { chipFit } from '../../lib/chipFit';
import { useLang } from '../../i18n/react';

/** 이름 글자가 '더 큰 텍스트'를 따르는 한도(Text maxFontSizeMultiplier와 같은 값) */
const TEXT_SCALE = 1.3;

/** 고른 낱칸의 테두리(어둡게) — 안쪽 여백에서 그만큼 빼 낱칸 크기와 글자 자리는 그대로 */
const EDGE = 1.5;

/**
 * 영역 고르기(AP.areaPicker) — 여덟 영역을 4 × 2 낱칸으로(사이 6, 44 높이, 모서리 12, tile).
 * 낱칸마다 영역 표시 + 이름(500 14). 고른 영역은 제 tint 칠 + 이름을 dyeText 700으로 — 표시가 남아 색만으로 고르지 않는다.
 * 어둡게는 고른 이름을 먹 700으로 두고(dyeText면 안 고른 이름보다 흐려진다) 영역 색 테두리 1.5를 두른다 — 밝게는 목업(add.png) 그대로.
 * 이름이 길면(Relationships · 人間関係) 한 줄 안에서 70%까지 줄이고, 그래도 넘치면 끊을 수 있는 자리에서 두 줄로 나눈다
 * (Health checks → Health / checks, lib/chipFit.ts) — 웹처럼 글자를 스스로 줄이지 못하는 곳에서도 같은 모습이다.
 * 화면 읽기: 라디오 묶음 + 라디오(선택됨). 고를 때 짧은 딸깍(select).
 */
export function AreaPicker({
  M, names, value, onChange, label, testID,
}: {
  M: M;
  /** 영역 이름 여덟(doc.themes 순서) */
  names: readonly string[];
  /** 고른 영역 번호(없으면 null) */
  value: number | null;
  onChange: (i: number) => void;
  /** 묶음의 화면 읽기 이름 — '어느 영역의 일인가요?' */
  label?: string;
  testID?: (i: number) => string;
}) {
  const rows = [names.slice(0, AREA.cols), names.slice(AREA.cols, AREA.cols * 2)];
  const l = useLang();
  const { fontScale } = useWindowDimensions();
  // 낱칸 하나의 글 자리 — 묶음 폭을 재기 전(0)에는 예전처럼 한 줄로 두고 기기가 줄이게 한다
  const [rowW, setRowW] = useState(0);
  const grow = Math.min(TEXT_SCALE, Math.max(1, fontScale || 1));
  const avail = rowW > 0
    ? ((rowW - AREA.gap * (AREA.cols - 1)) / AREA.cols - 2 * AREA.padX - DYE.size - DYE.gap) / grow
    : 0;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      {...a11yLangProp()}
      onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w !== rowW) setRowW(w); }}
      style={{ gap: AREA.gap }}
    >
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: AREA.gap }}>
          {row.map((name, c) => {
            const i = r * AREA.cols + c;
            const on = i === value;
            const role = on ? ROLE.areaOn : ROLE.area;
            const fit = chipFit(name, avail, role.fontSize ?? AREA.fs, role.lineHeight ?? AREA.lh, AREA.minScale, l);
            return (
              <Pressable
                key={i}
                testID={testID?.(i)}
                onPress={() => {
                  if (on) return;
                  select();
                  onChange(i);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                aria-checked={on}
                accessibilityLabel={name}
                {...a11yLangProp()}
                style={({ pressed }) => ({
                  flex: 1, minWidth: 0, minHeight: AREA.h, borderRadius: AREA.radius, paddingHorizontal: AREA.padX - EDGE,
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                  backgroundColor: on ? M.tint[i] ?? M.tile : M.tile, opacity: pressed && !on ? 0.7 : 1,
                  borderWidth: EDGE, borderColor: on && M.dark ? M.dye[i] ?? 'transparent' : 'transparent',
                })}
              >
                <DyeMark M={M} area={i} />
                <Text
                  style={[role, { flexShrink: 1, fontSize: fit.fs, lineHeight: fit.lh, color: on && !M.dark ? M.dyeText[i] ?? M.ink : M.ink }]}
                  numberOfLines={fit.lines}
                  adjustsFontSizeToFit={fit.lines === 1}
                  minimumFontScale={AREA.minScale}
                  maxFontSizeMultiplier={TEXT_SCALE}
                >
                  {fit.text}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
