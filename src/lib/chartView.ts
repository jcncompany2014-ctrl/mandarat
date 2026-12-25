// 만다라트 탭의 지도를 어떻게 볼지 — 색 지도(영역 이름과 핵심 목표만 글) · 글 지도(81칸 모두 글).
// 기기마다의 고르기다(화면 모드 · 언어처럼): 문서 · 백업 · iCloud에는 들어가지 않는다. 저장 키는 STORE_KEYS.chartView.
// 작은 바깥 저장소(useSyncExternalStore) — 앱이 뜨자마자 읽기 시작해, 만다라트 탭이 열릴 때는 고른 모습으로 바로 그린다.
import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORE_KEYS } from './contracts';

export type ChartView = 'colour' | 'text';

/** 처음 쓰는 기기 — 색 지도 */
export const DEFAULT_CHART_VIEW: ChartView = 'colour';

/** 저장된 글 → 보기. 모르는 값 · 없음은 null */
export function parseChartView(raw: unknown): ChartView | null {
  return raw === 'colour' || raw === 'text' ? raw : null;
}

/** 다른 쪽 보기 */
export const otherChartView = (v: ChartView): ChartView => (v === 'text' ? 'colour' : 'text');

/** null = 아직 읽지 않았다 */
let current: ChartView | null = null;
let loading: Promise<ChartView> | null = null;
const listeners = new Set<() => void>();

function set(v: ChartView): void {
  if (current === v) return;
  current = v;
  for (const cb of [...listeners]) cb();
}

/** 저장된 보기 — 없거나 읽지 못하면 색 지도. 처음 한 번만 저장소를 읽는다 */
export function readChartView(): Promise<ChartView> {
  if (current !== null) return Promise.resolve(current);
  if (!loading) {
    loading = AsyncStorage.getItem(STORE_KEYS.chartView)
      .then(parseChartView, () => null)
      .then((v) => {
        // 읽는 사이에 writeChartView가 먼저 값을 정했으면 그것을 따른다
        if (current === null) set(v ?? DEFAULT_CHART_VIEW);
        return current ?? DEFAULT_CHART_VIEW;
      });
  }
  return loading;
}

export async function writeChartView(v: ChartView): Promise<void> {
  set(v);
  try {
    await AsyncStorage.setItem(STORE_KEYS.chartView, v);
  } catch {
    // 저장하지 못해도 이번 실행에서는 고른 대로 보인다
  }
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  if (current === null) void readChartView();
  return () => {
    listeners.delete(cb);
  };
}

const snapshot = (): ChartView => current ?? DEFAULT_CHART_VIEW;

/** 지금 고른 보기 — 읽기 전에는 색 지도 */
export function useChartView(): ChartView {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** 테스트 전용 — 앱을 막 켠 상태로 되돌린다 */
export function resetChartView(): void {
  current = null;
  loading = null;
}
