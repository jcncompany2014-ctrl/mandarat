// 예상 실천의 글(ko) — body 갈래. 뼈대는 src/data/plan/groups/body.ts.
import type { BodyId, PlanGroupText } from '../../../data/plan/types';

export const TEXT: Partial<Record<BodyId, PlanGroupText>> = {
  run: {
    name: '달리기',
    keys: ['달리기', '러닝', '조깅', '마라톤', '런닝', '유산소'],
    items: {
      run3: '주 3회 30분 달리기',
      shoes: '발에 맞는 러닝화 고르기',
      km: { text: '올해 300km 달리기', unit: 'km' },
      long: '토요일 아침 길게 달리기',
      race10: '10km 대회 신청하기',
      easy: '말할 수 있는 속도로 달리기',
      races: { text: '대회 3번 나가기', unit: '번' },
      half: '하프 마라톤 완주하기',
      warm: '매일 발목·종아리 풀기',
      form: '달리는 자세 영상으로 점검',
    },
  },
};
