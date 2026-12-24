// 예상 실천 자료의 꼴 — 영역 무리(group)와 목표 묶음(pack).
// 뼈대(유형 · 일정 · 마감)는 src/data/plan/groups/*.ts에, 글(영역 이름 · 열쇠말 · 실천)은 src/i18n/<언어>/plan/*.data.ts에 있다.
// 기기 안에서만 읽는다 — 서버도 AI 호출도 없다. 저장본의 꼴은 그대로다(채운 칸은 여느 칸과 같다).

/** 갈래마다 무리의 이름 — 갈래의 차례와 무리의 차례가 곧 겨룰 때의 차례다 */
export const DOMAINS = {
  body: ['health', 'run', 'strength', 'diet', 'sleep', 'checkup', 'stretch', 'rest', 'quit'],
  mind: ['mind', 'journal', 'routine'],
  work: ['career', 'expertise', 'results', 'network', 'portfolio', 'side', 'jobhunt', 'lead'],
  learn: ['study', 'reading', 'course', 'language', 'writing', 'exam', 'review', 'practice', 'stage'],
  money: ['money', 'saving', 'budget', 'invest', 'income'],
  people: ['people', 'family', 'friends', 'partner', 'parenting', 'community', 'volunteer', 'meet'],
  life: ['hobby', 'adventure', 'travel', 'home', 'digital', 'create', 'content', 'audience', 'departure'],
} as const;

export type DomainId = keyof typeof DOMAINS;
export type BodyId = (typeof DOMAINS)['body'][number];
export type MindId = (typeof DOMAINS)['mind'][number];
export type WorkId = (typeof DOMAINS)['work'][number];
export type LearnId = (typeof DOMAINS)['learn'][number];
export type MoneyId = (typeof DOMAINS)['money'][number];
export type PeopleId = (typeof DOMAINS)['people'][number];
export type LifeId = (typeof DOMAINS)['life'][number];

/** 영역 무리 — 영역 이름이 이 무리에 맞으면 그 무리의 실천을 예상해 권한다 */
export type GroupId = BodyId | MindId | WorkId | LearnId | MoneyId | PeopleId | LifeId;

/** 목표 묶음 — 목표 글이 이 묶음에 맞으면 그 여덟 영역을 예상해 권한다. balance는 기본 여덟 영역(맞는 묶음이 없을 때) */
export type PackId =
  | 'balance' | 'marathon' | 'diet' | 'fitness' | 'exam' | 'language' | 'jobchange' | 'growth'
  | 'saving' | 'reading' | 'writer' | 'startup' | 'family' | 'wellness' | 'travel'
  | 'abroad' | 'skill' | 'athlete' | 'thesis' | 'campus' | 'retire' | 'living' | 'hobby'
  | 'quit' | 'creator' | 'social' | 'parenting';

/** 한 번의 마감 — 칸에 채우는 날부터 센다(한 주 · 한 달 · 석 달 · 반 년 · 한 해) */
export type DueIn = 'week' | 'month' | 'quarter' | 'half' | 'year';

/** 요일(0=일 … 6=토) */
export const DAILY: readonly number[] = [0, 1, 2, 3, 4, 5, 6];
export const WEEKDAYS: readonly number[] = [1, 2, 3, 4, 5];
export const WEEKEND: readonly number[] = [0, 6];

/** 예상 실천 하나의 뼈대 — 글은 언어 자료에서 id로 찾는다 */
export interface PlanItemShape {
  /** 무리 안에서 변하지 않는 이름(영문 소문자 · 숫자) */
  id: string;
  kind: 'once' | 'habit' | 'count' | 'mind';
  /** 습관: 정한 요일 — days와 perWeek 가운데 하나만 */
  days?: readonly number[];
  /** 습관: 주 N회(1~6) */
  perWeek?: number;
  /** 쌓기: 목표 수와 한 번에 더하는 수(없으면 1). 단위는 언어 자료에 */
  goal?: number;
  step?: number;
  /** 한 번: 마감(없으면 마감 없음) */
  dueIn?: DueIn;
}

/** 무리 하나 — 실천 열 개, 권하는 차례대로 */
export interface PlanGroupShape<Id extends GroupId = GroupId> {
  id: Id;
  items: readonly PlanItemShape[];
}

/** 목표 묶음 — 지도의 자리 차례대로 여덟 무리 */
export interface PlanPackShape {
  id: PackId;
  groups: readonly [GroupId, GroupId, GroupId, GroupId, GroupId, GroupId, GroupId, GroupId];
}

/** 무리 하나의 글(한 언어) */
export interface PlanGroupText {
  /** 지도에 적히는 영역 이름 — 짧게 */
  name: string;
  /** 영역 이름에 이 말이 들어 있으면 이 무리(이 언어의 말) */
  keys: readonly string[];
  /** 실천의 글 — 뼈대의 id마다. 쌓기는 단위와 함께 */
  items: Readonly<Record<string, string | { text: string; unit: string }>>;
}

/**
 * 묶음 하나의 글(한 언어) — 목표 글에 이 말이 들어 있으면 이 묶음.
 * 열쇠말의 머리표: '='는 낱말 단위로만, '~'는 여린 말(다른 열쇠말이 맞으면 진다). 함께 쓰면 '~=말' (src/lib/plan.ts keyScore)
 */
export interface PlanPackText {
  keys: readonly string[];
}
