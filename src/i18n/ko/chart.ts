// 'chart' 이름공간 — X-E가 채운다(docs/v2/plan.md 부록 B).
// 81칸(FullGrid) · 블록 크게 보기 · 만다라트 탭(GridScreen) · 영역 화면(Detail · areaPage) · 표 이미지(ChartPoster · ShareChart) · 작은 표(GridMark · ChartSketch).
import type { Namespace } from '../types';
import { josa } from './josa';

/** 고유어 서수 — '3번째'는 '삼번째'로 읽혀서(chartSpeech.ORDINAL과 같은 말) */
const ORD = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'];

export default {
  // ── 함께 쓰는 말 ──
  /** 이름을 아직 짓지 않은 영역 — '영역 3' */
  areaN: ({ n }: { n: number }) => `영역 ${n}`,
  /** 칠한 칸 · 8칸을 다 달성한 블록의 이름표 아래 */
  done: '달성',
  /** 빈 실천 칸 — '실천 3 채우기' */
  fillAction: ({ n }: { n: number }) => `실천 ${n} 채우기`,
  // ── 영역 화면의 권하는 실천 — 이 영역의 빈칸에 적을 만한 실천(src/lib/planArea.ts · src/components/plan/PlanArea.tsx) ──
  /** 구역 이름 */
  areaPlanTitle: '권하는 실천',
  /**
   * 권하는 실천 한 줄의 정보 — 그 칸이 무엇이 되는지: '주 3회 습관' · '300km 쌓기' · '마음가짐' · '한 번 · 10월 21일까지'.
   * label은 kinds.suggest*의 이름(한 번은 kinds.labelOnce), d는 한 번의 마감(없으면 null), y는 마감이 올해가 아닐 때 그 해(올해면 0)
   */
  areaPlanMeta: ({ label, d, y }: { label: string; d: Date | null; y: number }) =>
    (d ? `${label} · ${y ? `${y}년 ` : ''}${d.getMonth() + 1}월 ${d.getDate()}일까지` : label),
  areaPlanMore: '더 보기',
  /** '더 보기'를 읽는 말 — '권하는 실천 7개 더 보기' */
  areaPlanMoreSay: ({ n }: { n: number }) => `권하는 실천 ${n}개 더 보기`,
  /** 빈칸마다 하나씩 한 번에 — '빈칸 7개 한 번에 채우기' */
  areaPlanFill: ({ n }: { n: number }) => `빈칸 ${n}개 한 번에 채우기`,
  /** ··· 시트의 줄 — 정보 줄에는 채울 칸 수(home.areaBlank '빈칸 7개') */
  areaPlanFillRow: '권하는 실천으로 채우기',
  /** 화면 읽기의 말 사이 */
  sep: ', ',
  coreGoal: '핵심 목표',
  goalPrompt: '핵심 목표를 정해 주세요',
  /** '8개 영역 중 세 번째' */
  areaOrdinalSay: ({ n }: { n: number }) => `8개 영역 중 ${ORD[n - 1] ?? `${n}`} 번째`,
  editAreaName: '영역 이름 고치기',

  // ── 81칸(FullGrid) ──
  coreSay: ({ goal }: { goal: string }) => `핵심 목표, ${goal}`,
  coreUnsetSay: '핵심 목표를 아직 정하지 않았어요',
  centerBlockSay: '가운데 블록, 핵심 목표와 8개 영역',
  zoomCenterSay: '가운데 블록을 크게 봐요',
  zoomBlockSay: ({ name }: { name: string }) => `${name} 블록을 크게 봐요`,
  wholeSay: '81칸 전체를 봐요',
  doneOf64Say: ({ done }: { done: number }) => `64칸 중 ${done}칸 달성`,
  centerBlock: '가운데 블록',

  // ── 만다라트 탭(GridScreen) ──
  tabTitle: '만다라트',
  shareSay: '표 이미지로 공유',
  editGoal: '핵심 목표 고치기',
  next: '다음 할 일',
  /** 빈칸이 남았을 때 — '빈칸 12 · 건강부터 채우기' */
  nextBlanks: ({ n, area }: { n: number; area: string }) => `빈칸 ${n} · ${area}부터 채우기`,
  nextStepSay: ({ title }: { title: string }) => `다음 할 일, ${title}`,
  nextStepAreaSay: ({ title, area }: { title: string; area: string }) => `다음 할 일, ${title}, ${area}`,
  /** 지도 위 줄 왼쪽 — '2026 만다라트' */
  formName: ({ y }: { y: number }) => `${y} 만다라트`,
  /** 처음(쓴 칸이 8칸 전) 지도 위 줄 오른쪽 — '쓴 칸 0/64' */
  writtenFolio: '쓴 칸',
  /** 지도 위 줄의 숫자 — '24/64칸' */
  of64: ({ n }: { n: number }) => `${n}/64칸`,
  writtenOf64Say: ({ n }: { n: number }) => `64칸 중 ${n}칸 썼어요`,
  /** 지도 아래 한 줄 */
  mapNote: '영역을 누르면 실천 여덟 칸이 보여요',
  /** 지도 블록의 화면 읽기 도움말 — 누르는 동작은 VoiceOver가 스스로 말하니 결과만 적는다 */
  mapBlockHint: '실천 여덟 칸을 보여 줘요',
  /** 지도 아래 오른쪽 — 81칸에 적은 글을 한눈에 보는 글 지도로, 다시 색 지도로 */
  viewText: '글자로 보기',
  viewColour: '색으로 보기',
  /** 바꾼 뒤 화면 읽기가 말한다 */
  viewTextSay: '81칸에 적은 글을 모두 보여 줘요',
  viewColourSay: '81칸을 색으로 보여 줘요',
  /** 처음 — 먹 테두리 칸이 어디인지: '건강 · 1번 칸부터' */
  startFrom: ({ area, n }: { area: string; n: number }) => `${area} · ${n}번 칸부터`,
  startPrompt: ({ area }: { area: string }) => `${josa(area, '을/를')} 위해 무엇을 해 볼까요?`,
  startNote: '한 칸에 한 가지씩. 여덟 칸을 채우면 한 영역이 완성돼요.',
  startWrite: '직접 쓰기',
  /** 권하는 글 낱칸 — '주 3회 운동, 1번 칸에 쓰기' */
  suggestSay: ({ text, n }: { text: string; n: number }) => `${text}, ${n}번 칸에 쓰기`,
  /** 영역 화면 — 이번 주 습관 표 */
  habitWeek: '이번 주 습관',
  habitTimes: '횟수',
  /** 습관 표 아래 — 한 번 · 쌓기 · 마음가짐 칸 */
  otherActions: '그 밖의 실천',
  /** 영역 화면 머리의 ··· */
  areaMore: '이 영역 메뉴',

  // ── 영역 화면(Detail · areaPage) ──
  areaOf: ({ n }: { n: number }) => `영역 ${n} / 8`,
  /** '8칸 중 3칸 달성, 4일 연속' — days가 0이면 연속은 빼고 */
  areaDoneSay: ({ done, days }: { done: number; days: number }) => `8칸 중 ${done}칸 달성${days > 0 ? `, ${days}일 연속` : ''}`,
  emptyHint: '칸을 눌러 실천 8개를 채워요',
  prevAreaSay: ({ name }: { name: string }) => `이전 영역, ${name}`,
  nextAreaSay: ({ name }: { name: string }) => `다음 영역, ${name}`,
  undoDone: '달성 풀기',
  markDone: '달성으로 표시',
  rowHint: '자세히 봐요',
  /** 습관 줄 오른쪽 — '이번 주 2/3' */
  weekCount: ({ done, total }: { done: number; total: number }) => `이번 주 ${done}/${total}`,
  /** 마음가짐 줄 오른쪽 — '4점' */
  points: ({ n }: { n: number }) => `${n}점`,
  /** 넘긴 뒤 읽어 줄 말 — '건강, 8개 영역 중 첫 번째' */
  pageSay: ({ name, n }: { name: string; n: number }) => `${name}, 8개 영역 중 ${ORD[n - 1] ?? `${n}`} 번째`,

  // ── 표 이미지(ChartPoster · ShareChart) ──
  /** 표 이미지 머리의 날짜 — '2026. 10. 13.' (y 해 · m 달 · n 날) */
  posterDate: ({ y, m, n }: { y: number; m: number; n: number }) => `${y}. ${m}. ${n}.`,
  brand: '만다라트',
  shareTitle: '표 이미지',
  shareWebOnly: '앱에서 이미지로 공유할 수 있어요',
  previewBlankSay: '표 이미지 미리보기, 빈 표',
  previewSay: ({ done }: { done: number }) => `표 이미지 미리보기, 64칸 중 ${done}칸 달성`,
  modeProgress: '달성 표시',
  modeBlank: '빈 표',
  making: '이미지를 만드는 중이에요',
  makeFailed: '이미지를 만들지 못했어요',
  shareFailed: '공유하지 못했어요',
  saveShare: '이미지 저장·공유',

  // ── 작은 표(GridMark · ChartSketch) ──
  markSay: ({ done }: { done: number }) => `내 만다라트 81칸, 64칸 중 ${done}칸 달성`,
  /** markSay 뒤에 붙는 오늘 — ', 오늘 할 일 5개 중 2개 했어요' */
  markTodaySay: ({ total, done }: { total: number; done: number }) => `, 오늘 할 일 ${total}개 중 ${done}개 했어요`,
  sketchSay: ({ goal, areas }: { goal: string; areas: string }) => `만다라트 표, 가운데 칸 ${goal}, 영역 ${areas}`,
  sketchEmpty: '비어 있음',
  /**
   * 권하는 글을 눌러 칸에 적은 뒤의 확인 한 줄 — '주 3회 습관으로 담았어요 · ‘오늘’에 보여요'.
   * label은 kinds.suggest*의 이름('매일 습관' · '12권 쌓기' · '마음가짐'), today는 그 칸이 지금 오늘 할 일에 담겼는지
   */
  pickedAs: ({ label, today }: { label: string; today: boolean }) => `${josa(label, '으로/로')} 담았어요${today ? ' · ‘오늘’에 보여요' : ''}`,
  /** 예상한 실천으로 빈칸을 채운 뒤의 알림(되돌리기와 함께) — '채웠어요'는 달성과 헷갈려 쓰지 않는다 */
  planFilled: ({ n }: { n: number }) => `빈칸 ${n}개에 실천을 적었어요`,

  // ── 64칸까지 이어 쓰기 — 만다라트 탭의 쓰기 안내(src/components/plan/ChartCoach · ChartFillSheet) ──
  /** 권하는 줄 아래 — 이 영역의 남은 빈칸을 한 번에: '빈칸 7개 한 번에 채우기' */
  fillArea: ({ n }: { n: number }) => `빈칸 ${n}개 한 번에 채우기`,
  fillAreaSay: ({ area, n }: { area: string; n: number }) => `${area}의 빈칸 ${n}개를 권하는 실천으로 한 번에 채우기`,
  /** 지도 위 줄, 달성한 칸이 생긴 뒤 — '쓴 칸 40/64 · 달성 6칸'의 '6칸' */
  folioCells: ({ n }: { n: number }) => `${n}칸`,
  /** 그 줄을 읽는 말의 뒤쪽 — '64칸 중 40칸 썼어요, 6칸 달성' */
  folioDoneSay: ({ n }: { n: number }) => `${n}칸 달성`,
  /** 지도 아래 접힌 한 줄 — '빈칸 56개' · '커리어부터 이어 쓰기' */
  coachBlanks: ({ n }: { n: number }) => `빈칸 ${n}개`,
  coachFrom: ({ area }: { area: string }) => `${area}부터 이어 쓰기`,
  /** 그 줄의 화면 읽기 도움말 — 접혀 있을 때 · 펼쳐 있을 때 */
  coachOpenHint: '아래에 펼쳐요',
  coachCloseHint: '접어요',
  /** 표의 남은 빈칸을 모두 — 누르면 무엇을 적을지 먼저 보여 준다(미리 보기 시트의 제목이기도 하다) */
  fillAll: '남은 빈칸 모두 채우기',
  fillAllHint: '적을 실천을 먼저 보여 줘요',
  /** 미리 보기 시트 — 제목 아래 한 줄 */
  fillSheetBody: ({ n }: { n: number }) => `권하는 실천을 빈칸 ${n}개에 적어요. 적은 뒤에 칸마다 고치거나 비울 수 있어요.`,
  /** 영역 줄 오른쪽 — '7칸' */
  fillSheetCells: ({ n }: { n: number }) => `${n}칸`,
  /** 먼저 적을 두 줄 밖에 더 있을 때 — '외 5개' */
  fillSheetMore: ({ n }: { n: number }) => `외 ${n}개`,
  /** 영역 줄을 읽는 말 — '커리어, 7칸, 이력서 갱신, 사이드 프로젝트, 외 5개' */
  fillSheetAreaSay: ({ area, n, text }: { area: string; n: number; text: string }) => `${area}, ${n}칸, ${text}`,
  /** 권할 것이 없는 영역(이름을 바꾼 영역) */
  fillOwn: '직접 쓸 영역',
  fillConfirm: ({ n }: { n: number }) => `빈칸 ${n}개 채우기`,
  /** 영역의 여덟째 칸까지 쓴 뒤의 알림에 붙는 동작 · 그 알림을 화면 읽기가 읽는 말 */
  nextAreaGo: '다음 영역 쓰기',
  nextAreaToastSay: ({ message }: { message: string }) => `${message}. 다음 영역을 이어 쓸 수 있어요`,
} satisfies Namespace;
