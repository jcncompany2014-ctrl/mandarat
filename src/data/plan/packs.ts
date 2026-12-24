// 목표 묶음 — 목표의 갈래마다 지도의 여덟 자리에 놓을 영역 무리. 열쇠말은 src/i18n/<언어>/plan/packs.data.ts.
// 차례가 곧 겨룰 때의 차례다(같은 길이의 열쇠말이 둘 맞으면 앞의 묶음) — '매출 1억'은 저축보다 사업이 먼저.
import type { PlanPackShape } from './types';

export const PACKS: readonly PlanPackShape[] = [
  // 유학 · 워홀 — 어학 · 시험 · 여행의 말과 겹칠 때 먼저('유학 영어')
  { id: 'abroad', groups: ['language', 'exam', 'saving', 'departure', 'people', 'health', 'adventure', 'mind'] },
  { id: 'marathon', groups: ['run', 'strength', 'stretch', 'diet', 'sleep', 'rest', 'mind', 'routine'] },
  { id: 'diet', groups: ['diet', 'run', 'strength', 'sleep', 'routine', 'mind', 'checkup', 'rest'] },
  // 끊기(금연 · 금주 · 절주) — 운동의 말과 겹치면 먼저('금연하고 운동')
  { id: 'quit', groups: ['quit', 'health', 'mind', 'routine', 'journal', 'sleep', 'hobby', 'people'] },
  { id: 'fitness', groups: ['strength', 'run', 'stretch', 'diet', 'sleep', 'rest', 'checkup', 'routine'] },
  // 일에 쓰는 기술(코딩 · 편집) — '코딩 공부'는 시험보다 먼저
  { id: 'skill', groups: ['study', 'course', 'review', 'portfolio', 'expertise', 'network', 'routine', 'health'] },
  { id: 'exam', groups: ['exam', 'study', 'review', 'routine', 'sleep', 'health', 'mind', 'rest'] },
  { id: 'language', groups: ['language', 'course', 'reading', 'writing', 'review', 'routine', 'community', 'travel'] },
  { id: 'jobchange', groups: ['jobhunt', 'portfolio', 'expertise', 'network', 'study', 'money', 'health', 'mind'] },
  { id: 'growth', groups: ['expertise', 'results', 'network', 'lead', 'study', 'portfolio', 'health', 'money'] },
  { id: 'startup', groups: ['side', 'income', 'expertise', 'network', 'results', 'money', 'health', 'mind'] },
  { id: 'saving', groups: ['saving', 'budget', 'invest', 'income', 'career', 'study', 'health', 'mind'] },
  { id: 'reading', groups: ['reading', 'writing', 'review', 'routine', 'digital', 'community', 'study', 'rest'] },
  { id: 'writer', groups: ['create', 'writing', 'reading', 'routine', 'portfolio', 'network', 'income', 'mind'] },
  // 채널을 키우는 사람(유튜브 · 인스타 · 팟캐스트) — 글의 말과 겹치면 글이 먼저('뉴스레터 구독자')
  { id: 'creator', groups: ['content', 'audience', 'expertise', 'network', 'routine', 'income', 'health', 'mind'] },
  // 아이를 키우는 일(육아 · 좋은 부모) — 가족의 말과 겹치면 먼저('가족과 아이')
  { id: 'parenting', groups: ['parenting', 'family', 'partner', 'home', 'money', 'health', 'friends', 'mind'] },
  // 가족 · 결혼 · 부부 · 임신 — 아이가 있다고 여기지 않는다(육아 영역은 위의 묶음에만)
  { id: 'family', groups: ['family', 'partner', 'rest', 'home', 'money', 'health', 'friends', 'mind'] },
  { id: 'wellness', groups: ['mind', 'rest', 'sleep', 'health', 'journal', 'people', 'hobby', 'digital'] },
  { id: 'travel', groups: ['travel', 'saving', 'language', 'adventure', 'health', 'create', 'friends', 'budget'] },
  // 선수 · 무대에 서는 사람(우승 · 데뷔 · 오디션)
  { id: 'athlete', groups: ['practice', 'stage', 'health', 'routine', 'sleep', 'rest', 'journal', 'mind'] },
  { id: 'thesis', groups: ['writing', 'study', 'reading', 'review', 'routine', 'network', 'health', 'mind'] },
  { id: 'campus', groups: ['study', 'exam', 'friends', 'community', 'language', 'jobhunt', 'health', 'adventure'] },
  { id: 'retire', groups: ['money', 'invest', 'health', 'hobby', 'people', 'study', 'home', 'adventure'] },
  { id: 'living', groups: ['home', 'budget', 'digital', 'routine', 'rest', 'mind', 'health', 'people'] },
  // 사람을 만나는 일(친구 · 연애 · 인간관계 · 봉사) — 가족 · 여행의 말과 겹치면 그쪽이 먼저('친구와 여행')
  { id: 'social', groups: ['meet', 'friends', 'people', 'community', 'volunteer', 'family', 'hobby', 'mind'] },
  // 취미로 배우는 것(악기 · 그림 · 운동) — 겹치면 앞의 묶음이 이긴다('수영'은 운동)
  { id: 'hobby', groups: ['hobby', 'course', 'practice', 'routine', 'create', 'community', 'adventure', 'rest'] },
  // 기본 여덟 영역(건강 · 커리어 · 자기계발 · 관계 · 재정 · 취미 · 마음챙김 · 모험) — 맞는 묶음이 없을 때
  { id: 'balance', groups: ['health', 'career', 'study', 'people', 'money', 'hobby', 'mind', 'adventure'] },
];
