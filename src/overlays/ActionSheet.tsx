import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { Text, a11yLangProp } from '../components/AppText';
import { Button, QuietAction, Sheet, SheetHeader, useSheetDismiss } from '../components/common';
import { CheckBox, DayBoxes, Field, LinkRow, Row, Section } from '../components/kit';
import { Locator, WEEK_BARS, barHeight, weekMax } from '../components/chart';
import { Icon } from '../components/Icon';
import { Snackbar } from './Snackbar';
import { CountBar, RatingBoxes } from '../components/KindBits';
import { NUM, ROLE } from '../theme/type';
import { usePalette } from '../theme/usePalette';
import type { M } from '../theme/usePalette';
import { useUIActions, useUIState } from '../navigation/ui';
import { useMandarat, dateKey } from '../store/MandaratContext';
import { autoToday, doneOn, kindOf, perWeekOf, routineWeek, routineWeekCount, scheduleAt, weekDates, ymd } from '../lib/routine';
import { RATING_TEXT, configOf, countInfo, countWeekAdded, dateText, dueInfo, fmtNum, kindLine, ratingHistory, ratingOf } from '../lib/kinds';
import { targetGoalText, targetSpeech, targetsInfo, type TargetInfo } from '../lib/targets';
import { trendShape } from '../lib/targetTrend';
import { retargetFor } from '../lib/kindSuggest';
import { parseReading } from '../lib/amount';
import { useSnapshotUndo } from '../store/useSnapshotUndo';
import { weekDayActionLabel, weekDayLabel, weekStripSummary, weekdayIndex } from '../lib/marks';
import { whyAuto } from '../lib/pick';
import { fmtDateLong, fmtRange, noOrphan } from '../lib/text';
import { countNowSpeech, dueSpeech, weekCountSpeech } from '../lib/sheetSpeech';
import { announce } from '../lib/useReducedMotion';
import {
  backfillToast, canBackfill, canPostpone, goalToast, historyStartLabel, noteChanged, postponeCopy, postponedDue,
  sheetSubtitle, sheetWeek, weekDayKey, weekNote, yesterdayButton, type Postpone,
} from '../lib/actionSheet';
import { useMsg } from '../i18n/react';
import { check as checkHaptic, uncheck as uncheckHaptic, success, tap, warn } from '../lib/haptics';
import { TID } from '../lib/testIds';
import type { Action, Theme } from '../types';

/**
 * 실천 시트(디자인 A sheet.png · sheet.html · parts-sheets.js|css). 위에서부터:
 * 머리(위치 표 + '건강 / 실천 1/8' + 닫기) · 칸의 글(제목 26/36) + 정한 것 한 줄 · 오늘 했어요 체크 줄 ·
 * 이번 주(범위, '0/3회 남은 날 5일', 요일 일곱 칸) · 이 칸 달성하기 · 25분 집중하기 › · 칸 편집하기 › · 메모.
 * 쌓기는 체크 줄 자리에 빼기 · 더하기, 이번 주 자리에 쌓은 양과 막대. 마음가짐은 점수 낱칸(Segment tiles)과 지난 8주.
 * 목표치는 목표마다 한 묶음(이름 · 목표, 지금 값과 남은 만큼, 지난 값 그림, 적는 칸) — 한 칸에 둘을 적으면 둘 다 따로 적는다.
 * 한 번은 다 했어요 줄과 마감. 체크는 모두 앞쪽 24 상자 칸에, 오른쪽에는 꺾쇠만.
 */

/**
 * 본문 간격 — 머리 아래 제목 10, 제목과 정한 것 2, 첫 묶음(체크 줄 · 쌓기 단추 · 점수) 18,
 * 묶음 사이 24(.s-group), 묶음 이름 아래 8, 숫자 줄 30 높이 · 아래 8 · 숫자와 한 마디 사이 8(.s-week-say).
 */
const SP = { title: 10, meta: 2, first: 18, group: 24, groupHead: 8, sayH: 30, say: 8 } as const;
/** 쌓기 빼기 단추 — 큰 단추(Button 52)와 같은 높이의 둥근 tint 칸, 사이 10 */
const STEP = { size: 52, gap: 10, glyph: 20 } as const;
/** 정한 것 한 줄(저절로 담김)을 누르는 여유 — 18 높이 + 위아래 13 = 44 */
const META_HIT = 13;
/** 메모를 쓰다 멈추면 이만큼 뒤에 저장(ms) — 글자마다 문서 전체를 다시 쓰지 않게 */
const MEMO_IDLE = 600;
/** 메모 글자 수 상한 */
const MEMO_MAX = 300;
const MIND_WEEKS = 8;
/** 목표치의 지난 값 그림 — 높이 56(점이 잘리지 않게 안쪽 5), 꺾은선 2, 끝 점 3.5, 목표선은 점선 */
const TREND = { h: 56, pad: 5, line: 2, dot: 3.5, dash: '3 4', gap: 6 } as const;
/** 마감 미루기 글자 동작의 차례 — 내일로 · 다음 주로(.s-quiets 사이 14) */
const POSTPONES: readonly Postpone[] = ['tomorrow', 'nextWeek'];
const QUIETS_GAP = 14;

export function ActionSheet() {
  const { sheet } = useUIState();
  const { closeSheet } = useUIActions();
  const M = usePalette();
  if (!sheet) return null;
  return (
    // 시트에서 띄운 알림(담았어요 · 되돌리기 등)이 시트에 가려지지 않게, 시트 위 어두운 띠에 띄운다
    <Sheet
      M={M}
      onClose={closeSheet}
      ownClose
      pad
      header={<SheetHead M={M} ti={sheet.ti} ai={sheet.ai} />}
      overlay={<Snackbar placement="top" />}
    >
      <ActionSheetBody ti={sheet.ti} ai={sheet.ai} />
    </Sheet>
  );
}

// ── 머리 ─────────────────────────────────────────────────────────────────────

/**
 * 머리 줄(S.head, common SheetHeader) — 위치 표(36) + 인쇄된 두 줄('■ 건강' 먹 600 · '실천 1/8' print) + 닫기(44, 동그라미 없음).
 * 위치 표와 두 줄은 한 단추 — 누르면 그 영역 페이지로(화면 읽기는 '건강 영역, 실천 8칸 중 첫 번째 칸, 영역 보기').
 */
function SheetHead({ M, ti, ai }: { M: M; ti: number; ai: number }) {
  const { doc } = useMandarat();
  const { afterOverlays, go } = useUIActions();
  const dismiss = useSheetDismiss();
  const m = useMsg();
  const th = doc.themes[ti];
  const area = th?.title || m.sheet.areaFallback({ n: ti + 1 });
  // iOS는 시트 위에 시트를 띄우지 못한다 — 이 시트가 다 내려간 뒤에 연다(한 번에 한 장)
  const toArea = () => { dismiss(); afterOverlays(() => go('detail', ti)); };
  return (
    <SheetHeader
      M={M}
      leading={<Locator themes={doc.themes} block={ti} at={ai} />}
      title={area}
      area={ti}
      sub={m.sheet.headSub({ n: ai + 1 })}
      onPress={toArea}
      // 차트 칸·편집 창과 같은 고유어 서수 — '세 번째 칸'('3/8'은 날짜로 읽힌다)
      accessibilityLabel={m.sheet.headA11y({ area, ordinal: m.fmt.ordinalCell({ n: ai + 1 }) })}
    />
  );
}

// ── 본문 ─────────────────────────────────────────────────────────────────────

function ActionSheetBody({ ti, ai }: { ti: number; ai: number }) {
  const M = usePalette();
  const { openEditor, afterOverlays, showToast } = useUIActions();
  const dismiss = useSheetDismiss();
  const { doc } = useMandarat();
  const m = useMsg();
  const th = doc.themes[ti];
  const a = th.actions[ai];
  const now = new Date();
  const kind = kindOf(a);
  const text = a.text || m.sheet.actionFallback;
  const subtitle = sheetSubtitle(doc, ti, ai, now);
  const subtitleSay = sheetSubtitle(doc, ti, ai, now, undefined, true);
  const auto = autoToday(doc, ti, ai, now);

  // iOS는 시트 위에 시트를 띄우지 못한다 — 이 시트가 다 내려간 뒤에 연다(한 번에 한 장)
  const edit = () => { dismiss(); afterOverlays(() => openEditor({ kind: 'action', ti, ai })); };
  // 저절로 담긴 칸 — 왜 담겼는지 알려 준다(예전 '오늘 할 일에 담기 · 저절로 담겨 있어요' 줄을 누른 것과 같다)
  const explainAuto = () => showToast(whyAuto(doc, ti, ai, now) || m.sheet.todayAlready);

  return (
    <View>
      {/* 칸의 글 — 주인이 쓴 말이 제목. 눌러도 고친다 */}
      <Pressable
        onPress={edit}
        accessibilityRole="button"
        accessibilityLabel={m.sheet.titleA11y({ text, subtitle: subtitleSay })}
        {...a11yLangProp()}
        style={({ pressed }) => ({ marginTop: SP.title, opacity: pressed ? 0.6 : 1 })}
      >
        <Text style={[ROLE.title, { color: M.ink }]} lineBreakStrategyIOS="hangul-word">{noOrphan(text)}</Text>
      </Pressable>
      {auto ? (
        <Pressable
          onPress={explainAuto}
          accessibilityRole="button"
          accessibilityLabel={m.sheet.autoMeta}
          {...a11yLangProp()}
          accessibilityHint={m.sheet.todayAutoHint}
          hitSlop={{ top: META_HIT, bottom: META_HIT }}
          style={({ pressed }) => ({ marginTop: SP.meta, alignSelf: 'flex-start', opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={[ROLE.meta, { color: M.ink2 }]}>{`${subtitle}${m.core.dot}${m.sheet.autoMeta}`}</Text>
        </Pressable>
      ) : (
        // 정한 것은 제목의 이름표가 이미 읽는다
        <Text style={[ROLE.meta, { color: M.ink2, marginTop: SP.meta }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {subtitle}
        </Text>
      )}

      {kind === 'habit' && <HabitBlock M={M} th={th} ti={ti} ai={ai} />}
      {kind === 'count' && <CountBlock M={M} a={a} ti={ti} ai={ai} />}
      {kind === 'target' && <TargetBlock M={M} a={a} ti={ti} ai={ai} />}
      {kind === 'once' && <OnceBlock M={M} a={a} ti={ti} ai={ai} />}
      {kind === 'mind' && <MindBlock M={M} a={a} ti={ti} ai={ai} />}

      <SheetRows M={M} a={a} ti={ti} ai={ai} auto={auto} onEdit={edit} />

      <Memo M={M} ti={ti} ai={ai} saved={a.note} />
    </View>
  );
}

// ── 줄 ───────────────────────────────────────────────────────────────────────

/** 묶음(.s-group) — 위 24, 인쇄된 이름(label) 아래 8, 오른쪽에 인쇄된 글 하나(범위 등) */
function Group({ M, label, note, top = SP.group, children }: { M: M; label: string; note?: string; top?: number; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: top }}>
      <Section M={M} label={label} tone="label" note={note} style={{ marginBottom: SP.groupHead }} />
      {children}
    </View>
  );
}

/**
 * 체크 줄(A.row) — 앞쪽 24 상자 칸에 체크 칸, 제목(+ 안내 한 줄). 줄 전체가 체크 상자 버튼.
 * done: 내가 했다(영역 wash + 펜 획) · chosen: 이것으로 고름(오늘 할 일에 담기) · open: 빈 칸.
 */
function CheckRow({
  M, ti, state, title, meta, onPress, divider, testID, label, hint,
}: {
  M: M;
  ti: number;
  state: 'open' | 'done' | 'chosen';
  title: string;
  meta?: string;
  onPress: () => void;
  divider?: boolean;
  testID?: string;
  label: string;
  hint?: string;
}) {
  return (
    <Row
      M={M}
      title={title}
      meta={meta}
      lead={<CheckBox M={M} state={state} area={ti} />}
      divider={divider}
      onPress={onPress}
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: state !== 'open' }}
      aria-checked={state !== 'open'}
      accessibilityLabel={label}
      accessibilityHint={hint}
    />
  );
}

/** 숫자 줄(.s-week-say) — 큰 숫자(figureField) + 작은 단위 + 한 마디(meta). 기준선에 맞춘다 */
function Say({ M, figure, unit, note }: { M: M; figure: string; unit?: string; note: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', minHeight: SP.sayH, marginBottom: SP.say }}>
      <Text style={[ROLE.figureField, NUM, { color: M.ink }]}>{figure}</Text>
      {!!unit && <Text style={[ROLE.unit, { color: M.ink2 }]}>{unit}</Text>}
      <Text style={[ROLE.meta, { color: M.ink2, marginLeft: SP.say, flexShrink: 1 }]} numberOfLines={1}>{note}</Text>
    </View>
  );
}

type BlockProps = { M: M; ti: number; ai: number };

// ── 습관 ─────────────────────────────────────────────────────────────────────

/** 습관 — 오늘 했어요 체크 줄 + 이번 주(범위 · 0/3회 · 남은 날 · 요일 일곱 칸: 지난 날은 눌러서 남기기) */
function HabitBlock({ M, th, ti, ai }: BlockProps & { th: Theme }) {
  const { doc, toggleRoutineToday, toggleHabitOn } = useMandarat();
  const { showToast } = useUIActions();
  const m = useMsg();
  const now = new Date();
  const a = th.actions[ai];
  const key = `${ti}-${ai}`;
  const today = doneOn(doc.dayLog, key, dateKey(now));
  const week = routineWeekCount(doc, ti, ai, now);
  const states = routineWeek(doc, ti, ai, now);
  const todayIndex = weekdayIndex(now);
  const weekly = perWeekOf(scheduleAt(a, ymd(now))) > 0;
  const yesterday = yesterdayButton(doc, ti, ai, now);

  // 지난 날 하나를 남기거나 지운다 — 되돌리기는 같은 날을 한 번 더 뒤집는다
  const flip = useCallback((day: string, wasDone: boolean) => {
    if (wasDone) uncheckHaptic(); else checkHaptic();
    toggleHabitOn(ti, ai, day);
    showToast(backfillToast(day, !wasDone), { label: m.common.undo, onPress: () => toggleHabitOn(ti, ai, day) });
  }, [ti, ai, toggleHabitOn, showToast, m]);

  const statesRef = useRef(states);
  statesRef.current = states;
  const canPress = useCallback((i: number) => canBackfill(a, new Date(), i), [a]);
  const onPressDay = useCallback((i: number) => flip(weekDayKey(new Date(), i), statesRef.current[i] === 'done'), [flip]);
  const wk = sheetWeek(states, todayIndex, weekly, canPress);
  const note = weekNote(week.done, week.planned, wk.left);

  return (
    <View>
      <View style={{ marginTop: SP.first }}>
        <CheckRow
          M={M}
          ti={ti}
          state={today ? 'done' : 'open'}
          title={m.sheet.doneToday}
          label={m.sheet.doneToday}
          hint={m.sheet.checkHint}
          testID={TID.sheetCheck}
          onPress={() => { if (today) uncheckHaptic(); else checkHaptic(); toggleRoutineToday(ti, ai); }}
        />
      </View>
      <Group M={M} label={m.sheet.thisWeek} note={fmtRange(weekDates(now)[0])}>
        {/* '0/3'을 날짜로 읽지 않게 — 소리 말로 한 번에 */}
        <View accessible accessibilityLabel={[weekCountSpeech(week.done, week.planned), note].join(m.core.listSep)} {...a11yLangProp()}>
          <Say M={M} figure={m.sheet.weekFigure({ count: week.done, total: week.planned })} unit={m.sheet.weekUnit} note={note} />
        </View>
        <DayBoxes
          M={M}
          days={wk.boxes}
          area={ti}
          todayIndex={todayIndex}
          onPressDay={onPressDay}
          canPress={canPress}
          summary={weekStripSummary(wk.said, todayIndex)}
          dayLabel={(i) => (canPress(i) ? weekDayActionLabel(i, states[i] === 'done') : weekDayLabel(i, wk.said[i], i === todayIndex))}
        />
        {/* 이번 주 칸에 없는 어제(월요일의 어제 = 지난 일요일)만 글자 동작으로 */}
        {yesterday && (
          <QuietAction
            M={M}
            label={m.sheet.yesterdayToo}
            accessibilityLabel={m.sheet.yesterdayTooA11y}
            onPress={() => flip(yesterday, false)}
            style={{ alignSelf: 'flex-start' }}
          />
        )}
      </Group>
    </View>
  );
}

// ── 쌓기 ─────────────────────────────────────────────────────────────────────

/** 빼기 · 더하기 한 줄 — 쌓기와 목표치의 더하는 목표가 같이 쓴다 */
function StepButtons({ M, step, unit, empty, onAdd, top, testID }: {
  M: M; step: number; unit: string; empty: boolean; onAdd: (delta: number) => void; top: number; testID?: string;
}) {
  const m = useMsg();
  return (
    <View style={{ flexDirection: 'row', gap: STEP.gap, marginTop: top }}>
      <Pressable
        onPress={() => onAdd(-step)}
        disabled={empty}
        accessibilityRole="button"
        accessibilityLabel={m.sheet.countMinus({ n: step, unit })}
        {...a11yLangProp()}
        accessibilityState={{ disabled: empty }}
        style={({ pressed }) => ({
          width: STEP.size, height: STEP.size, borderRadius: STEP.size / 2, backgroundColor: M.tile,
          alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1,
        })}
      >
        <Icon name="minus" size={STEP.glyph} color={empty ? M.print : M.ink} />
      </Pressable>
      <Button M={M} label={m.sheet.countPlus({ n: step, unit })} onPress={() => onAdd(step)} style={{ flex: 1 }} testID={testID} />
    </View>
  );
}

/** 쌓기 — 체크 줄 자리에 빼기 · 더하기, 이번 주 자리에 지금까지(숫자 · 남은 양 · 막대, 이번 주 더한 만큼) */
function CountBlock({ M, a, ti, ai }: BlockProps & { a: Action }) {
  const { doc, addCount } = useMandarat();
  const { showToast } = useUIActions();
  const m = useMsg();
  const now = new Date();
  const c = countInfo(a, dateKey(now));
  const said = kindLine(doc, ti, ai, now)?.speech ?? countNowSpeech(fmtNum(c.goal), fmtNum(c.count), c.unit);
  const weekAdded = countWeekAdded(a, now);
  const add = (d: number) => {
    const before = c.count;
    const next = Math.max(0, before + d);
    addCount(ti, ai, d);
    if (d > 0 && before < c.goal && next >= c.goal) {
      // 목표에 닿은 순간은 이정표 — 촉감 하나만
      success();
      showToast(goalToast(c.goal, c.unit));
    } else if (d > 0) checkHaptic();
    else uncheckHaptic();
    // 눌러도 화면 읽기 초점은 버튼에 있다 — 바뀐 수를 한 번 읽어 준다
    announce(countNowSpeech(fmtNum(c.goal), fmtNum(next), c.unit));
  };
  const empty = c.count <= 0;
  return (
    <View>
      <StepButtons M={M} step={c.step} unit={c.unit} empty={empty} onAdd={add} top={SP.first} testID={TID.sheetCheck} />
      <Group M={M} label={m.sheet.countSoFar} note={m.sheet.countWeek({ n: weekAdded, unit: c.unit })}>
        <View accessible accessibilityLabel={m.sheet.countA11y({ said, pct: c.pct })} {...a11yLangProp()}>
          <Say
            M={M}
            figure={m.sheet.countFigure({ count: fmtNum(c.count), goal: fmtNum(c.goal) })}
            unit={c.unit}
            note={c.reached ? m.sheet.countReached : m.sheet.countLeft({ n: Math.max(0, c.goal - c.count), unit: c.unit })}
          />
          <CountBar M={M} pct={c.pct} area={ti} />
        </View>
      </Group>
    </View>
  );
}

// ── 목표치 ────────────────────────────────────────────────────────────────────

/**
 * 목표치 — 목표마다 한 묶음, 적은 차례대로. 하는 목표(앱 출시)는 체크 줄 하나로, 잇달아 있으면 한 묶음처럼 붙여 놓는다.
 * 모두 닿으면 칸이 달성되고, 다시 멀어지면 풀린다(targets.ts).
 */
function TargetBlock({ M, a, ti, ai }: BlockProps & { a: Action }) {
  const { getDoc, readTarget, addTarget, checkTarget } = useMandarat();
  const { showToast } = useUIActions();
  const m = useMsg();
  const today = dateKey(new Date());
  const info = targetsInfo(a, today);

  /** 바꾼 뒤 — 새로 닿았으면 이정표(촉감 + 알림), 아니면 plain. 지금 값을 한 번 읽어 준다 */
  const settle = (id: string, plain: string | null, undo?: () => void) => {
    const next = targetsInfo(getDoc().themes[ti].actions[ai], today);
    const was = info.items.find((x) => x.t.id === id);
    const now = next.items.find((x) => x.t.id === id);
    const action = undo ? { label: m.common.undo, onPress: undo } : undefined;
    if (now?.met && !was?.met) {
      success();
      showToast(next.all ? m.sheet.targetsHit({ n: next.total }) : m.sheet.targetHit({ name: now.t.name }), action);
    } else if (plain) showToast(plain, action);
    if (now) announce(targetSpeech(now));
  };

  return (
    <View>
      {info.items.map((x, i) => {
        const { t } = x;
        const name = t.name || (info.total > 1 ? m.sheet.targetN({ n: i + 1 }) : '');
        if (t.mode === 'check') {
          const joined = i > 0 && info.items[i - 1].t.mode === 'check';
          return (
            <View key={t.id} style={{ marginTop: joined ? 0 : i === 0 ? SP.first : SP.group }}>
              <CheckRow
                M={M}
                ti={ti}
                state={x.met ? 'done' : 'open'}
                title={name || m.sheet.onceDone}
                label={name || m.sheet.onceDone}
                hint={m.sheet.checkHint}
                divider={joined}
                testID={i === 0 ? TID.sheetCheck : undefined}
                onPress={() => {
                  if (x.met) uncheckHaptic(); else checkHaptic();
                  checkTarget(ti, ai, t.id);
                  settle(t.id, null);
                }}
              />
            </View>
          );
        }
        const goal = m.kinds.targetPlan({ goal: targetGoalText(t) });
        return (
          <Group key={t.id} M={M} label={name || goal} note={name ? goal : undefined} top={i === 0 ? SP.first : SP.group}>
            {t.mode === 'sum' ? (
              <TargetSum
                M={M}
                x={x}
                ti={ti}
                testID={i === 0 ? TID.sheetCheck : undefined}
                onAdd={(d) => {
                  if (d > 0) checkHaptic(); else uncheckHaptic();
                  addTarget(ti, ai, t.id, d);
                  settle(t.id, null);
                }}
              />
            ) : (
              <TargetLevel
                M={M}
                x={x}
                ti={ti}
                name={name || a.text}
                testID={i === 0 ? TID.sheetCheck : undefined}
                onLog={(v) => {
                  const before = x.today ?? null;
                  checkHaptic();
                  readTarget(ti, ai, t.id, v);
                  settle(t.id, m.sheet.targetLogged({ name: t.name, amount: m.kinds.amount({ n: v, unit: t.unit ?? '' }) }), () => readTarget(ti, ai, t.id, before));
                }}
                onClear={() => {
                  const before = x.today;
                  uncheckHaptic();
                  readTarget(ti, ai, t.id, null);
                  settle(t.id, m.sheet.targetCleared, before === undefined ? undefined : () => readTarget(ti, ai, t.id, before));
                }}
              />
            )}
          </Group>
        );
      })}
    </View>
  );
}

/** 더하는 목표 — 지금까지 / 목표 · 남은 만큼, 막대, 빼기 · 더하기(쌓기와 같은 단추) */
function TargetSum({ M, x, ti, onAdd, testID }: { M: M; x: TargetInfo; ti: number; onAdd: (delta: number) => void; testID?: string }) {
  const m = useMsg();
  const { t } = x;
  const unit = t.unit ?? '';
  const step = t.step ?? 1;
  const cur = x.cur ?? 0;
  return (
    <View>
      <View accessible accessibilityLabel={m.sheet.countA11y({ said: targetSpeech(x), pct: x.pct })} {...a11yLangProp()}>
        <Say
          M={M}
          figure={m.sheet.countFigure({ count: fmtNum(cur), goal: fmtNum(t.goal) })}
          unit={unit}
          note={x.met ? m.sheet.countReached : m.sheet.countLeft({ n: x.left, unit })}
        />
        <CountBar M={M} pct={x.pct} area={ti} />
      </View>
      <StepButtons M={M} step={step} unit={unit} empty={cur <= (t.base ?? 0)} onAdd={onAdd} top={SP.first} testID={testID} />
    </View>
  );
}

/** 재는 목표 — 지금 값 · 남은 만큼, 지난 값 그림(두 번부터), 오늘 잰 값을 적는 칸. 오늘 다시 적으면 오늘 것이 바뀐다 */
function TargetLevel({ M, x, ti, name, onLog, onClear, testID }: {
  M: M; x: TargetInfo; ti: number; name: string; onLog: (v: number) => void; onClear: () => void; testID?: string;
}) {
  const m = useMsg();
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const { t, cur, last } = x;
  const unit = t.unit ?? '';
  const say = (n: number) => m.kinds.amount({ n, unit });

  const log = () => {
    const v = parseReading(text);
    if (v === undefined) {
      warn();
      setBad(true);
      announce(m.sheet.targetNumbers);
      return;
    }
    setText('');
    setBad(false);
    onLog(v);
  };

  const state = x.met ? m.sheet.countReached : m.sheet.countLeft({ n: x.left, unit });
  // 그림이 없을 때만 언제 잰 값인지 적는다 — 그림에는 마지막 날이 아래에 적혀 있다
  const when = last && x.today === undefined && x.points.length < 2 ? m.sheet.targetWhen({ date: dateText(last) }) : '';
  return (
    <View>
      {cur !== undefined && (
        <View accessible accessibilityLabel={[targetSpeech(x), state, when].filter(Boolean).join(m.core.listSep)} {...a11yLangProp()}>
          <Say M={M} figure={fmtNum(cur)} unit={unit} note={[state, when].filter(Boolean).join(m.core.dot)} />
        </View>
      )}
      <TargetTrend M={M} x={x} ti={ti} speech={x.first !== undefined && cur !== undefined ? m.sheet.targetTrend({ n: x.points.length, first: say(x.first), last: say(cur) }) : ''} />
      <Field
        M={M}
        variant="small"
        value={text}
        onChangeText={(v) => { setText(v); setBad(false); }}
        // 목표가 음수인 값(수익률 · 디옵터)은 숫자 키패드에 빼기가 없다
        keyboardType={t.goal < 0 || (cur ?? 0) < 0 ? 'numbers-and-punctuation' : 'decimal-pad'}
        placeholder={unit ? `${m.sheet.targetPlaceholder}${m.core.dot}${unit}` : m.sheet.targetPlaceholder}
        accessibilityLabel={m.sheet.targetInputA11y({ name, unit })}
        accessibilityHint={bad ? m.sheet.targetNumbers : undefined}
        maxLength={12}
        returnKeyType="done"
        onSubmitEditing={text.trim() ? log : undefined}
        inputStyle={NUM}
        testID={testID}
        button={{ label: m.sheet.targetLog, onPress: log, disabled: !text.trim(), accessibilityLabel: m.sheet.targetLogA11y({ name }), testID: testID ? TID.sheetLog : undefined }}
      />
      {bad && <Text style={[ROLE.noteSheet, { color: M.ink, marginTop: SP.groupHead }]} accessibilityLiveRegion="polite">{m.sheet.targetNumbers}</Text>}
      {x.today !== undefined && (
        <QuietAction M={M} label={m.sheet.targetClear} accessibilityLabel={m.sheet.targetClearA11y({ name })} onPress={onClear} style={{ alignSelf: 'flex-start' }} />
      )}
    </View>
  );
}

/** 지난 값 그림 — 영역 색 꺾은선과 마지막 값의 점, 목표 높이에 점선 하나. 아래에 처음 · 마지막 날. 두 번 재기 전에는 그리지 않는다 */
function TargetTrend({ M, x, ti, speech }: { M: M; x: TargetInfo; ti: number; speech: string }) {
  const [w, setW] = useState(0);
  if (x.points.length < 2) return null;
  const s = trendShape(x.points, x.t.goal, w, TREND.h, TREND.pad);
  const end = s?.dots[s.dots.length - 1];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={speech} {...a11yLangProp()} style={{ marginBottom: SP.first }} onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}>
      <View style={{ height: TREND.h }}>
        {s && end && (
          <Svg width={w} height={TREND.h}>
            <Line x1={0} x2={w} y1={s.goalY} y2={s.goalY} stroke={M.printMid} strokeWidth={1} strokeDasharray={TREND.dash} />
            <Polyline points={s.dots.map((d) => `${d.x},${d.y}`).join(' ')} fill="none" stroke={M.dye[ti]} strokeWidth={TREND.line} strokeLinejoin="round" strokeLinecap="round" />
            <Circle cx={end.x} cy={end.y} r={TREND.dot} fill={M.dye[ti]} />
          </Svg>
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: TREND.gap }}>
        <Text style={[ROLE.label, { color: M.print }]}>{dateText(x.points[0].day)}</Text>
        <Text style={[ROLE.label, { color: M.ink }]}>{dateText(x.points[x.points.length - 1].day)}</Text>
      </View>
    </View>
  );
}

// ── 한 번 ────────────────────────────────────────────────────────────────────

/** 한 번 — 다 했어요 체크 줄 + 마감(지났거나 오늘이면 내일로 · 다음 주로). 마감이 없으면 아래 줄 묶음의 '마감 정하기' */
function OnceBlock({ M, a, ti, ai }: BlockProps & { a: Action }) {
  const { toggleDone, setActionConfig } = useMandarat();
  const { showToast } = useUIActions();
  const m = useMsg();
  const now = new Date();
  const due = dueInfo(a, now);
  const late = canPostpone(a, now);

  const postpone = (which: Postpone) => {
    const before = configOf(a);
    checkHaptic();
    setActionConfig(ti, ai, { ...before, due: postponedDue(new Date(), which) });
    showToast(postponeCopy(which).toast, { label: m.common.undo, onPress: () => setActionConfig(ti, ai, before) });
  };

  return (
    <View>
      <View style={{ marginTop: SP.first }}>
        <CheckRow
          M={M}
          ti={ti}
          state={a.done ? 'done' : 'open'}
          title={m.sheet.onceDone}
          label={m.sheet.onceDone}
          hint={m.sheet.checkHint}
          testID={TID.sheetCheck}
          onPress={() => { if (a.done) uncheckHaptic(); else checkHaptic(); toggleDone(ti, ai); }}
        />
      </View>
      {due && (
        <Group M={M} label={m.sheet.due}>
          <Text
            // 묶음 이름이 이미 '마감'이라 보이는 줄에는 날짜와 남은 날만 적는다(읽는 말은 '마감'까지)
            style={[ROLE.body, NUM, { color: M.ink }]}
            accessibilityLabel={a.done ? m.sheet.dueOn({ date: fmtDateLong(due.date) }) : `${fmtDateLong(due.date)}, ${dueSpeech(due.days)}`}
          >
            {a.done ? fmtDateLong(due.date) : `${fmtDateLong(due.date)}${m.core.dot}${m.sheet.dueIn({ days: due.days })}`}
          </Text>
          {late && (
            <View style={{ flexDirection: 'row', gap: QUIETS_GAP }}>
              {POSTPONES.map((w) => {
                const t = postponeCopy(w);
                return <QuietAction key={w} M={M} label={t.label} accessibilityLabel={t.a11y} onPress={() => postpone(w)} />;
              })}
            </View>
          )}
        </Group>
      )}
    </View>
  );
}

// ── 마음가짐 ──────────────────────────────────────────────────────────────────

/** 마음가짐 — 체크 줄 자리에 이번 주 점수(Segment 낱칸 1~5), 이번 주 자리에 지난 8주 막대 */
function MindBlock({ M, a, ti, ai }: BlockProps & { a: Action }) {
  const { rateMind } = useMandarat();
  const m = useMsg();
  const now = new Date();
  const score = ratingOf(a, now);
  const hist = ratingHistory(a, now, MIND_WEEKS);
  const max = weekMax(hist.map((h) => h.score));
  const last = hist.length - 1;
  return (
    <View>
      <Group M={M} label={m.sheet.mindAsk} top={SP.first}>
        <RatingBoxes M={M} value={score} label={m.sheet.mindScore} onRate={(s) => rateMind(ti, ai, s)} fill />
        <Text style={[ROLE.noteSheet, { color: M.print, marginTop: SP.groupHead }]}>{score ? RATING_TEXT[score] : m.sheet.mindPrompt}</Text>
      </Group>
      <Group M={M} label={m.sheet.mindRecent({ n: MIND_WEEKS })}>
        {/* 지난 8주 — 점수만큼 높이(이번 주 막대 WeekBars와 같은 그림: 이번 주 먹, 지난 주 printMid, 매기지 않은 주는 점) */}
        <View
          accessible
          accessibilityLabel={m.sheet.mindHistory({ n: MIND_WEEKS, list: hist.map((h) => (h.score ? m.sheet.mindPoint({ n: h.score }) : m.sheet.mindNone)).join(m.core.listSep) })}
          {...a11yLangProp()}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: WEEK_BARS.top }}>
            {hist.map((h, i) => (
              <View key={h.week} style={{ flex: 1, alignItems: 'center' }}>
                {h.score > 0 ? (
                  <View style={{ width: WEEK_BARS.bar, height: barHeight(h.score, max), borderRadius: WEEK_BARS.radius, backgroundColor: i === last ? M.ink : M.printMid }} />
                ) : (
                  <View style={{ width: WEEK_BARS.later, height: WEEK_BARS.later, borderRadius: WEEK_BARS.later / 2, backgroundColor: M.printMid }} />
                )}
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: WEEK_BARS.gapDay }}>
            <Text style={[ROLE.label, { color: M.print }]}>{historyStartLabel(MIND_WEEKS)}</Text>
            <Text style={[ROLE.label, { color: M.ink }]}>{m.sheet.thisWeek}</Text>
          </View>
        </View>
      </Group>
    </View>
  );
}

// ── 아래 줄들 ─────────────────────────────────────────────────────────────────

/**
 * 아래 줄 묶음(.a-list, 위 24) — 체크 줄 먼저, 여는 줄(꺾쇠) 나중:
 * 목표 2개로 나눠 적기 ›(글과 다르게 쌓기로 읽힌 칸 — 한 번 누르면 목표치로, 되돌릴 수 있다) · 마감 정하기 ›(마감 없는 한 번) · 오늘 할 일에 담기(저절로 담기지 않을 때, 고름 칸) · 이 칸 달성하기(습관 · 마음가짐) ·
 * 25분 집중하기 ›(마음가짐 빼고) · 칸 편집하기 ›. 줄 사이 머리카락 선은 글이 시작하는 x 38부터.
 */
function SheetRows({ M, a, ti, ai, auto, onEdit }: BlockProps & { a: Action; auto: boolean; onEdit: () => void }) {
  const { doc, toggleToday, inToday, toggleDone, setActionConfig } = useMandarat();
  const { showToast, startFocus } = useUIActions();
  const undoable = useSnapshotUndo();
  const m = useMsg();
  const kind = kindOf(a);
  const key = `${ti}-${ai}`;
  const onToday = inToday(key);
  const daily = kind !== 'mind';
  // 목표치는 모두 닿으면 스스로 달성된다 — 그 전에 달성해 둔 칸만 풀 수 있게 보인다
  const achievable = kind === 'habit' || kind === 'mind' || (kind === 'target' && a.done && !targetsInfo(a).all);
  const better = retargetFor(a);

  const handleToday = () => {
    if (onToday) uncheckHaptic(); else checkHaptic();
    toggleToday(key);
    showToast(onToday ? m.sheet.todayRemoved : m.sheet.todayAdded, { label: m.common.undo, onPress: () => toggleToday(key) });
  };

  const retarget = () => {
    if (!better) return;
    tap();
    const snapshot = doc;
    setActionConfig(ti, ai, better.cfg);
    undoable(m.sheet.retargeted({ n: better.targets.length }), snapshot);
  };

  const rows: ((divider: boolean) => React.ReactElement)[] = [];
  if (better) {
    const list = better.targets.map((t) => [t.name, targetGoalText(t)].filter(Boolean).join(' ')).join(m.core.dot);
    rows.push((divider) => (
      <LinkRow key="retarget" M={M} glyph="chart" title={m.sheet.retarget({ n: better.targets.length })} meta={list} onPress={retarget} testID={TID.sheetRetarget} divider={divider} />
    ));
  }
  if (kind === 'once' && !a.due) {
    rows.push((divider) => (
      <LinkRow key="due" M={M} glyph="calendar" title={m.sheet.setDueRow} meta={m.sheet.noDue} accessibilityLabel={m.sheet.noDueA11y} onPress={onEdit} divider={divider} />
    ));
  }
  if (daily && !auto) {
    rows.push((divider) => (
      <CheckRow key="today" M={M} ti={ti} state={onToday ? 'chosen' : 'open'} title={m.sheet.todayRow} label={m.sheet.todayRow} onPress={handleToday} divider={divider} />
    ));
  }
  if (achievable) {
    const sub = a.done ? m.sheet.unachieveHint : kind === 'habit' ? m.sheet.achieveHabitHint : m.sheet.achieveMindHint;
    rows.push((divider) => (
      <CheckRow
        key="done"
        M={M}
        ti={ti}
        state={a.done ? 'done' : 'open'}
        title={a.done ? m.sheet.achieved : m.sheet.achieve}
        meta={sub}
        label={m.sheet.achieveA11y}
        hint={sub}
        divider={divider}
        onPress={() => { if (a.done) uncheckHaptic(); else checkHaptic(); toggleDone(ti, ai); }}
      />
    ));
  }
  if (daily) {
    rows.push((divider) => (
      <LinkRow key="focus" M={M} glyph="focus" title={m.sheet.focusRow} onPress={() => { checkHaptic(); startFocus(ti, ai); }} testID={TID.sheetFocus} divider={divider} />
    ));
  }
  rows.push((divider) => (
    <LinkRow key="edit" M={M} glyph="pencil" title={m.sheet.editRow} onPress={onEdit} testID={TID.sheetEdit} divider={divider} />
  ));
  return <View style={{ marginTop: SP.group }}>{rows.map((r, i) => r(i > 0))}</View>;
}

// ── 메모 ─────────────────────────────────────────────────────────────────────

/**
 * 메모(S.memo) — '메모' 이름 아래 tile 칸(모서리 12, 84 이상, 쓴 만큼 자란다).
 * 쓰는 동안은 시트 안에만 두고(글자마다 문서를 다시 쓰지 않게), 저장된 글과 다를 때만
 * 멈춘 뒤 600ms · 입력을 떠날 때 · 시트가 닫힐 때 저장한다.
 */
function Memo({ M, ti, ai, saved }: { M: M; ti: number; ai: number; saved: string }) {
  const { setActionNote } = useMandarat();
  const m = useMsg();
  const [draft, setDraft] = useState(saved ?? '');
  const draftRef = useRef(draft);
  const savedRef = useRef(saved);
  savedRef.current = saved;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const writeRef = useRef(setActionNote);
  writeRef.current = setActionNote;

  const commit = useCallback(() => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (noteChanged(draftRef.current, savedRef.current)) writeRef.current(ti, ai, draftRef.current);
  }, [ti, ai]);

  // 시트가 닫혀 사라질 때 남은 글을 저장한다
  useEffect(() => commit, [commit]);

  const onChange = (v: string) => {
    setDraft(v);
    draftRef.current = v;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(commit, MEMO_IDLE);
  };

  return (
    <Group M={M} label={m.sheet.memo}>
      <Field
        M={M}
        variant="memo"
        value={draft}
        onChangeText={onChange}
        onBlur={commit}
        accessibilityLabel={m.sheet.memo}
        placeholder={m.sheet.memoPlaceholder}
        maxLength={MEMO_MAX}
        scrollEnabled={false}
        // 웹: 둥근 tile 칸이라 포커스 밑줄(lib/webStyle)을 긋지 않는다 — 칸 아래 모서리에 걸린 금줄로 보인다
        {...(Platform.OS === 'web' ? ({ dataSet: { ruled: '1' } } as object) : null)}
      />
    </Group>
  );
}
