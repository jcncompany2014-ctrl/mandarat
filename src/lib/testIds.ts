// testID 목록 — Maestro 흐름(.maestro)과 스토어 스크린샷 도구(tools/store-shots)가 같은 이름으로 찾는다.
// 이름은 바꾸지 않는다(바꾸면 흐름과 스크린샷이 깨진다). 새 이름은 같은 꼴(화면 줄임 + 무엇)로 더한다.
// 쓰는 곳은 늘 testID={TID.…} — 따옴표 글자로 적은 testID는 두지 않는다(tests/testIds.test.js).

export const TID = {
  // 탭
  tab: (id: string) => `tab-${id}`,
  tabAdd: 'tab-add',

  // 홈
  homeSettings: 'home-settings',
  homeYearPrompt: 'home-year-prompt',
  homeRitual: 'home-ritual',
  /** 히어로(숫자 칸 셋 + 81칸 색 지도) — 스토어 스크린샷이 이 자리부터 자른다 */
  homeHero: 'home-hero',

  // 시작하기
  onbGoal: 'onb-goal',
  onbNext: 'onb-next',
  onbSample: 'onb-sample',
  onbTemplate: (id: string) => `onb-template-${id}`,
  onbStart: 'onb-start',
  onbICloud: 'onb-icloud',

  // 오늘
  todayRow: (key: string) => `today-row-${key}`,
  todayCheck: (key: string) => `today-check-${key}`,
  todayModes: 'today-modes',

  // 만다라트 표
  gridTable: 'grid-table',
  gridCell: (ti: number, ai: number) => `grid-cell-${ti}-${ai}`,
  gridShare: 'grid-share',
  /** 지도 아래 '글자로 보기 · 색으로 보기' */
  gridView: 'grid-view',
  /** 지도의 블록 단추 — 영역 번호(0~7) 또는 가운데 블록 'c' */
  gridBlock: (b: number | 'c') => `grid-block-${b}`,

  // 영역 페이지
  detailBack: 'detail-back',

  // 칸 편집
  editorText: 'editor-text',
  editorSave: 'editor-save',
  editorClose: 'editor-close',
  editorKind: (k: string) => `editor-kind-${k}`,
  editorRemind: 'editor-remind',
  /** 목표치 — 목표 한 줄(차례 0~3) */
  editorTarget: (i: number) => `editor-target-${i}`,

  // 실천 시트
  sheetCheck: 'sheet-check',
  sheetFocus: 'sheet-focus',
  sheetEdit: 'sheet-edit',
  /** 목표치 — 첫 목표의 '적기' · 잘못 읽힌 칸을 목표치로 바꾸는 줄 */
  sheetLog: 'sheet-log',
  sheetRetarget: 'sheet-retarget',

  // 종이 시트 공통 — 손잡이 · SheetHead와 실천·오늘 고르기·빠른 추가·공유 시트의 닫기(×)
  sheetHandle: 'sheet-handle',
  sheetClose: 'sheet-close',

  // 덮개 · 알림
  celebrateClose: 'celebrate-close',
  toastAction: 'toast-action',

  // 집중 타이머
  focusPause: 'focus-pause',
  focusFinish: 'focus-finish',
  focusClose: 'focus-close',

  // 설정
  setLang: (pref: string) => `set-lang-${pref}`,
  setNotify: (kind: string) => `set-notify-${kind}`,
  setNotifyDevice: 'set-notify-device',
  setICloud: 'set-icloud',
  setICloudNow: 'set-icloud-now',
  setPro: 'set-pro',
  setRestore: 'set-restore',
  setYearClose: 'set-year-close',
  setYearShelf: 'set-year-shelf',
  setPaper: (p: string) => `set-paper-${p}`,
  setExport: 'set-export',
  setBack: 'set-back',
  setGoal: 'set-goal',
  setLook: (look: string) => `set-look-${look}`,
  setImport: 'set-import',
  setSnapshots: 'set-snapshots',
  setTemplate: 'set-template',
  setSample: 'set-sample',
  setReset: 'set-reset',

  // 기록 · 한 해
  statsYear: 'stats-year',
  statsWear: 'stats-wear',
  statsYearShelf: 'stats-year-shelf',
  /** 통계 범위 줄 낱말(week · ten · year) */
  statsScope: (k: string) => `stats-scope-${k}`,
  /** 한 해 쪽 머리의 공유(지금 표) · 인쇄(지난 표) 글리프 */
  yearShare: 'year-share',
  yearPage: 'year-page',
  /** 한 해 돌아보기의 '표가 채워진 모습'(작은 표 넷) — 스토어 스크린샷이 이 자리부터 자른다 */
  yearFrames: 'year-frames',
  yearBack: 'year-back',
  yearShelfRow: (id: string) => `year-shelf-row-${id}`,
  yearShelfMore: 'year-shelf-more',
  yearSheet: 'year-sheet',
  yearSheetArea: (ti: number) => `year-sheet-area-${ti}`,
  yearSheetReview: 'year-sheet-review',
  yearPrint: 'year-print',
  yearLockedPro: 'year-locked-pro',

  // 한 해 닫기
  yearCloseBack: 'year-close-back',
  yearCloseNext: 'year-close-next',
  yearCloseStart: 'year-close-start',

  // 프로
  proBuy: 'pro-buy',
  proRestore: 'pro-restore',
  proClose: 'pro-close',

  // 인쇄
  printPaper: (p: string) => `print-paper-${p}`,
  printLayout: (l: string) => `print-layout-${l}`,
  printBlank: 'print-blank',
  printGo: 'print-go',
  printPdf: 'print-pdf',

  // 공유
  sharePrint: 'share-print',

  // 한 주 돌아보기
  ritualNext: 'ritual-next',
  ritualDone: 'ritual-done',
  ritualClose: 'ritual-close',

  // 아이패드
  spreadLeft: 'spread-left',
  spreadRight: 'spread-right',

  // 예상 실천(빈칸 채우기) — src/lib/plan.ts
  planRow: (i: number) => `plan-row-${i}`,
  planFillArea: 'plan-fill-area',
  planFillAll: 'plan-fill-all',
  planFillConfirm: 'plan-fill-confirm',
  planMore: 'plan-more',
  onbPredicted: 'onb-predicted',
  onbPredictedOff: 'onb-predicted-off',
  todayTry: (i: number) => `today-try-${i}`,
  todayTryAdd: (i: number) => `today-try-add-${i}`,

  // 오늘 화면의 이번 주 마음가짐 — 나머지 펴기 · 접기
  mindMore: 'mind-more',

  // 홈의 '실천 칸 채우기 · n/64' 한 줄
  homeFill: 'home-fill',

  // 만다라트 탭의 쓰기 안내 — 접힌 한 줄(누르면 펼친다)
  planCoach: 'plan-coach',
} as const;
