// 예상 실천의 뼈대 — mind 갈래. 글은 src/i18n/<언어>/plan/mind.data.ts.
// 요일을 정한 습관: 토 마음(휴대폰 없는 산책), 일 기록(한 주 돌아보기), 금 루틴(책상 정리).
import { DAILY, WEEKDAYS, type MindId, type PlanGroupShape } from '../types';

export const GROUPS: readonly PlanGroupShape<MindId>[] = [
  {
    id: 'mind',
    items: [
      { id: 'meditate', kind: 'habit', days: DAILY },
      { id: 'spot', kind: 'once', dueIn: 'week' },
      { id: 'thanks', kind: 'count', goal: 300 },
      { id: 'walk', kind: 'habit', days: [6] },
      { id: 'book', kind: 'once', dueIn: 'quarter' },
      { id: 'name', kind: 'mind' },
      { id: 'breaths', kind: 'mind' },
      { id: 'quiet', kind: 'once', dueIn: 'half' },
      { id: 'breathing', kind: 'habit', perWeek: 3 },
      { id: 'lifts', kind: 'once', dueIn: 'month' },
    ],
  },
  {
    id: 'journal',
    items: [
      { id: 'lines', kind: 'habit', days: DAILY },
      { id: 'notebook', kind: 'once', dueIn: 'week' },
      { id: 'months', kind: 'count', goal: 12 },
      { id: 'weekly', kind: 'habit', days: [0] },
      { id: 'reread', kind: 'once', dueIn: 'quarter' },
      { id: 'honest', kind: 'mind' },
      { id: 'resume', kind: 'mind' },
      { id: 'scenes', kind: 'once', dueIn: 'year' },
      { id: 'wins', kind: 'habit', perWeek: 3 },
      { id: 'letter', kind: 'once', dueIn: 'month' },
    ],
  },
  {
    id: 'routine',
    items: [
      { id: 'top3', kind: 'habit', days: WEEKDAYS },
      { id: 'morning', kind: 'once', dueIn: 'month' },
      { id: 'days', kind: 'count', goal: 200 },
      { id: 'desk', kind: 'habit', days: [5] },
      { id: 'evening', kind: 'once', dueIn: 'quarter' },
      { id: 'curtains', kind: 'mind' },
      { id: 'stack', kind: 'mind' },
      { id: 'sixtysix', kind: 'once', dueIn: 'half' },
      { id: 'daylight', kind: 'habit', perWeek: 3 },
      { id: 'timetable', kind: 'once', dueIn: 'month' },
    ],
  },
];
