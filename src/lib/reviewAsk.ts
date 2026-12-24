// 앱스토어 평가 요청을 언제 할지 — RN 의존 없는 순수 판단. 창을 청하는 일은 lib/reviewPrompt가 한다.
// 묻는 때: 하루를 마감한 날이 REVIEW_MIN_CLOSED번 이상이고, 오늘도 마감한 뒤 홈이나 통계로 옮겨 왔을 때.
// 한 판(app.json의 version)에 한 번만 묻는다. 물은 판은 기기에 적는다(STORE_KEYS.review — 문서 · 백업 · iCloud에는 들어가지 않는다).

/** 평가를 묻기 전에 마감해 본 날 수 — 다섯 날을 끝까지 해 본 사람에게만 */
export const REVIEW_MIN_CLOSED = 5;
/** 화면을 옮긴 뒤 묻기까지(ms) — 옮겨 온 화면이 다 그려진 다음 */
export const REVIEW_WAIT = 900;

export interface ReviewState {
  /** 마감한 날들(MandaratDoc.closedDays) */
  closedDays: readonly string[] | undefined;
  /** 오늘('YYYY-MM-DD') */
  today: string;
  /** 이 기기에서 마지막으로 물은 판 — 물은 적이 없으면 null */
  askedVersion: string | null;
  /** 지금 판 */
  version: string;
}

/** 지금 물어도 되는가 — 오늘을 마감했고, 마감한 날이 충분하고, 이 판에서 아직 묻지 않았다 */
export function shouldAskReview(s: ReviewState): boolean {
  const days = s.closedDays ?? [];
  if (!days.includes(s.today)) return false;
  if (new Set(days.filter((d) => d <= s.today)).size < REVIEW_MIN_CLOSED) return false;
  return s.askedVersion !== s.version;
}
