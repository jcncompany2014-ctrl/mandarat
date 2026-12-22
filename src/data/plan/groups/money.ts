// 예상 실천의 뼈대 — money 갈래. 글은 src/i18n/<언어>/plan/money.data.ts.
// 쌓기는 금액이 아니라 횟수 · 달 · 날을 센다 — 목표 수가 세 언어에 같아서(만 원과 万円은 값이 다르다), 어느 살림에도 맞게.
// 요일을 정한 습관은 무리마다 다른 날에 둔다(일 재정 · 금 저축 · 월 가계부 · 토 투자 · 화 수입).
import { DAILY, type MoneyId, type PlanGroupShape } from '../types';

export const GROUPS: readonly PlanGroupShape<MoneyId>[] = [
  {
    id: 'money',
    items: [
      { id: 'log', kind: 'habit', days: DAILY },
      { id: 'fixed', kind: 'once', dueIn: 'week' },
      { id: 'closing', kind: 'count', goal: 12 },
      { id: 'sunday', kind: 'habit', days: [0] },
      { id: 'networth', kind: 'once', dueIn: 'quarter' },
      { id: 'less', kind: 'mind' },
      { id: 'wait', kind: 'mind' },
      { id: 'cushion', kind: 'once', dueIn: 'year' },
      { id: 'balance', kind: 'habit', perWeek: 1 },
      { id: 'cover', kind: 'once', dueIn: 'quarter' },
    ],
  },
  {
    id: 'saving',
    items: [
      { id: 'daily', kind: 'habit', days: DAILY },
      { id: 'auto', kind: 'once', dueIn: 'month' },
      { id: 'months', kind: 'count', goal: 12 },
      { id: 'record', kind: 'habit', days: [5] },
      { id: 'dormant', kind: 'once', dueIn: 'quarter' },
      { id: 'first', kind: 'mind' },
      { id: 'noskip', kind: 'mind' },
      { id: 'goal', kind: 'once', dueIn: 'year' },
      { id: 'sweep', kind: 'habit', perWeek: 1 },
      { id: 'account', kind: 'once', dueIn: 'month' },
    ],
  },
  {
    id: 'budget',
    items: [
      { id: 'daily', kind: 'habit', days: DAILY },
      { id: 'tool', kind: 'once', dueIn: 'week' },
      { id: 'nospend', kind: 'count', goal: 100 },
      { id: 'week', kind: 'habit', days: [1] },
      { id: 'subs', kind: 'once', dueIn: 'quarter' },
      { id: 'needs', kind: 'mind' },
      { id: 'cheap', kind: 'mind' },
      { id: 'year', kind: 'once', dueIn: 'year' },
      { id: 'nospend2', kind: 'habit', perWeek: 2 },
      { id: 'phone', kind: 'once', dueIn: 'quarter' },
    ],
  },
  {
    id: 'invest',
    items: [
      { id: 'study3', kind: 'habit', perWeek: 3 },
      { id: 'primer', kind: 'once', dueIn: 'month' },
      { id: 'books', kind: 'count', goal: 6 },
      { id: 'news', kind: 'habit', days: [6] },
      { id: 'rules', kind: 'once', dueIn: 'quarter' },
      { id: 'know', kind: 'mind' },
      { id: 'spare', kind: 'mind' },
      { id: 'accounts', kind: 'once', dueIn: 'half' },
      { id: 'journal', kind: 'habit', perWeek: 1 },
      { id: 'fees', kind: 'once', dueIn: 'quarter' },
    ],
  },
  {
    id: 'income',
    items: [
      { id: 'side3', kind: 'habit', perWeek: 3 },
      { id: 'sources', kind: 'once', dueIn: 'month' },
      { id: 'sell', kind: 'count', goal: 20 },
      { id: 'market', kind: 'habit', days: [2] },
      { id: 'rate', kind: 'once', dueIn: 'quarter' },
      { id: 'worth', kind: 'mind' },
      { id: 'same', kind: 'mind' },
      { id: 'negotiate', kind: 'once', dueIn: 'year' },
      { id: 'ideas', kind: 'habit', perWeek: 1 },
      { id: 'start', kind: 'once', dueIn: 'quarter' },
    ],
  },
];
