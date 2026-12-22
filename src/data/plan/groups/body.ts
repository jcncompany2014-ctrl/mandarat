// 예상 실천의 뼈대 — body 갈래. 글은 src/i18n/<언어>/plan/body.data.ts.
import { DAILY, type BodyId, type PlanGroupShape } from '../types';

export const GROUPS: readonly PlanGroupShape<BodyId>[] = [
  {
    id: 'run',
    items: [
      { id: 'run3', kind: 'habit', perWeek: 3 },
      { id: 'shoes', kind: 'once', dueIn: 'week' },
      { id: 'km', kind: 'count', goal: 300, step: 5 },
      { id: 'long', kind: 'habit', days: [6] },
      { id: 'race10', kind: 'once', dueIn: 'quarter' },
      { id: 'easy', kind: 'mind' },
      { id: 'races', kind: 'count', goal: 3 },
      { id: 'half', kind: 'once', dueIn: 'year' },
      { id: 'warm', kind: 'habit', days: DAILY },
      { id: 'form', kind: 'once', dueIn: 'month' },
    ],
  },
];
