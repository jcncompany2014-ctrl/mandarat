import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { announce, screenReader } from '../lib/useReducedMotion';
import { msg } from '../i18n';
import { createOverlayQueue, OVERLAY_GAP, type OverlayQueue } from '../lib/overlayQueue';
import { viaOnGo, type Via } from '../lib/navTrail';
import type { PrintTarget, ProFeature, YearView } from '../lib/contracts';
import { GEO } from '../theme/tokens';

export type Screen = 'dashboard' | 'grid' | 'detail' | 'today' | 'stats' | 'settings' | 'year';

// ── 떠 있는 탭 막대의 자리(docs/design/build-plan.md §3 C) ──────────────────────
// 종이 알약(네 곳) + 따로 선 담기 단추가 화면 바닥에서 떠 있다. 내용은 그 밑으로 흘러가고, 막대 위 40pt부터 종이로 흐려진다.

/** 탭 막대 높이(알약 · 담기 단추) */
export const TAB_BAR_H = GEO.bar.h;

/** 탭 막대가 화면 바닥에서 떠 있는 거리 — 홈 표시줄이 있는 기기는 그 안전 영역에 4pt 겹쳐 앉는다 */
export function tabBarBottom(insetBottom: number): number {
  return Math.max(GEO.bar.bottom, insetBottom - 4);
}

/** 탭 막대 위 끝(화면 바닥에서) — 토스트처럼 막대 위에 서는 것의 기준 */
export function tabBarTop(insetBottom: number): number {
  return tabBarBottom(insetBottom) + TAB_BAR_H;
}

/** 탭 막대가 있는 화면의 스크롤 아래 여백 — 막대 + 떠 있는 거리 + 24(마지막 줄이 막대에 가리지 않게) */
export function tabClearance(insetBottom: number): number {
  return tabBarTop(insetBottom) + GEO.gutter;
}

/**
 * 시트·모달이 모두 닫힌 뒤 다음 것을 띄우기까지 기다리는 시간(ms) — lib/overlayQueue.ts.
 * iOS는 내려가는 중인 모달 옆에 새 모달을 띄우지 못한다(아무 말 없이 무시된다).
 */
export { OVERLAY_GAP };

/** 밀려 들어오는 화면(뒤로 가기가 있는 화면) */
export function isDeep(s: Screen): boolean {
  return s === 'detail' || s === 'settings' || s === 'year';
}
/** 어디서 왔는지 모를 때 돌아갈 곳 — 설정은 홈에서, 한 해는 기록에서, 영역 화면은 만다라트에서 열린다 */
export function defaultFrom(s: Screen): Screen {
  return s === 'settings' ? 'dashboard' : s === 'year' ? 'stats' : 'grid';
}

export type EditorTarget =
  | { kind: 'center' }
  /** seq: 저장하면 다음 칸(영역·실천)으로 이어서 쓴다 */
  | { kind: 'theme'; ti: number; seq?: boolean }
  | { kind: 'action'; ti: number; ai: number; seq?: boolean };

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastOptions {
  /** 보이는 시간(ms). 없으면 되돌리기가 있을 때 8초, 없을 때 3초 */
  duration?: number;
  /** 화면 읽기가 읽을 말 — 없으면 동작이 있을 때 '… 되돌릴 수 있어요'. 되돌리기가 아닌 동작(다음 영역 쓰기)은 이것으로 알린다 */
  say?: string;
}

export interface Toast {
  /** 만든 시각(ms) — 같은 순간에 둘이 생겨도 겹치지 않게 1씩 밀어 쓴다 */
  id: number;
  message: string;
  action?: ToastAction;
  duration?: number;
}

/** 마무리 페이지의 종류 — 지금은 64칸을 다 달성한 'bloom' 하나(하루 마감은 모달 없이 그 자리에서) */
export type CelebrateKind = 'bloom';

export interface RitualTarget {
  week: string;
  readOnly?: boolean;
}

/** 화면·시트가 무엇을 보이는지 — 바뀔 때마다 새 값 */
export interface UIState {
  screen: Screen;
  ti: number;
  /** 지금 화면(상세·설정)을 연 탭 — 뒤로 가면 여기로 돌아가고, 탭바도 이 탭을 켜 둔다 */
  from: Screen;
  /** 거쳐 온 화면(설정 → 지난 표 보관함의 '설정') — 있으면 뒤로 가기는 탭보다 먼저 여기로 간다. 없으면 null */
  via: Screen | null;
  sheet: { ti: number; ai: number } | null;
  focus: { ti: number; ai: number } | null;
  quick: boolean;
  /** 빠른 추가를 열 때 고를 영역(없으면 null — 마지막으로 쓴 영역) */
  quickTi: number | null;
  /** 만다라트 실천 중 오늘 할 일을 여러 개 고르는 시트 */
  pick: boolean;
  celebrate: CelebrateKind | null;
  editor: EditorTarget | null;
  /** 한 주 돌아보기 — week는 돌아볼 주의 월요일 'YYYY-MM-DD', readOnly면 지난 기록을 첫 쪽만 본다 */
  ritual: RitualTarget | null;
  /** 만다라트 표를 그림 한 장으로 공유하는 시트 */
  share: boolean;
  /** 프로 시트 — 잠긴 기능에서 열었으면 그 기능, 설정 › 프로에서 열었으면 'menu' */
  pro: ProFeature | 'menu' | null;
  /** 인쇄 시트 — 지금 표({}) 또는 지난 표({ archiveId }) */
  print: PrintTarget | null;
  /** 한 해 닫기(여러 쪽 오버레이) */
  yearClose: boolean;
  /** '한 해' 화면이 보이는 것 — 돌아보기 · 보관함 · 지난 표 한 장 */
  yearView: YearView;
  /** 오늘 할 일을 다 해서 하루를 마감한 날(YYYY-MM-DD) — 하루에 한 번만 마감한다 */
  closedDay: string | null;
  /** 마감할 때마다 1씩 오른다 — 화면이 이 값이 바뀌는 걸 보고 마감 줄을 긋는다 */
  dayCloseTick: number;
  /**
   * 시트·모달이 하나라도 떠 있는지 — 위 상태들 + 화면이 자기 상태로 연 Sheet(백업 불러오기·예시 고르기 등).
   * Sheet는 내려가는 애니메이션이 끝나 사라질 때까지 열린 것으로 센다.
   */
  anyOpen: boolean;
}

/**
 * 화면을 옮기고 시트를 여닫는 함수들 — 처음 한 번 만들어 앱이 도는 내내 같은 객체.
 * 이것만 쓰는 화면은 시트가 열리거나 토스트가 떠도 다시 그려지지 않는다.
 */
export interface UIActions {
  go: (screen: Screen, ti?: number) => void;
  /** 상세·설정에서 연 곳으로 돌아간다(탭 화면에서는 아무 일도 하지 않는다) */
  back: () => void;

  /**
   * 열린 시트·모달이 모두 닫히고, 마지막으로 닫힌 때로부터 OVERLAY_GAP이 지난 뒤 fn을 부른다
   * (열린 게 없고 한참 전에 닫혔으면 다음 틱에). 한 번에 하나씩 — fn이 무언가를 열면 나머지는 그것이 닫힐 때까지 기다린다.
   * 시트에서 다른 시트·타이머·편집 창을 열 때 — 한 번에 하나만 화면에 있게.
   */
  afterOverlays: (fn: () => void) => void;
  /**
   * 모달 하나가 떠 있다고 알린다(Sheet가 마운트될 때) — 돌려받은 함수로 사라졌다고 알린다.
   * 화면이 자기 상태로 연 시트도 anyOpen에 들어가, 대기열이 그 위에 다른 모달을 띄우지 않는다.
   */
  registerOverlay: () => () => void;

  openAction: (ti: number, ai: number) => void;
  closeSheet: () => void;

  /** 실천 시트를 닫고, 시트가 다 내려간 뒤 집중 타이머를 연다 */
  startFocus: (ti: number, ai: number) => void;
  closeFocus: () => void;

  openQuick: (ti?: number) => void;
  closeQuick: () => void;

  openPick: () => void;
  closePick: () => void;

  /** 64칸을 다 달성한 마무리 페이지 — 늘 대기열을 거친다(다른 시트가 닫히고 OVERLAY_GAP이 지난 뒤) */
  fireCelebrate: (kind?: CelebrateKind) => void;
  closeCelebrate: () => void;

  openEditor: (e: EditorTarget) => void;
  closeEditor: () => void;

  /** 늘 대기열을 거친다(다른 시트가 닫히고 OVERLAY_GAP이 지난 뒤) */
  openRitual: (week: string, readOnly?: boolean) => void;
  closeRitual: () => void;

  /** 늘 대기열을 거친다(다른 시트가 닫히고 OVERLAY_GAP이 지난 뒤) */
  openShare: () => void;
  closeShare: () => void;

  /** 프로 시트 — 늘 대기열을 거친다. feature가 없으면 설정 › 프로('menu') */
  openPro: (feature?: ProFeature) => void;
  closePro: () => void;

  /** 인쇄 시트 — 늘 대기열을 거친다. target이 없으면 지금 표 */
  openPrint: (target?: PrintTarget) => void;
  closePrint: () => void;

  /** 한 해 닫기 — 늘 대기열을 거친다 */
  openYearClose: () => void;
  closeYearClose: () => void;

  /** '한 해' 화면으로 — view가 없으면 지금 표의 돌아보기 */
  openYear: (view?: YearView) => void;
  setYearView: (view: YearView) => void;
  /**
   * 뒤로 가기 앞에 먼저 물어볼 함수 — 참을 돌려주면 그 화면이 스스로 처리한 것(한 해 화면의 안쪽 쪽 넘기기).
   * null이면 지운다. 한 번에 하나만.
   */
  setBackGuard: (fn: (() => boolean) | null) => void;

  markDayClosed: (day: string) => void;

  showToast: (message: string, action?: ToastAction, opts?: ToastOptions) => void;
  /** id를 주면 그 토스트일 때만 숨긴다(새 토스트를 실수로 지우지 않게) */
  hideToast: (id?: number) => void;
  /** 지금 떠 있는 토스트 — 누를 때·효과 안에서 읽는 용도(그리는 데 쓰면 바뀌어도 다시 그려지지 않는다) */
  getToast: () => Toast | null;
}

/** 예전 모양 그대로(상태 + 함수들 + 토스트) — 새 코드는 useUIState · useUIActions · useToast를 쓴다 */
export interface UICtx extends UIState, UIActions {
  toast: Toast | null;
}

const StateCtx = createContext<UIState | null>(null);
const ActionsCtx = createContext<UIActions | null>(null);
// 토스트는 따로 — 체크마다 뜨는 토스트가 화면·시트 상태를 쓰는 곳을 다시 그리지 않게
const ToastCtx = createContext<Toast | null>(null);


let lastToastId = 0;
function nextToastId(): number {
  lastToastId = Math.max(Date.now(), lastToastId + 1);
  return lastToastId;
}

/** 지금 표의 돌아보기 — '한 해' 화면을 처음 열 때 */
const YEAR_REVIEW: YearView = { kind: 'review', id: null };

/**
 * initialScreen: 처음 보일 화면 — 언어를 바꿔 UI를 다시 그린 뒤 설정으로 돌아올 때(src/i18n/react.tsx takeResumeHint).
 * 탭이 아닌 화면이면 그 화면을 연 탭은 기본값(defaultFrom)이다.
 */
export function UIProvider({ children, initialScreen }: { children: React.ReactNode; initialScreen?: Screen }) {
  const [screen, setScreen] = useState<Screen>(initialScreen ?? 'dashboard');
  const [ti, setTi] = useState(0);
  const [fromState, setFromState] = useState<Screen | null>(null);
  const [via, setVia] = useState<Via<Screen> | null>(null);
  const [sheet, setSheet] = useState<{ ti: number; ai: number } | null>(null);
  const [focus, setFocus] = useState<{ ti: number; ai: number } | null>(null);
  const [quick, setQuick] = useState(false);
  const [quickTi, setQuickTi] = useState<number | null>(null);
  const [pick, setPick] = useState(false);
  const [celebrate, setCelebrate] = useState<CelebrateKind | null>(null);
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [ritual, setRitual] = useState<RitualTarget | null>(null);
  const [share, setShare] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [pro, setPro] = useState<ProFeature | 'menu' | null>(null);
  const [print, setPrint] = useState<PrintTarget | null>(null);
  const [yearClose, setYearClose] = useState(false);
  const [yearView, setYearViewState] = useState<YearView>(YEAR_REVIEW);
  const [closedDay, setClosedDay] = useState<string | null>(null);
  const [dayCloseTick, setDayCloseTick] = useState(0);

  // ── 화면 이동 ──────────────────────────────────────────────────────────────
  // 같은 틱에 go가 두 번 불려도 맞게 — 지금 화면·출발 탭은 ref로 바로 갱신한다
  const screenRef = useRef<Screen>(initialScreen ?? 'dashboard');
  const fromRef = useRef<Screen | null>(null);
  const tiRef = useRef(0);
  const viaRef = useRef<Via<Screen> | null>(null);
  // 뒤로 가기 앞에 먼저 묻는다 — 한 해 화면이 안쪽 쪽(지난 표 한 장 → 보관함)을 스스로 넘길 때
  const backGuardRef = useRef<(() => boolean) | null>(null);

  const go = useCallback((s: Screen, nextTi = 0) => {
    const cur = screenRef.current;
    // 탭에서 상세·설정으로 들어갈 때만 출발 탭을 적어 둔다(상세 → 상세로 영역을 넘길 땐 그대로)
    if (isDeep(s) && !isDeep(cur)) {
      fromRef.current = cur;
      setFromState(cur);
    }
    // 설정 → 지난 표 보관함처럼 깊은 화면끼리 건너가면 거쳐 온 화면을 적어 둔다(lib/navTrail.ts)
    const nextVia = viaOnGo(cur, tiRef.current, s, viaRef.current, isDeep);
    if (nextVia !== viaRef.current) {
      viaRef.current = nextVia;
      setVia(nextVia);
    }
    screenRef.current = s;
    tiRef.current = nextTi;
    setScreen(s);
    setTi(nextTi);
  }, []);

  const back = useCallback(() => {
    const cur = screenRef.current;
    if (!isDeep(cur)) return;
    if (backGuardRef.current?.()) return;
    // 거쳐 온 화면이 있으면 탭보다 먼저 그 화면으로 — 보던 영역도 그대로
    const stop = viaRef.current;
    if (stop) return go(stop.screen, stop.ti);
    go(fromRef.current ?? defaultFrom(cur));
  }, [go]);
  const setBackGuard = useCallback((fn: (() => boolean) | null) => {
    backGuardRef.current = fn;
  }, []);

  // ── 겹치지 않는 시트(오버레이 대기열) ──────────────────────────────────────
  // 새 오버레이를 추가하는 패키지는 아래 anyOpen에 자기 상태를 더한다(Sheet로 그리면 registerOverlay가 저절로 센다).
  const [mounted, setMounted] = useState(0);
  const anyOpen = !!(sheet || focus || editor || pick || quick || celebrate || ritual || share || pro || print || yearClose) || mounted > 0;
  // 한 차례가 끝날 때마다 1씩 — 다음 렌더 뒤 그때의 anyOpen으로 대기열을 다시 본다
  const [pass, setPass] = useState(0);
  const queueRef = useRef<OverlayQueue | null>(null);
  if (!queueRef.current) queueRef.current = createOverlayQueue({ requestPass: () => setPass((n) => n + 1) });
  const queue = queueRef.current;

  const afterOverlays = useCallback((fn: () => void) => queue.push(fn), [queue]);

  useEffect(() => {
    queue.sync(anyOpen);
  }, [queue, anyOpen, pass]);
  useEffect(() => () => queue.dispose(), [queue]);

  const registerOverlay = useCallback(() => {
    setMounted((n) => n + 1);
    let done = false;
    return () => {
      if (done) return;
      done = true;
      setMounted((n) => Math.max(0, n - 1));
    };
  }, []);

  const openAction = useCallback((t: number, a: number) => setSheet({ ti: t, ai: a }), []);
  const closeSheet = useCallback(() => setSheet(null), []);

  const startFocus = useCallback((t: number, a: number) => {
    setSheet(null);
    afterOverlays(() => setFocus({ ti: t, ai: a }));
  }, [afterOverlays]);
  const closeFocus = useCallback(() => setFocus(null), []);

  // onPress={openQuick}처럼 이벤트가 넘어와도 영역 번호로 착각하지 않게 숫자만 받는다
  const openQuick = useCallback((t?: number) => {
    setQuickTi(typeof t === 'number' && t >= 0 && t < 8 ? t : null);
    setQuick(true);
  }, []);
  const closeQuick = useCallback(() => {
    setQuick(false);
    setQuickTi(null);
  }, []);

  const openPick = useCallback(() => setPick(true), []);
  const closePick = useCallback(() => setPick(false), []);

  // 지금 열린 게 없어도 대기열로 — 방금 닫힌 모달(집중 타이머 등)이 다 내려간 뒤에 떠야 iOS가 버리지 않는다
  const fireCelebrate = useCallback((kind: CelebrateKind = 'bloom') => {
    afterOverlays(() => setCelebrate(kind));
  }, [afterOverlays]);
  const closeCelebrate = useCallback(() => setCelebrate(null), []);

  const openEditor = useCallback((e: EditorTarget) => setEditor(e), []);
  const closeEditor = useCallback(() => setEditor(null), []);

  const openRitual = useCallback((week: string, readOnly?: boolean) => {
    if (typeof week !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(week)) return;
    const target: RitualTarget = readOnly ? { week, readOnly: true } : { week };
    afterOverlays(() => setRitual(target));
  }, [afterOverlays]);
  const closeRitual = useCallback(() => setRitual(null), []);

  const openShare = useCallback(() => {
    afterOverlays(() => setShare(true));
  }, [afterOverlays]);
  const closeShare = useCallback(() => setShare(false), []);

  const openPro = useCallback((feature?: ProFeature) => {
    afterOverlays(() => setPro(feature ?? 'menu'));
  }, [afterOverlays]);
  const closePro = useCallback(() => setPro(null), []);

  const openPrint = useCallback((target?: PrintTarget) => {
    const t: PrintTarget = target?.archiveId ? { archiveId: target.archiveId } : {};
    afterOverlays(() => setPrint(t));
  }, [afterOverlays]);
  const closePrint = useCallback(() => setPrint(null), []);

  const openYearClose = useCallback(() => {
    afterOverlays(() => setYearClose(true));
  }, [afterOverlays]);
  const closeYearClose = useCallback(() => setYearClose(false), []);

  const setYearView = useCallback((view: YearView) => setYearViewState(view), []);
  const openYear = useCallback((view?: YearView) => {
    setYearViewState(view ?? YEAR_REVIEW);
    go('year');
  }, [go]);

  // 웹 미리보기·화면 캡처용 손잡이 — window.__ui.openRitual('YYYY-MM-DD') · go('settings') · openPro() · openPrint() · openYearClose() · openYear()
  useEffect(() => {
    if (Platform.OS !== 'web' || !__DEV__) return;
    const g = globalThis as { __ui?: Record<string, unknown> };
    g.__ui = { ...(g.__ui ?? {}), openRitual, closeRitual, go, openPro, openPrint, openYearClose, openYear };
  }, [openRitual, closeRitual, go, openPro, openPrint, openYearClose, openYear]);

  // ── 하루 마감 ────────────────────────────────────────────────────────────
  const closedRef = useRef<string | null>(null);
  const markDayClosed = useCallback((day: string) => {
    if (closedRef.current === day) return;
    closedRef.current = day;
    setClosedDay(day);
    setDayCloseTick((n) => n + 1);
  }, []);

  // ── 토스트 ───────────────────────────────────────────────────────────────
  const showToast = useCallback((message: string, action?: ToastAction, opts?: ToastOptions) => {
    setToast({ id: nextToastId(), message, action, duration: opts?.duration });
    // 스크린리더로 한 번만 읽는다 — Snackbar는 시트 안팎에 두 번 놓이므로 거기서 읽으면 두 번 들린다.
    // 안드로이드는 Snackbar의 accessibilityLiveRegion이 읽어 주므로 여기서는 iOS만.
    if (Platform.OS === 'ios' && screenReader()) {
      announce(opts?.say ?? (action ? msg().core.undoable({ message }) : message));
    }
  }, []);
  const hideToast = useCallback((id?: number) => setToast((t) => (id === undefined || t?.id === id ? null : t)), []);
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const getToast = useCallback(() => toastRef.current, []);

  const from = fromState ?? defaultFrom(screen);

  const state = useMemo<UIState>(
    () => ({ screen, ti, from, via: via?.screen ?? null, sheet, focus, quick, quickTi, pick, celebrate, editor, ritual, share, pro, print, yearClose, yearView, closedDay, dayCloseTick, anyOpen }),
    [screen, ti, from, via, sheet, focus, quick, quickTi, pick, celebrate, editor, ritual, share, pro, print, yearClose, yearView, closedDay, dayCloseTick, anyOpen],
  );

  // 함수는 모두 고정 — 이 객체도 처음 한 번만 만들어진다
  const actions = useMemo<UIActions>(
    () => ({
      go, back, afterOverlays, registerOverlay,
      openAction, closeSheet, startFocus, closeFocus,
      openQuick, closeQuick, openPick, closePick,
      fireCelebrate, closeCelebrate, openEditor, closeEditor,
      openRitual, closeRitual, openShare, closeShare,
      openPro, closePro, openPrint, closePrint, openYearClose, closeYearClose, openYear, setYearView, setBackGuard,
      markDayClosed, showToast, hideToast, getToast,
    }),
    [
      go, back, afterOverlays, registerOverlay, openAction, closeSheet, startFocus, closeFocus, openQuick, closeQuick, openPick, closePick,
      fireCelebrate, closeCelebrate, openEditor, closeEditor, openRitual, closeRitual, openShare, closeShare,
      openPro, closePro, openPrint, closePrint, openYearClose, closeYearClose, openYear, setYearView, setBackGuard,
      markDayClosed, showToast, hideToast, getToast,
    ],
  );

  return (
    <ActionsCtx.Provider value={actions}>
      <StateCtx.Provider value={state}>
        <ToastCtx.Provider value={toast}>{children}</ToastCtx.Provider>
      </StateCtx.Provider>
    </ActionsCtx.Provider>
  );
}

const MISSING = 'useUI must be used within UIProvider';

/** 화면·시트 상태 — 화면을 옮기거나 시트를 여닫을 때 다시 그려진다(토스트에는 그대로) */
export function useUIState(): UIState {
  const c = useContext(StateCtx);
  if (!c) throw new Error(MISSING);
  return c;
}

/** 화면을 옮기고 시트를 여닫는 함수들 — 늘 같은 객체라 이것만 쓰면 다시 그려지지 않는다 */
export function useUIActions(): UIActions {
  const c = useContext(ActionsCtx);
  if (!c) throw new Error(MISSING);
  return c;
}

/** UIProvider 밖(오류 화면 등)에서도 그려지는 Sheet용 — 없으면 null */
export function useOptionalUIActions(): UIActions | null {
  return useContext(ActionsCtx);
}

/** UIProvider 밖에서도 그려지는 머리(뒤로 가기 이름표)용 — 없으면 null */
export function useOptionalUIState(): UIState | null {
  return useContext(StateCtx);
}

/** 지금 토스트 — 토스트가 뜨고 질 때만 다시 그려진다 */
export function useToast(): Toast | null {
  return useContext(ToastCtx);
}

/** 상태 + 함수들 + 토스트 한꺼번에(예전 모양) — 그중 무엇이 바뀌어도 다시 그려진다 */
export function useUI(): UICtx {
  const state = useUIState();
  const actions = useUIActions();
  const toast = useToast();
  return useMemo<UICtx>(() => ({ ...state, ...actions, toast }), [state, actions, toast]);
}
