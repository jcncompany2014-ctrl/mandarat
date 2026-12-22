// 실천 시트(ActionSheet)의 판단과 글 — RN 의존 없는 순수 모듈(단위 테스트 대상).
import type { Action, MandaratDoc } from '../types';
import { doneOn, kindOf, perWeekOf, scheduledOn, weekDates, ymd, type DayState } from './routine';
import { KIND_LABEL, addDays, countInfo, kindLine } from './kinds';
import { dayBoxStates, type DayBox } from './marks';
import { msg, type Lang } from '../i18n';
import { liveRecord } from '../i18n/live';

/** 'YYYY-MM-DD' → 로컬 날짜 */
function toDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** '수' — 그 날의 요일 한 글자 */
export function dowOf(key: string, l?: Lang): string {
  return msg(l).fmt.dowNarrow({ i: toDate(key).getDay() });
}

/**
 * 제목 아래 한 줄 — 아래 블록이 이미 보여 주는 것(이번 주 n/m회, 7/12권, 마감)은 되풀이하지 않고 정한 것만.
 * 습관 '습관 · 월·수·금 반복' / '습관 · 주 3회' · 쌓기 '쌓기 · 한 번에 1권' · 목표치 '목표치 · 둘 다 닿으면 달성' · 한 번 '한 번' · 마음가짐 '마음가짐 · 한 주에 한 번'
 */
export function sheetSubtitle(
  doc: Pick<MandaratDoc, 'themes' | 'dayLog'>, ti: number, ai: number, today: Date, l?: Lang, spoken = false,
): string {
  const a = doc.themes[ti]?.actions[ai];
  if (!a) return '';
  const kind = kindOf(a);
  const m = msg(l).sheet;
  // 유형 이름은 kinds의 이름(KIND_LABEL — 지금 언어로 읽힌다). 이름과 정한 것은 sheet.kindPlan으로 잇는다
  // (ja는 괄호 — 요일 목록의 '・'와 같은 점으로 이으면 '習慣・月・水・金'이 한 목록으로 읽힌다)
  const name = KIND_LABEL[kind];
  if (kind === 'habit') {
    const line = kindLine(doc, ti, ai, today, l);
    // spoken: 화면 읽기 라벨용 — en '3x a week'를 '3 times a week'로
    const plan = spoken ? line?.planSpeech : line?.plan;
    return plan ? m.kindPlan({ name, plan }) : name;
  }
  if (kind === 'count') {
    const c = countInfo(a);
    return m.kindPlan({ name, plan: m.perStep({ n: c.step, unit: c.unit }) });
  }
  if (kind === 'target') {
    const n = a.targets?.length ?? 0;
    return n > 1 ? m.kindPlan({ name, plan: m.targetsAll({ n }) }) : name;
  }
  if (kind === 'mind') return m.kindPlan({ name, plan: m.onceAWeek });
  return name;
}

/** 이번 주 i번째 날(월 0 … 일 6)의 날짜 키 */
export function weekDayKey(today: Date, i: number): string {
  return ymd(weekDates(today)[i]);
}

/**
 * 이번 주 칸에서 눌러 기록을 남기거나 지울 수 있는 날인가 — 지난 날만(오늘은 위의 체크 줄이 맡는다),
 * 습관을 정한 날(since)부터. 글이 없는 칸·습관이 아닌 칸은 늘 거짓.
 */
export function canBackfill(a: Action | undefined, today: Date, i: number): boolean {
  if (!a || !a.text.trim() || kindOf(a) !== 'habit') return false;
  const day = weekDayKey(today, i);
  return day < ymd(today) && (!a.since || day >= a.since);
}

/** 지난 날 기록을 남기거나 지운 뒤의 알림 — '화요일에 한 걸로 남겼어요' / '화요일 기록을 지웠어요' */
export function backfillToast(day: string, nowDone: boolean, l?: Lang): string {
  const { sheet, fmt } = msg(l);
  const dow = fmt.dowLong({ i: toDate(day).getDay() });
  return nowDone ? sheet.backfillDone({ dow }) : sheet.backfillCleared({ dow });
}

/**
 * '어제도 했어요'를 보일까 — 어제가 습관을 정한 날 이후이고, 아직 기록이 없고,
 * (어제가 지난주라 이번 주 칸에 없거나 · 주 N회 습관이거나 · 어제가 하는 날이었을 때).
 * 보이면 어제 날짜 키, 아니면 null.
 */
export function yesterdayOffer(doc: Pick<MandaratDoc, 'themes' | 'dayLog'>, ti: number, ai: number, today: Date): string | null {
  const a = doc.themes[ti]?.actions[ai];
  if (!a || !a.text.trim() || kindOf(a) !== 'habit') return null;
  const y = addDays(ymd(today), -1);
  if (a.since && y < a.since) return null;
  if (doneOn(doc.dayLog, `${ti}-${ai}`, y)) return null;
  const lastWeek = y < weekDayKey(today, 0);
  return lastWeek || perWeekOf(a) > 0 || scheduledOn(a, toDate(y)) ? y : null;
}

/**
 * '어제도 했어요' 글자 동작을 보일까 — 어제가 지난주라 이번 주 일곱 칸에 없을 때만(월요일의 어제 = 지난 일요일).
 * 이번 주의 어제는 요일 칸을 눌러 남긴다(디자인 A sheet.png: 칸이 그 일을 맡아 따로 글자를 두지 않는다).
 */
export function yesterdayButton(doc: Pick<MandaratDoc, 'themes' | 'dayLog'>, ti: number, ai: number, today: Date): string | null {
  const y = yesterdayOffer(doc, ti, ai, today);
  return y && y < weekDayKey(today, 0) ? y : null;
}

/** 시트의 이번 주 일곱 칸 — 요일 칸의 모습(boxes), 화면 읽기에 쓸 날 상태(said), 남은 날 수(left) */
export interface SheetWeek {
  boxes: DayBox[];
  said: DayState[];
  left: number;
}

/**
 * 습관의 이번 주(routineWeek) → 시트의 요일 칸(디자인 A sheet.png: 지난날 · 오늘은 빈 칸, 앞날은 later, 오늘 점).
 * - 요일 습관은 lib/marks dayBoxStates 그대로(한 날 done · 누를 수 있는 지난날 · 오늘 · 놓친 날 open · 정해 둔 앞날 later · 쉬는 날 없음).
 * - 주 N회 습관은 routineWeek이 오늘(채웠으면) · 앞날을 'off'로 준다 — 시트에서는 아직 할 수 있는 날이라
 *   오늘은 open, 앞날은 later로 그리고 '오늘' · '예정'으로 읽는다(습관을 정한 날 전의 지난날은 그대로 없음).
 * - left: 오늘부터 일요일까지 아직 할 수 있는 날(open · later) — '남은 날 5일'. 오늘이 없는 주(todayIndex < 0)는 0.
 */
export function sheetWeek(
  states: readonly DayState[], todayIndex: number, weekly: boolean, canPress?: (i: number) => boolean,
): SheetWeek {
  const said = states.map((s, i): DayState => {
    if (!weekly || s !== 'off' || todayIndex < 0 || i < todayIndex) return s;
    return i === todayIndex ? 'today' : 'planned';
  });
  const boxes = dayBoxStates(said, canPress);
  const left = todayIndex < 0 ? 0 : boxes.slice(todayIndex).filter((b) => b === 'open' || b === 'later').length;
  return { boxes, said, left };
}

/** 이번 주 숫자 옆 한 마디 — 정한 만큼 다 했으면 '이번 주 몫을 다 했어요', 아니면 '남은 날 5일' */
export function weekNote(done: number, planned: number, left: number, l?: Lang): string {
  const m = msg(l).sheet;
  return planned > 0 && done >= planned ? m.weekMet : m.daysLeft({ n: left });
}

export type Postpone = 'tomorrow' | 'nextWeek';

/** 마감을 미루는 날수 */
export const POSTPONE_DAYS: Record<Postpone, number> = { tomorrow: 1, nextWeek: 7 };

/** 마감을 미루는 글자 버튼의 글 — 이름 · 화면 읽기 이름 · 옮긴 뒤 알림 */
export function postponeCopy(which: Postpone, l?: Lang): { label: string; a11y: string; toast: string } {
  const m = msg(l).sheet;
  return which === 'tomorrow'
    ? { label: m.postponeTomorrow, a11y: m.postponeTomorrowA11y, toast: m.postponeTomorrowToast }
    : { label: m.postponeNextWeek, a11y: m.postponeNextWeekA11y, toast: m.postponeNextWeekToast };
}

/**
 * 마감을 미루는 글자 버튼 — 이름 · 며칠 뒤 · 옮긴 뒤 알림(지금 언어로 읽히는 보기).
 * @deprecated POSTPONE_DAYS와 postponeCopy()를 쓴다 — V8-A가 지운다.
 */
export const POSTPONE: Readonly<Record<Postpone, { label: string; days: number; toast: string }>> = liveRecord(() => ({
  tomorrow: { label: postponeCopy('tomorrow').label, days: POSTPONE_DAYS.tomorrow, toast: postponeCopy('tomorrow').toast },
  nextWeek: { label: postponeCopy('nextWeek').label, days: POSTPONE_DAYS.nextWeek, toast: postponeCopy('nextWeek').toast },
}));

/** 마감 미루기를 보일까 — 다 하지 않은 한 번 칸의 마감이 오늘이거나 지났을 때 */
export function canPostpone(a: Action | undefined, today: Date): boolean {
  if (!a || kindOf(a) !== 'once' || a.done || !a.due) return false;
  return a.due <= ymd(today);
}

/** 미룬 마감 — 원래 마감이 아니라 오늘부터 센다(이미 지난 마감을 '내일'로 옮기면 정말 내일) */
export function postponedDue(today: Date, which: Postpone): string {
  return addDays(ymd(today), POSTPONE_DAYS[which]);
}

/** 쌓기 목표에 닿은 순간의 알림 — '12권 목표에 닿았어요' */
export function goalToast(goal: number, unit: string, l?: Lang): string {
  return msg(l).sheet.countGoal({ n: goal, unit });
}

/** 메모를 저장해야 하나 — 쓰던 글이 저장된 글과 다를 때만(같으면 문서를 건드리지 않는다) */
export function noteChanged(draft: string, saved: string | undefined): boolean {
  return draft !== (saved ?? '');
}

/** 마음가짐 지난 점수 막대의 첫 이름표 — 8주를 보이면 '7주 전'(이번 주가 0주 전) */
export function historyStartLabel(weeks: number, l?: Lang): string {
  return msg(l).sheet.weeksAgo({ n: Math.max(1, weeks - 1) });
}
