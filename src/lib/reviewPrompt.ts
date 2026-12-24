// 앱스토어 평가 요청 — 애플의 기본 별점 창(expo-store-review)을, 꾸준히 써 온 사람에게 조용한 때 한 번 청한다.
// 언제 묻는지는 lib/reviewAsk(순수 판단), 부르는 곳은 navigation/Root의 ReviewAsk(홈 · 통계로 옮겨 왔을 때) 하나뿐이다.
// 버튼에 달지 않는다(Apple 지침). 창을 실제로 띄울지는 iOS가 정한다 — 한 해 세 번까지, 설정에서 끈 사람에게는 뜨지 않는다.
// TestFlight 판에서는 isAvailableAsync가 false라 뜨지 않는다. 웹에서는 아무것도 하지 않는다.
// 모듈이 없거나 실패해도 앱은 그대로 간다(haptics와 같다) — 절대 던지지 않는다.
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { APP_VERSION } from './appInfo';
import { STORE_KEYS } from './contracts';
import { shouldAskReview } from './reviewAsk';

/** 평가 요청을 쓰는가 — 끄려면 false */
export const REVIEW_ASK = true;

let asking = false;

/** 물을 때면 별점 창을 청한다 — 청했으면 true */
export async function askReviewIfDue(closedDays: readonly string[] | undefined, today: string): Promise<boolean> {
  if (!REVIEW_ASK || Platform.OS !== 'ios' || asking) return false;
  // 저장소를 읽기 전에 싼 판단부터 — 거의 언제나 여기서 끝난다
  if (!shouldAskReview({ closedDays, today, askedVersion: null, version: APP_VERSION })) return false;
  asking = true;
  try {
    const asked = await AsyncStorage.getItem(STORE_KEYS.review);
    if (!shouldAskReview({ closedDays, today, askedVersion: asked, version: APP_VERSION })) return false;
    if (!(await StoreReview.isAvailableAsync())) return false;
    // 먼저 적는다 — 창이 떴는지는 앱이 알 수 없고, 청하다 실패해도 다시 조르지 않는다
    await AsyncStorage.setItem(STORE_KEYS.review, APP_VERSION);
    await StoreReview.requestReview();
    return true;
  } catch {
    return false;
  } finally {
    asking = false;
  }
}
