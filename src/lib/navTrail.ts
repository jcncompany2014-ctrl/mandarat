/**
 * 거쳐 온 화면 — 밀려 들어온 화면에서 다른 밀려 들어오는 화면으로 건너갈 때(설정 → 지난 표 보관함) 적어 둔다.
 * 뒤로 가면 그 화면을 연 탭(홈)이 아니라 거쳐 온 화면(설정)으로 한 걸음만 돌아간다.
 * 화면 종류를 모르는 순수 함수 — 무엇이 밀려 들어오는 화면인지는 부르는 쪽(navigation/ui.tsx isDeep)이 알려 준다.
 */
export interface Via<S> {
  screen: S;
  /** 거쳐 온 화면이 보던 영역 — 돌아가면 그 영역을 다시 보인다 */
  ti: number;
}

/** cur(보던 영역 curTi)에서 next로 갈 때 새로 적어 둘 '거쳐 온 화면' */
export function viaOnGo<S>(cur: S, curTi: number, next: S, via: Via<S> | null, deep: (s: S) => boolean): Via<S> | null {
  // 탭으로 나가거나 탭에서 들어오면 거쳐 온 화면이 없다
  if (!deep(next) || !deep(cur)) return null;
  // 같은 화면 안에서 넘길 때(영역 → 영역)는 그대로
  if (next === cur) return via;
  // 거쳐 온 화면으로 되돌아가는 길이면 지운다 — 두 화면 사이를 오가며 갇히지 않게
  if (via && via.screen === next) return null;
  return { screen: cur, ti: curTi };
}
