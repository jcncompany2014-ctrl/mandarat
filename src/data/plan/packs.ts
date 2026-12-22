// 목표 묶음 — 목표의 갈래마다 지도의 여덟 자리에 놓을 영역 무리. 열쇠말은 src/i18n/<언어>/plan/packs.data.ts.
// 차례가 곧 겨룰 때의 차례다(같은 길이의 열쇠말이 둘 맞으면 앞의 묶음) — '매출 1억'은 저축보다 사업이 먼저.
import type { PlanPackShape } from './types';

export const PACKS: readonly PlanPackShape[] = [
  { id: 'marathon', groups: ['run', 'strength', 'stretch', 'diet', 'sleep', 'rest', 'mind', 'routine'] },
  { id: 'diet', groups: ['diet', 'run', 'strength', 'sleep', 'routine', 'mind', 'checkup', 'rest'] },
  { id: 'fitness', groups: ['strength', 'run', 'stretch', 'diet', 'sleep', 'rest', 'checkup', 'routine'] },
  { id: 'exam', groups: ['exam', 'study', 'review', 'routine', 'sleep', 'health', 'mind', 'rest'] },
  { id: 'language', groups: ['language', 'course', 'reading', 'writing', 'review', 'routine', 'community', 'travel'] },
  { id: 'jobchange', groups: ['jobhunt', 'portfolio', 'expertise', 'network', 'study', 'money', 'health', 'mind'] },
  { id: 'growth', groups: ['expertise', 'results', 'network', 'lead', 'study', 'portfolio', 'health', 'money'] },
  { id: 'startup', groups: ['side', 'income', 'expertise', 'network', 'results', 'money', 'health', 'mind'] },
  { id: 'saving', groups: ['saving', 'budget', 'invest', 'income', 'career', 'study', 'home', 'mind'] },
  { id: 'reading', groups: ['reading', 'writing', 'review', 'routine', 'digital', 'community', 'study', 'rest'] },
  { id: 'writer', groups: ['create', 'writing', 'reading', 'routine', 'portfolio', 'network', 'income', 'mind'] },
  { id: 'family', groups: ['family', 'partner', 'parenting', 'home', 'money', 'health', 'friends', 'mind'] },
  { id: 'wellness', groups: ['mind', 'rest', 'sleep', 'health', 'journal', 'people', 'hobby', 'digital'] },
  { id: 'travel', groups: ['travel', 'saving', 'language', 'adventure', 'health', 'create', 'friends', 'budget'] },
  // 기본 여덟 영역(건강 · 커리어 · 자기계발 · 관계 · 재정 · 취미 · 마음챙김 · 모험) — 맞는 묶음이 없을 때
  { id: 'balance', groups: ['health', 'career', 'study', 'people', 'money', 'hobby', 'mind', 'adventure'] },
];
