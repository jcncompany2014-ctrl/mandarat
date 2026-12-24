// 영역 이름마다의 무리를 고정한다 — 기본 영역 · 템플릿 영역은 모두 예상 실천을 받고, 서로 다른 무리로 간다.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const { seedTitles } = require('../src/data/defaults');
const { templates } = require('../src/data/templates');
const { GROUPS, PACKS } = require('../src/data/plan');
const { DOMAINS } = require('../src/data/plan/types');
const { groupForArea, groupName, packAreas, predictedPack } = require('../src/lib/plan');

const LANGS = ['ko', 'ja', 'en'];
const ALL = Object.values(DOMAINS).flat();

test('쉰한 무리가 모두 채워져 있다', () => {
  assert.deepEqual(GROUPS.map((g) => g.id), ALL);
  assert.equal(ALL.length, 51);
});

test('기본 여덟 영역은 세 언어 모두 기본 묶음의 무리로 읽힌다', () => {
  const want = PACKS.find((p) => p.id === 'balance').groups;
  for (const l of LANGS) assert.deepEqual(seedTitles(l).map(groupForArea), [...want], l);
});

/** 템플릿의 영역이 가는 무리 — 한 템플릿 안에서 서로 다르다(같은 무리가 둘이면 뒤 영역에 권할 것이 모자란다) */
const TEMPLATE_GROUPS = {
  balance: ['health', 'career', 'study', 'people', 'money', 'hobby', 'mind', 'adventure'],
  health: ['health', 'diet', 'sleep', 'mind', 'routine', 'stretch', 'rest', 'checkup'],
  career: ['expertise', 'network', 'results', 'side', 'study', 'portfolio', 'health', 'money'],
  learn: ['reading', 'course', 'language', 'writing', 'review', 'exam', 'routine', 'journal'],
};

test('템플릿의 영역 이름은 세 언어 모두 정한 무리로 읽힌다', () => {
  for (const l of LANGS) for (const t of templates(l)) {
    const got = t.areas.map((a) => groupForArea(a.title));
    assert.deepEqual(got, TEMPLATE_GROUPS[t.id], `${l} ${t.id}: ${t.areas.map((a) => a.title).join(' · ')}`);
  }
});

test('흔히 적는 영역 이름', () => {
  const ko = {
    건강: 'health', 운동: 'health', 체력: 'health', 러닝: 'run', 달리기: 'run', 헬스: 'strength', 근력: 'strength', 다이어트: 'diet', 식단: 'diet',
    수면: 'sleep', 잠: 'sleep', 건강검진: 'checkup', 스트레칭: 'stretch', 요가: 'stretch', 휴식: 'rest',
    마음: 'mind', 멘탈: 'mind', 명상: 'mind', 일기: 'journal', 회고: 'journal', 루틴: 'routine', 습관: 'routine',
    커리어: 'career', 일: 'career', 업무: 'career', 전문성: 'expertise', 성과: 'results', 인맥: 'network', 포트폴리오: 'portfolio',
    부업: 'side', '사이드 프로젝트': 'side', 이직: 'jobhunt', 취업: 'jobhunt', 리더십: 'lead',
    자기계발: 'study', 공부: 'study', 독서: 'reading', 책: 'reading', 강의: 'course', 영어: 'language', 외국어: 'language', 글쓰기: 'writing',
    자격증: 'exam', 시험: 'exam', 복습: 'review',
    재정: 'money', 돈: 'money', 저축: 'saving', 가계부: 'budget', 투자: 'invest', 수입: 'income',
    관계: 'people', 가족: 'family', 친구: 'friends', 연인: 'partner', 부부: 'partner', 육아: 'parenting', 아이: 'parenting', 모임: 'community', 동아리: 'community', 봉사: 'volunteer', 이웃: 'volunteer',
    취미: 'hobby', 모험: 'adventure', 도전: 'adventure', 여행: 'travel', 집: 'home', 살림: 'home', 정리: 'home', 스마트폰: 'digital', 블로그: 'create', 유튜브: 'content', 구독자: 'audience', 금연: 'quit', 소개팅: 'meet', 연습: 'practice', 대회: 'stage', 비자: 'departure',
  };
  for (const [title, g] of Object.entries(ko)) assert.equal(groupForArea(title), g, title);
  const ja = { 健康: 'health', 運動: 'health', ランニング: 'run', 筋トレ: 'strength', 食事: 'diet', 睡眠: 'sleep', 仕事: 'career', 読書: 'reading', 英語: 'language', お金: 'money', 貯金: 'saving', 家族: 'family', 友人: 'friends', 趣味: 'hobby', 旅行: 'travel', 心: 'mind' };
  for (const [title, g] of Object.entries(ja)) assert.equal(groupForArea(title), g, title);
  const en = { Health: 'health', Fitness: 'health', Running: 'run', Strength: 'strength', Diet: 'diet', Sleep: 'sleep', Career: 'career', Work: 'career', Reading: 'reading', English: 'language', Money: 'money', Savings: 'saving', Family: 'family', Friends: 'friends', Hobbies: 'hobby', Travel: 'travel', Mind: 'mind', Home: 'home' };
  for (const [title, g] of Object.entries(en)) assert.equal(groupForArea(title), g, title);
  // 낱말 속에 든 말로 엉뚱한 무리에 가지 않는다
  for (const title of ['매일', '생일', '책상', '돈가스', 'ㅁㄴㅇㄹ', 'Restaurant', 'Homework club']) {
    const g = groupForArea(title);
    assert.ok(g === null || !['career', 'reading', 'money', 'rest', 'home'].includes(g), `${title} → ${g}`);
  }
});

test('묶음은 세 언어 모두 여덟 영역의 이름을 갖고, 그 이름은 제 무리로 읽힌다', () => {
  for (const p of PACKS) for (const l of LANGS) {
    const areas = packAreas(p.id, l);
    assert.ok(areas.every((a) => a.name), `${l} ${p.id}`);
    assert.equal(new Set(areas.map((a) => a.name)).size, 8, `${l} ${p.id}`);
    assert.deepEqual(areas.map((a) => groupForArea(a.name)), [...p.groups], `${l} ${p.id}`);
    for (const g of p.groups) assert.equal(groupName(g, l), areas[p.groups.indexOf(g)].name);
  }
  assert.equal(predictedPack('풀코스 마라톤 완주'), 'marathon');
  assert.equal(predictedPack('일과 삶 균형 맞추기'), null);
  assert.equal(predictedPack('행복하게 살기'), 'wellness');
});
