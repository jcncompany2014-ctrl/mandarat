// 색 지도 — 만다라트 81칸을 색으로(디자인 A, build-plan §3 G · 목업 shared.js A.chart { map: true } · chart.png · home.png).
// L2: 만다라트 탭 · 한 해 · 축하의 큰 지도 — 영역 이름 16칸과 핵심 목표만 글, 실천 64칸은 색만.
// L1: 홈 · 통계 · 한 해 액자의 작은 지도 — 글 없음.
// L3: 만다라트 탭의 글 지도 — 81칸 모두 글(실천 글은 먹, 칸의 색은 L2와 같다). 칸이 넓으면 글자도 칸에 비례해 커진다(mapTextScale).
// 표 이미지(ChartPoster)도 이 지도를 그린다 — 늘 밝은 토큰(tokens), 피드 크기 이름(textScale), 미리보기 배율(scale), 그림 한 장(picture).
// 칸의 약속: 가운데 = core · 영역 이름 = dye · 달성 = wash(L1 washL1) · 적은 칸 = tint · 빈 칸 = tile. 체크 · 오늘 표시는 없다.
// 대비 증가(iOS)를 켜면 세 상태를 옅은 색만으로 가르지 않는다 — 팔레트가 칠을 한 단씩 올리고(tokens moreContrast),
// 화면의 큰 지도(L2)는 달성 칸에 블록의 펜 체크를 긋는다(글 지도 L3는 달성한 글에 가운뎃줄). 꺼져 있으면 아무것도 달라지지 않는다.
// 그리기: 절대 자리 View 81개(Svg 없음 — 펜 체크도 두 획의 View). 자리는 폭마다 한 번(geometry), 칸 색은 mapKey가 같으면 다시 세지 않고,
// 칸 하나하나가 memo라 체크 하나에 바뀐 칸 하나만 다시 그려진다(§4.6).
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PixelRatio, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '../AppText';
import { usePalette, type M } from '../../theme/usePalette';
import type { Tokens } from '../../theme/tokens';
import { ROLE } from '../../theme/type';
import { useIncreaseContrast, useReducedMotion } from '../../lib/useReducedMotion';
import { useMsg } from '../../i18n/react';
import { lang } from '../../i18n';
import { areaLabel } from '../../lib/chartSpeech';
import { areaCounts, mapCells, mapKey, type MapCell } from '../../lib/mapCells';
import { CHART_POS, SLOT_INDEX } from '../../theme/chart';
import { BLOCK, TICK_PATH, mapGeometry, mapTextScale, scaleMapLabel, type MapLabelKind, type MapLevel, type MapTextKind, type Rect } from './geometry';
import type { Theme } from '../../types';

/** 처음 그릴 때 페이드(ms) — 동작 줄이기면 없음 */
export const MAP_FADE_MS = 220;

/** 지도가 고르는 색 — 화면의 팔레트(M) 또는 늘 같은 토큰 한 벌(표 이미지는 LIGHT) */
export type MapTokens = Pick<Tokens, 'core' | 'dye' | 'wash' | 'washL1' | 'tint' | 'tile' | 'onDye' | 'onCore' | 'ink' | 'dark'>;

export interface ColourMapProps {
  /** 여덟 영역(doc.themes) — 문서 통째가 아니라 이것만 넘긴다(다른 데가 바뀌어도 지도가 다시 그려지지 않게) */
  themes: readonly Theme[];
  /** 핵심 목표 — L2 가운데 칸의 글, 가운데 블록의 화면 읽기 이름. 넘기지 않으면 가운데 블록은 '가운데 블록'으로 읽는다 */
  goal?: string;
  /** 'L2'(기본) 이름과 목표가 든 큰 지도 · 'L1' 글 없는 작은 지도 · 'L3' 81칸 모두 글이 든 글 지도 */
  level?: MapLevel;
  /** 바깥 폭(pt) — L2 기본 342(본문 폭을 넘긴다), L1은 cell 대신 줄 수 있다 */
  width?: number;
  /** L1의 칸 크기(pt, 기본 20) — 바깥 = 9c + 6(c < 11이면 + 4) */
  cell?: number;
  /** 먹 테두리를 두를 칸 [줄, 칸](0~8) — '여기에 쓴다'(처음 화면의 다음 빈 칸 · 편집 중인 칸). 하나만 */
  focus?: readonly [number, number] | null;
  /** 오늘 할 일 'ti-ai' — 그리지 않고 화면 읽기의 '오늘 n칸'에만 쓴다 */
  todayKeys?: ReadonlySet<string>;
  /** 그중 오늘 한 칸 — 누를 수 없는 지도의 화면 읽기 말에만 */
  doneToday?: ReadonlySet<string>;
  /** 블록을 눌렀을 때 — 바깥 블록은 영역 번호(0~7), 가운데 블록은 'c'. 주면 블록 아홉이 각각 단추가 된다 */
  onPressBlock?: (b: number | 'c') => void;
  /** 블록 단추의 화면 읽기 도움말 */
  accessibilityHint?: string;
  /** 처음 그릴 때 220ms 페이드 */
  fade?: boolean;
  /**
   * 칸은 첫 화면이 그려진 다음 프레임에 — 지도 여러 장을 한 화면에 놓을 때(한 해: L2 하나 + L1 넷 ≈ 400 View, §4.6).
   * 그동안은 같은 크기의 빈 자리라 화면이 흔들리지 않는다
   */
  defer?: boolean;
  testID?: string;
  /** 블록 단추의 testID */
  blockTestID?: (b: number | 'c') => string | undefined;
  /** 칸 · 이름표의 색 — 기본은 화면의 팔레트(밝게 · 어둡게 · 대비 증가). 표 이미지는 늘 밝은 토큰(LIGHT) */
  tokens?: MapTokens;
  /** 실천 64칸을 모두 빈 칸으로 — 손으로 채울 빈 표(이름표와 핵심 목표만) */
  blank?: boolean;
  /**
   * 이름표 글자 배율 — 영역 이름 · 핵심 목표를 지도 칸에 맞춘 크기의 몇 배로(종류마다 줄 수 있다).
   * 표 이미지: 피드에서 읽히게 영역 이름 1.3 · 핵심 목표 13.5/11(lib/poster POSTER_LABEL). 줄은 화면의 지도와 같은 자리에서 끊긴다
   */
  textScale?: number | Readonly<Record<MapLabelKind, number>>;
  /**
   * 그리는 배율 — width(L1은 cell)의 지도를 이 배율로 그린다(표 이미지 미리보기). 이름표의 줄은 배율 1의 칸에서 나누고
   * 글자에 배율만 곱한다 — 미리보기가 찍히는 그림과 같은 자리에서 끊긴다. transform이 아니라 치수라 글자가 또렷하다
   */
  scale?: number;
  /** 배율 1의 칸 틈을 맞출 픽셀 배율 — 기본은 기기(표 이미지는 찍히는 그림의 2배). 다른 배율로 그리면 기기 픽셀에 맞춘다 */
  ratio?: number;
  /** 그림 한 장(표 이미지) — 기기의 글자 크기 설정을 따르지 않고, 화면 읽기 요소가 아니다(감싼 쪽이 읽는 말을 단다) */
  picture?: boolean;
  style?: StyleProp<ViewStyle>;
}

const NO_THEMES: readonly Theme[] = [];

/** 칸 하나 — 값이 모두 숫자 · 글자라 같으면 다시 그리지 않는다 */
const Tile = memo(function Tile({ x, y, w, h, r, bg }: { x: number; y: number; w: number; h: number; r: number; bg: string }) {
  return <View style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: r, backgroundColor: bg }} />;
});

/** 글의 종류 → 글자 역할 */
const LABEL_ROLE = { core: ROLE.mapCore, head: ROLE.mapHead, cell: ROLE.mapCell } as const;

/**
 * 영역 이름 · 핵심 목표 · (글 지도의) 실천 — 줄을 미리 나눈 글(geometry mapLabel)이라 기기마다 같은 자리에서 끊긴다.
 * fixed: 글자 크기 설정을 따르지 않는다. strike: 달성한 실천에 가운뎃줄(대비 증가의 글 지도 — 칠만으로 가르지 않게).
 * 좌우 여백(MAP_LABEL.pad)은 줄을 나눌 때 이미 뺐다 — 여기서 또 좁히지 않는다: 기기의 글꼴(가나 · 한자는 기기 글꼴로 그린다)이
 * 어림한 폭보다 조금 넓어도 그 여백 안에서 그려지고, 줄이 한 번 더 꺾여 말줄임표로 잘리지 않는다.
 */
const Label = memo(function Label({ x, y, w, h, text, fs, lh, ls, lines, color, kind, fixed, strike }: {
  x: number; y: number; w: number; h: number; text: string; fs: number; lh: number; ls: number; lines: number; color: string;
  kind: MapTextKind; fixed: boolean; strike?: boolean;
}) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute', left: x, top: y, width: w, height: h,
        alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      }}
    >
      <Text
        style={[
          LABEL_ROLE[kind],
          { fontSize: fs, lineHeight: lh, letterSpacing: ls, color, textAlign: 'center' },
          strike ? { textDecorationLine: 'line-through' } : null,
        ]}
        numberOfLines={Math.max(1, lines)}
        maxFontSizeMultiplier={1}
        allowFontScaling={fixed ? false : undefined}
        accessible={false}
      >
        {text}
      </Text>
    </View>
  );
});

/** 대비 증가의 펜 체크 — 칸 한 변의 이만큼, 칸 가운데에 */
const MAP_TICK = 0.36;
/** 블록의 펜 체크(geometry TICK_PATH)의 세 꼭짓점 — 시작 · 꺾이는 곳 · 끝(0~1 상자). 이 크기에서는 곡선과 곧은 두 획이 같아 보인다 */
const TICK_PTS = (() => {
  const n = (TICK_PATH.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  return [[n[0], n[1]], [n[6], n[7]], [n[12], n[13]]] as const;
})();

/** 달성 칸의 펜 체크(대비 증가, L2) — 한 변 s의 상자에 두 획(굵기 t, 둥근 끝)을 View로 긋는다 */
const MapTick = memo(function MapTick({ x, y, s, t, color }: { x: number; y: number; s: number; t: number; color: string }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y, width: s, height: s }}>
      {[0, 1].map((k) => {
        const [ax, ay] = TICK_PTS[k];
        const [bx, by] = TICK_PTS[k + 1];
        const dx = (bx - ax) * s;
        const dy = (by - ay) * s;
        const len = Math.hypot(dx, dy) + t;
        return (
          <View
            key={k}
            style={{
              position: 'absolute', left: ((ax + bx) / 2) * s - len / 2, top: ((ay + by) / 2) * s - t / 2, width: len, height: t,
              borderRadius: t / 2, backgroundColor: color, transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
            }}
          />
        );
      })}
    </View>
  );
});

/** 먹 테두리(고른 칸) — 칸 안쪽으로 */
const Ring = memo(function Ring({ x, y, w, h, r, t, color }: { x: number; y: number; w: number; h: number; r: number; t: number; color: string }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: r, borderWidth: t, borderColor: color }}
    />
  );
});

/** 블록 하나의 단추 — 누르는 동안 먹을 옅게 깐다 */
const BlockButton = memo(function BlockButton({ rect, b, r, ink, dark, label, hint, testID, onPress }: {
  rect: Rect; b: number | 'c'; r: number; ink: string; dark: boolean; label: string; hint?: string; testID?: string;
  onPress: (b: number | 'c') => void;
}) {
  const press = useCallback(() => onPress(b), [onPress, b]);
  return (
    <Pressable
      testID={testID}
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={({ pressed }) => [
        { position: 'absolute', left: rect.x, top: rect.y, width: rect.w, height: rect.h, borderRadius: r },
        pressed ? { backgroundColor: ink, opacity: dark ? 0.14 : 0.08 } : null,
      ]}
    />
  );
});

/** 칸 바탕 — 토큰 이름으로만 */
export function mapFill(c: MapCell, P: Pick<M | Tokens, 'core' | 'dye' | 'wash' | 'washL1' | 'tint' | 'tile'>, level: MapLevel): string {
  if (c.kind === 'core') return P.core;
  if (c.kind !== 'action') return P.dye[c.ti] ?? P.tile;
  if (c.state === 'done') return (level === 'L1' ? P.washL1 : P.wash)[c.ti] ?? P.tile;
  if (c.state === 'written') return P.tint[c.ti] ?? P.tile;
  return P.tile;
}

/** 블록(바깥 블록은 영역 번호, 가운데는 'c') → 3×3 자리(0~8) */
const slotOf = (b: number | 'c') => (b === 'c' ? 4 : CHART_POS[b]);

/**
 * 색 지도 — 크기는 바깥 폭 그대로(geometry.size). 기기 픽셀에 맞춘 자리라, 부르는 쪽은 지도를 온 픽셀에 놓는다
 * (가운데 놓기는 PixelRatio.roundToNearestPixel((폭 − size) / 2)).
 */
export const ColourMap = memo(function ColourMap({
  themes = NO_THEMES, goal, level = 'L2', width, cell, focus, todayKeys, doneToday, onPressBlock, accessibilityHint, fade, defer, testID, blockTestID,
  tokens, blank = false, textScale = 1, scale = 1, ratio: baseRatio, picture = false, style,
}: ColourMapProps) {
  const palette = usePalette();
  const P: MapTokens = tokens ?? palette;
  const m = useMsg();
  const l = lang();
  const reduced = useReducedMotion();
  const more = useIncreaseContrast();
  const device = PixelRatio.get();
  // 배율 1이면 주어진 픽셀 배율(기본 기기)에, 다른 배율이면 기기 픽셀에 칸 틈을 맞춘다
  const base = baseRatio ?? device;
  const ratio = scale === 1 ? base : device;
  const g = mapGeometry({ level, width: width != null ? width * scale : undefined, cell: cell != null ? cell * scale : undefined, ratio });
  // 이름표를 나누는 칸 — 배율 1의 지도(배율이 1이면 그리는 지도 그대로)
  const fit = scale === 1 ? g : mapGeometry({ level, width, cell, ratio: base });
  const L2 = level === 'L2';
  const L3 = level === 'L3';

  // 칸 값 — 상태(mapKey) · 이름 · 목표 · 오늘 목록이 같으면 다시 세지 않는다
  const key = mapKey({ themes });
  const names = themes.map((t) => t.title).join('\n');
  // 글 지도는 실천 글도 그린다 — 글이 바뀌면 다시 센다(mapKey는 상태만 본다)
  const words = L3 ? themes.map((t) => t.actions.map((a) => a.text).join('\u0001')).join('\n') : '';
  const cells = useMemo(
    () => mapCells({ themes, centerGoal: goal ?? '' }, todayKeys),
    [key, names, words, goal, todayKeys], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const tiles = useMemo(
    () => cells.map((c) => ({
      c, x: g.pos[c.col], y: g.pos[c.row], w: g.cells[c.col], h: g.cells[c.row],
      bg: blank && c.kind === 'action' ? P.tile : mapFill(c, P, level),
    })),
    [cells, g, P, level, blank],
  );

  // 대비 증가 — 화면의 큰 지도는 달성 칸에 펜 체크(칠만으로 가르지 않게). 표 이미지(tokens) · 빈 표 · 작은 지도는 그대로
  const ticks = useMemo(
    () => (more && L2 && !tokens && !blank ? tiles.filter((t) => t.c.kind === 'action' && t.c.state === 'done') : []),
    [more, L2, tokens, blank, tiles],
  );

  // 글 지도는 칸이 넓으면 글자도 함께 키운다(이름 · 목표 · 실천 모두 같은 배율)
  const wide = L3 ? mapTextScale(fit.nominal) : 1;
  const headK = (typeof textScale === 'number' ? textScale : textScale.head) * wide;
  const coreK = (typeof textScale === 'number' ? textScale : textScale.core) * wide;
  const labels = useMemo(() => {
    if (!L2 && !L3) return [];
    return cells
      .filter((c) => (L3 && !blank ? true : c.kind !== 'action') && c.text.trim())
      .map((c) => {
        const kind: MapTextKind = c.kind === 'core' ? 'core' : c.kind === 'action' ? 'cell' : 'head';
        const k = kind === 'core' ? coreK : kind === 'head' ? headK : wide;
        const lab = scaleMapLabel(c.text, kind, fit.cells[c.col], fit.cells[c.row], k, l);
        return { c, kind, x: g.pos[c.col], y: g.pos[c.row], w: g.cells[c.col], h: g.cells[c.row], lab };
      });
  }, [cells, g, fit, l, L2, L3, blank, headK, coreK, wide]);

  // 처음 그릴 때 페이드(축하 · 새 표) — 동작 줄이기면 처음부터 다 보인다
  const op = useRef(new Animated.Value(fade && !reduced ? 0 : 1)).current;
  useEffect(() => {
    if (!fade || reduced) { op.setValue(1); return; }
    const a = Animated.timing(op, { toValue: 1, duration: MAP_FADE_MS, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [fade, reduced, op]);

  // defer: 다음 프레임에 칸을 그린다(requestAnimationFrame — InteractionManager는 RN 0.85에서 지울 예정)
  const [shown, setShown] = useState(!defer);
  useEffect(() => {
    if (shown) return;
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, [shown]);

  const pressRef = useRef(onPressBlock);
  pressRef.current = onPressBlock;
  const onBlock = useCallback((b: number | 'c') => pressRef.current?.(b), []);

  // 화면 읽기 — 지도에는 실천 글이 없으니 이름표가 영역의 수를 말한다(chartSpeech areaLabel)
  const total = useMemo(() => cells.reduce((s, c) => s + (c.kind === 'action' && c.state === 'done' ? 1 : 0), 0), [cells]);
  const blockLabels = useMemo(() => {
    if (!onPressBlock) return null;
    const out: { b: number | 'c'; label: string }[] = [];
    for (let slot = 0; slot < 9; slot++) {
      const ti = SLOT_INDEX[slot];
      if (ti == null) {
        const core = goal == null ? m.chart.centerBlockSay : goal.trim() ? m.chart.coreSay({ goal: goal.trim() }) : m.chart.coreUnsetSay;
        out.push({ b: 'c', label: `${core}${m.chart.sep}${m.chart.doneOf64Say({ done: total })}` });
        continue;
      }
      const name = themes[ti]?.title.trim() || m.chart.areaN({ n: ti + 1 });
      const n = areaCounts(cells, ti);
      out.push({ b: ti, label: areaLabel(name, n.written, n.done, n.today, l) });
    }
    return out;
  }, [onPressBlock != null, cells, themes, goal, total, m, l]); // eslint-disable-line react-hooks/exhaustive-deps

  const imageLabel = useMemo(() => {
    if (onPressBlock || picture) return undefined;
    let n = 0;
    let did = 0;
    for (const c of cells) {
      if (!c.today) continue;
      n++;
      if (doneToday?.has(`${c.ti}-${c.ai}`)) did++;
    }
    return `${m.chart.markSay({ done: total })}${n > 0 ? m.chart.markTodaySay({ total: n, done: did }) : ''}`;
  }, [onPressBlock != null, picture, cells, doneToday, total, m]); // eslint-disable-line react-hooks/exhaustive-deps

  const ringT = Math.max(1, Math.round(1.5 * ratio)) / ratio;
  // 펜 체크 — 블록의 체크(13pt에 1.75)와 같은 비례, 선은 1.5pt 아래로 가늘어지지 않는다
  const tickS = PixelRatio.roundToNearestPixel(g.cells[0] * MAP_TICK);
  const tickT = Math.max(1, Math.round(Math.max(1.5, (tickS * BLOCK.tickStroke) / BLOCK.tick) * ratio)) / ratio;
  const f = focus ? cells[focus[0] * 9 + focus[1]] : null;

  return (
    <Animated.View
      testID={testID}
      accessible={!onPressBlock && !picture}
      accessibilityRole={onPressBlock || picture ? undefined : 'image'}
      accessibilityLabel={imageLabel}
      style={[{ width: g.size, height: g.size, opacity: op }, style]}
    >
      {shown && tiles.map((t) => (
        <Tile key={`${t.c.row}-${t.c.col}`} x={t.x} y={t.y} w={t.w} h={t.h} r={g.radius} bg={t.bg} />
      ))}
      {shown && ticks.map((t) => (
        <MapTick key={`t${t.c.row}-${t.c.col}`} x={t.x + (t.w - tickS) / 2} y={t.y + (t.h - tickS) / 2} s={tickS} t={tickT} color={palette.tick} />
      ))}
      {shown && labels.map((t) => (
        <Label
          key={`l${t.c.row}-${t.c.col}`}
          x={t.x} y={t.y} w={t.w} h={t.h}
          text={t.lab.text} fs={t.lab.fs * scale} lh={t.lab.lh * scale} ls={t.lab.letterSpacing * scale} lines={t.lab.lines}
          color={t.kind === 'core' ? P.onCore : t.kind === 'cell' ? P.ink : P.onDye}
          kind={t.kind}
          fixed={picture}
          strike={more && t.kind === 'cell' && t.c.state === 'done' && !tokens}
        />
      ))}
      {f && (
        <Ring x={g.pos[f.col]} y={g.pos[f.row]} w={g.cells[f.col]} h={g.cells[f.row]} r={g.radius} t={ringT} color={P.ink} />
      )}
      {blockLabels?.map(({ b, label }) => (
        <BlockButton
          key={`b${String(b)}`}
          rect={g.blocks[slotOf(b)]}
          b={b}
          r={g.radius}
          ink={P.ink}
          dark={P.dark}
          label={label}
          hint={accessibilityHint}
          testID={blockTestID?.(b)}
          onPress={onBlock}
        />
      ))}
    </Animated.View>
  );
});
