// 'sheet' 이름공간 — 실천 시트 · 오늘 줄의 체크 · 64칸 축하 페이지(X-C, docs/v2/plan.md 부록 B).
// 숫자는 groupNum으로 묶는다(src/lib/text.ts fmtNum과 같은 결과). 단위(unit)는 사용자가 적은 글 그대로 숫자에 붙인다.
import { groupNum } from '../num';
import { josa } from './josa';
import type { Namespace } from '../types';

type Amount = { n: number; unit: string };
const amt = ({ n, unit }: Amount) => `${groupNum(n)}${unit}`;

export default {
  // ── 실천 시트 머리 ──
  /** 영역 이름이 비었을 때 — '영역 3' */
  areaFallback: ({ n }: { n: number }) => `영역 ${n}`,
  /** 머리(작은 3×3 + 영역 이름) 버튼 — ordinal은 fmt.ordinalCell('세 번째 칸'). '실천 3/8'을 말로: '실천 8칸 중 세 번째 칸' */
  headA11y: ({ area, ordinal }: { area: string; ordinal: string }) => `${area} 영역, 실천 8칸 중 ${ordinal}, 영역 보기`,
  /** 머리 둘째 줄 — '실천 3/8'(화면 읽기는 headA11y가 서수로 읽는다) */
  headSub: ({ n }: { n: number }) => `실천 ${n}/8`,
  /** 실천 글이 비었을 때 */
  actionFallback: '실천',
  titleA11y: ({ text, subtitle }: { text: string; subtitle: string }) => `${text}, ${subtitle}, 글과 유형 고치기`,
  /** 제목 아래 한 줄 — 쌓기 '한 번에 1권' · 마음가짐 '한 주에 한 번' (앞의 유형 이름은 kinds의 이름) */
  perStep: (p: Amount) => `한 번에 ${amt(p)}`,
  onceAWeek: '한 주에 한 번',
  /** 시트 제목 아래 — 유형 이름과 정한 것 '습관 · 월·수·금 반복' */
  kindPlan: ({ name, plan }: { name: string; plan: string }) => `${name} · ${plan}`,
  /** 저절로 담기는 칸이면 제목 아래 한 줄 끝에 — 누르면 왜 담겼는지 알려 준다(todayAutoHint) */
  autoMeta: '오늘 할 일에 저절로 담겨요',

  // ── 체크 줄 · 습관 ──
  checkHint: '다시 누르면 해제돼요',
  doneToday: '오늘 했어요',
  thisWeek: '이번 주',
  /** 이번 주 숫자 — '0/3' + 단위 '회'(작게) */
  weekFigure: ({ count, total }: { count: number; total: number }) => `${count}/${total}`,
  weekUnit: '회',
  /** 이번 주 숫자 옆 — 오늘부터 일요일까지 아직 할 수 있는 날 */
  daysLeft: ({ n }: { n: number }) => (n > 0 ? `남은 날 ${n}일` : '남은 날 없음'),
  /** 이번 주 정한 만큼 다 했을 때 */
  weekMet: '이번 주 몫을 다 했어요',
  yesterdayToo: '어제도 했어요',
  yesterdayTooA11y: '어제도 했어요, 어제 기록 남기기',
  /** 지난 날을 눌러 남기거나 지웠을 때 — dow는 fmt.dowLong('화요일') */
  backfillDone: ({ dow }: { dow: string }) => `${dow}에 한 걸로 남겼어요`,
  backfillCleared: ({ dow }: { dow: string }) => `${dow} 기록을 지웠어요`,

  // ── 쌓기 ──
  countPlus: (p: Amount) => `${amt(p)} 더하기`,
  countMinus: (p: Amount) => `${amt(p)} 빼기`,
  /** 쌓은 양 묶음의 이름 */
  countSoFar: '지금까지',
  /** 쌓은 양 숫자 — '7/12' + 단위(작게). 수는 fmtNum으로 적은 글 */
  countFigure: ({ count, goal }: { count: string; goal: string }) => `${count}/${goal}`,
  /** 큰 숫자 묶음 — said는 kindLine의 읽을 말 */
  countA11y: ({ said, pct }: { said: string; pct: number }) => `지금까지 ${said}, ${pct}%`,
  countWeek: (p: Amount) => `이번 주 +${amt(p)}`,
  countReached: '목표에 닿았어요',
  countLeft: (p: Amount) => `${amt(p)} 남았어요`,
  /** 쌓기 목표에 닿은 순간 — '12권 목표에 닿았어요' */
  countGoal: (p: Amount) => `${amt(p)} 목표에 닿았어요`,
  /** 오늘 줄의 '+1권' 버튼 */
  plusShort: (p: Amount) => `+${amt(p)}`,

  // ── 목표치 — 목표마다 한 묶음(이름 · 지금 값 · 적는 칸) ──
  /** 제목 아래 — '둘 다 닿으면 달성' · '3개 모두 닿으면 달성' */
  targetsAll: ({ n }: { n: number }) => (n === 2 ? '둘 다 닿으면 달성' : `${n}개 모두 닿으면 달성`),
  /** 이름이 빈 목표의 묶음 이름 — '목표 2' */
  targetN: ({ n }: { n: number }) => `목표 ${n}`,
  targetNone: '아직 적은 값이 없어요',
  targetPlaceholder: '오늘 잰 값',
  targetInputA11y: ({ name, unit }: { name: string; unit: string }) => `${name} 오늘 잰 값${unit ? `, 단위 ${unit}` : ''}`,
  targetLog: '적기',
  targetLogA11y: ({ name }: { name: string }) => `${name} 적기`,
  targetClear: '오늘 적은 값 지우기',
  targetClearA11y: ({ name }: { name: string }) => `${name} 오늘 적은 값 지우기`,
  targetNumbers: '숫자만 적어 주세요',
  /** 적은 뒤 — '체지방 12.5%로 적었어요' */
  targetLogged: ({ name, amount }: { name: string; amount: string }) => `${name ? `${name} ` : ''}${josa(amount, '으로/로')} 적었어요`,
  targetCleared: '오늘 적은 값을 지웠어요',
  /** 목표 하나에 닿은 순간 */
  targetHit: ({ name }: { name: string }) => (name ? `${name} 목표에 닿았어요` : '목표에 닿았어요'),
  /** 모두 닿은 순간 */
  targetsHit: ({ n }: { n: number }) => (n === 1 ? '목표에 닿아 칸이 달성됐어요' : `목표 ${n}개에 모두 닿아 칸이 달성됐어요`),
  /** 마지막에 잰 날 — '12월 20일에 잰 값' */
  targetWhen: ({ date }: { date: string }) => `${date}에 잰 값`,
  /** 지난 값 그림을 읽는 말 — '지난 값 5번, 14%에서 12.5%로' */
  targetTrend: ({ n, first, last }: { n: number; first: string; last: string }) => `지난 값 ${n}번, ${first}에서 ${josa(last, '으로/로')}`,
  /** 잘못 읽힌 칸 — 한 번 눌러 목표치로 바꾼다. 줄의 정보에는 바뀔 목표를 적는다 */
  retarget: ({ n }: { n: number }) => (n === 1 ? '잰 값으로 적기' : `목표 ${n}개로 나눠 적기`),
  retargeted: ({ n }: { n: number }) => (n === 1 ? '이제 잰 값을 적을 수 있어요' : `목표 ${n}개를 따로 적을 수 있어요`),

  // ── 한 번 ──
  onceDone: '다 했어요',
  /** 마감 묶음의 이름 */
  due: '마감',
  dueOn: ({ date }: { date: string }) => `마감 ${date}`,
  /** 마감 묶음 안, 날짜 뒤의 남은 날 — 묶음 이름이 이미 '마감'이라 다시 적지 않는다: 'D-2' · '오늘까지' · '3일 지남' */
  dueIn: ({ days }: { days: number }) => (days > 0 ? `D-${days}` : days === 0 ? '오늘까지' : `${-days}일 지남`),
  postponeTomorrow: '내일로',
  postponeNextWeek: '다음 주로',
  postponeTomorrowA11y: '마감 내일로 옮기기',
  postponeNextWeekA11y: '마감 다음 주로 옮기기',
  postponeTomorrowToast: '마감을 내일로 옮겼어요',
  postponeNextWeekToast: '마감을 다음 주로 옮겼어요',
  noDue: '마감 없음',
  /** 마감이 없을 때의 줄 — 누르면 편집 창 */
  setDueRow: '마감 정하기',
  noDueA11y: '마감 없음, 마감 정하기',

  // ── 마음가짐 ──
  mindAsk: '이번 주 얼마나 지켰나요?',
  mindScore: '이번 주 점수',
  mindPrompt: '떠오르는 대로 매겨요',
  /** 지난 점수 막대 묶음의 이름 — '최근 8주' */
  mindRecent: ({ n }: { n: number }) => `최근 ${n}주`,
  mindHistory: ({ n, list }: { n: number; list: string }) => `최근 ${n}주 점수 ${list}`,
  mindPoint: ({ n }: { n: number }) => `${n}점`,
  mindNone: '없음',
  /** 지난 점수 막대의 첫 이름표 — '7주 전' */
  weeksAgo: ({ n }: { n: number }) => `${n}주 전`,

  // ── 아래 줄들 ──
  todayAlready: '오늘 할 일에 이미 있어요',
  todayRemoved: '오늘 할 일에서 뺐어요',
  todayAdded: '오늘 할 일에 담았어요',
  todayRow: '오늘 할 일에 담기',
  todayAutoHint: '왜 담겼는지 알려 줘요',
  focusRow: '25분 집중하기',
  /** 편집 창을 여는 줄 */
  editRow: '칸 고치기',
  unachieveHint: '다시 누르면 달성을 풀어요',
  achieveHabitHint: '몸에 뱄다면 눌러 주세요',
  achieveMindHint: '자리 잡았다면 눌러 주세요',
  achieved: '달성한 칸이에요',
  achieve: '이 칸 달성하기',
  achieveA11y: '이 칸 달성',
  memo: '메모',
  memoPlaceholder: '어떻게 했는지 한 줄 남겨 두세요',

  // ── 오늘 줄(TodayRow) · 체크(todayCheck) ──
  rowDone: '했어요',
  rowUnlog: '오늘 더한 것 빼기',
  rowUndone: '했어요 지우기',
  rowMarkDone: '했어요로 남기기',
  rowDelete: '지우기',
  rowOpenHint: '실천 자세히 보기',
  rowOpen: '자세히 보기',
  /** 직접 추가한 할 일의 정보 줄 — '건강 · 직접 적음' */
  rowWritten: '직접 적음',
  /** 쌓기 체크를 풀어 오늘 더한 것을 뺐을 때 */
  undoAdd: (p: Amount) => `오늘 더한 ${josa(amt(p), '을/를')} 뺐어요`,
  extraRemoved: '할 일을 지웠어요',
  hintMark: '했어요로 남겨요',
  /** 목표치 줄의 체크 칸 — 시트가 열린다 */
  hintRecord: '값을 적는 창을 열어요',
  hintUnlog: '오늘 더한 것을 빼요',
  hintUndone: '했어요를 지워요',
  /** 체크하고 읽어 주는 한 문장 */
  checkedLeft: ({ text, n }: { text: string; n: number }) => `${text}, 했어요. 오늘 ${n}개 남았어요`,
  checked: ({ text }: { text: string }) => `${text}, 했어요`,
  /** 쌓기를 한 번 더 더했을 때 — '책 읽기, 12권 중 7권' ('7/12'는 날짜로 읽히므로 말로) */
  addedSpeech: ({ text, count, total, unit }: { text: string; count: number; total: number; unit: string }) =>
    `${text}, ${amt({ n: total, unit })} 중 ${amt({ n: count, unit })}`,

  // ── 64칸 축하 페이지 ──
  finaleTitle: '64칸, 모두 해냈어요',
  finaleCountA11y: '64칸 중 64칸',
  finaleGoal: ({ goal }: { goal: string }) => `핵심 목표 · ${goal}`,
  finaleStreak: ({ n }: { n: number }) => `연속 ${n}일째`,
} satisfies Namespace;
