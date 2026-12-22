// 予想する行動の文(ja) — body。骨組みは src/data/plan/groups/body.ts。
import type { BodyId, PlanGroupText } from '../../../data/plan/types';

export const TEXT: Partial<Record<BodyId, PlanGroupText>> = {
  run: {
    name: 'ランニング',
    keys: ['ランニング', '走る', 'ジョギング', 'マラソン', 'ラン', '有酸素'],
    items: {
      run3: '週3回30分走る',
      shoes: '足に合うシューズを選ぶ',
      km: { text: '今年300km走る', unit: 'km' },
      long: '土曜の朝に長く走る',
      race10: '10kmの大会に申し込む',
      easy: '話せる速さで走る',
      races: { text: '大会に3回出る', unit: '回' },
      half: 'ハーフマラソンを走りきる',
      warm: '毎日足首とふくらはぎをほぐす',
      form: '走る姿勢を動画で見直す',
    },
  },
};
