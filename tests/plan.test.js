// 빈 곳을 예상해 권하는 실천(src/lib/plan.ts)과 그 자료(src/data/plan · src/i18n/<언어>/plan).
// 앞쪽은 엔진의 규칙, 뒤쪽은 자료의 품질 — 자료 검사는 채워진 무리마다 돈다.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const { blankDoc, migrate, seedTitles } = require('../src/data/defaults');
const { templates } = require('../src/data/templates');
const { GROUPS, GROUP_ICON, GROUP_TEXT, PACKS, PACK_TEXT } = require('../src/data/plan');
const { DOMAINS } = require('../src/data/plan/types');
const {
  areaGroup, fillAreaPlan, fillChartPlan, fillPlanCells, groupForArea, groupName, matchPack, matchedPack,
  packAreas, planFor, planKey, planThemes, predictedPack,
} = require('../src/lib/plan');
const { autoToday, computeTodayItems, kindOf } = require('../src/lib/routine');
const { textProblems } = require('./i18nLint');
const { ICON_NAMES } = require('../src/types');

const LANGS = ['ko', 'ja', 'en'];
const TODAY = new Date(2026, 9, 14, 9, 30); // 2026-10-14 수요일
const DAY = '2026-10-14';

/** 영역 이름만 정한 빈 표 */
function docWith(titles) {
  const d = blankDoc();
  return { ...d, themes: d.themes.map((t, i) => ({ ...t, title: titles[i] ?? t.title })) };
}
const write = (doc, ti, ai, text) => ({
  ...doc,
  themes: doc.themes.map((t, i) => (i === ti ? { ...t, actions: t.actions.map((a, j) => (j === ai ? { ...a, text } : a)) } : t)),
});
const written = (doc) => doc.themes.reduce((s, t) => s + t.actions.filter((a) => a.text.trim()).length, 0);

/**
 * 열쇠말의 꼴 — 머리표는 '~'(여린 말) 다음에 '='(낱말 단위), 저마다 한 번까지. 그 뒤의 말은 다듬은 소문자.
 * 걸린 까닭들을 돌려준다(없으면 [])
 */
function keyProblems(k) {
  const [, weak, word, body] = /^(~?)(=?)([\s\S]*)$/.exec(k);
  const out = [];
  if (!body) out.push('말이 비었다');
  if (body !== body.trim().toLowerCase()) out.push('다듬은 소문자가 아니다');
  if (/^[~=]/.test(body)) out.push(`머리표가 겹치거나 차례가 바뀌었다(${weak}${word} 뒤)`);
  return out;
}

// ── 엔진 ─────────────────────────────────────────────────────────────────────

test('견줄 꼴: 띄어쓰기 · 대소문자 · 전각을 가리지 않는다', () => {
  assert.equal(planKey(' 주 3회  30분 달리기 '), '주3회30분달리기');
  assert.equal(planKey('Run 30 Minutes'), 'run30minutes');
  assert.equal(planKey('ＲＵＮ'), 'run');
});

test('영역 이름 → 무리: 이름이 같으면 그 무리, 다른 언어로 적어도 맞는다', () => {
  assert.equal(groupForArea('달리기'), 'run');
  assert.equal(groupForArea('ランニング'), 'run');
  assert.equal(groupForArea('Running'), 'run');
  assert.equal(groupForArea('  러닝 · 체력 '), 'run');
  assert.equal(groupForArea('아침 조깅'), 'run');
  assert.equal(groupForArea(''), null);
  assert.equal(groupForArea('ㅁㄴㅇㄹ'), null);
});

test('영어 열쇠말은 낱말 단위로만 맞는다', () => {
  assert.equal(groupForArea('Runway design'), null);
  assert.equal(groupForArea('Morning runs'), 'run');
  assert.equal(groupForArea('Brunch'), null);
});

test('목표 → 묶음: 긴 열쇠말이 이기고, 맞는 말이 없으면 기본 여덟 영역', () => {
  assert.equal(matchedPack('풀코스 마라톤 완주'), 'marathon');
  assert.equal(matchedPack('10kg 감량'), 'diet');
  assert.equal(matchedPack('토익 900점'), 'exam');
  assert.equal(matchedPack('영어 회화 마스터'), 'language');
  assert.equal(matchedPack('이직 성공'), 'jobchange');
  assert.equal(matchedPack('1억 모으기'), 'saving');
  assert.equal(matchedPack('책 50권 읽기'), 'reading');
  assert.equal(matchedPack('책 쓰기'), 'writer');
  assert.equal(matchedPack('유튜브 구독자 1만 명'), 'creator');
  assert.equal(matchedPack('내 가게 창업'), 'startup');
  assert.equal(matchedPack('세계 일주 여행'), 'travel');
  assert.equal(matchedPack('번아웃에서 벗어나기'), 'wellness');
  assert.equal(matchedPack('연봉 한 단계 올리기'), 'growth');
  assert.equal(matchedPack('체력 키우고 푹 자기'), 'fitness');
  assert.equal(matchedPack('일과 삶 균형 맞추기'), 'balance');
  assert.equal(matchedPack('매일 30분 공부하기'), 'exam');
  assert.equal(matchedPack('ㅁㄴㅇㄹ'), null);
  assert.equal(matchedPack('   '), null);
  assert.equal(matchPack('ㅁㄴㅇㄹ'), 'balance');
});

test('목표 → 묶음: 한 글자 열쇠말은 낱말로 떨어져 있을 때만', () => {
  // '책'은 '책상'에, '돈'은 '돈가스'에, '권'은 '권투'에 맞지 않는다
  assert.equal(matchedPack('책상 정리하기'), null);
  assert.equal(matchedPack('돈가스 맛집 100곳'), null);
  assert.equal(matchedPack('권투 배우기'), null);
  assert.equal(matchedPack('책을 많이 읽기'), 'reading');
  assert.equal(matchedPack('돈 걱정 없이 살기'), 'saving');
  assert.equal(matchedPack('올해 50권'), 'reading');
  // 일본어: '本'은 '日本語'에 맞지 않는다
  assert.equal(matchedPack('本を50冊読む'), 'reading');
  assert.notEqual(matchedPack('日本一周'), 'reading');
  assert.equal(matchedPack('日本一周'), 'travel');
});

test('목표 → 묶음: 헷갈리기 쉬운 목표', () => {
  // 직업 이름은 열쇠말이 아니다 — 하려는 일(취업 · 이직)이 이긴다
  assert.equal(matchedPack('개발자로 취업'), 'jobchange');
  // 돈의 크기와 사업의 말이 함께 있으면 사업
  assert.equal(matchedPack('매출 1억'), 'startup');
  assert.equal(matchedPack('부업으로 월 100만 원'), 'startup');
  assert.equal(matchedPack('1억 모으기'), 'saving');
  assert.equal(matchedPack('내 집 마련'), 'saving');
  // 책을 읽는 것과 내는 것
  assert.equal(matchedPack('책 100권 읽기'), 'reading');
  assert.equal(matchedPack('내 책 내기'), 'writer');
  assert.equal(matchedPack('좋은 아빠 되기'), 'parenting');
  assert.equal(matchedPack('금연 성공'), 'quit');
  assert.equal(matchedPack('올해는 나를 위해'), null);
  // 영어: 낱말 하나로는 뜻이 갈리는 말(job · home · weight · company)은 열쇠말이 아니다
  assert.equal(matchedPack('Do my job well'), null);
  assert.equal(matchedPack('Work from home'), null);
  assert.equal(matchedPack('Join a great company'), null);
  assert.equal(matchedPack('Find a job I love'), 'jobchange');
  assert.equal(matchedPack('Buy a house'), 'saving');
  assert.equal(matchedPack('Lose 20 pounds'), 'diet');
  assert.equal(matchedPack('Be a better dad'), 'parenting');
  assert.equal(matchedPack('Become a senior engineer'), 'growth');
  // 일본어
  assert.equal(matchedPack('夫婦の会話を増やす'), 'family');
  assert.equal(matchedPack('売上100万円'), 'startup');
  assert.equal(matchedPack('英会話を身につける'), 'language');
});

test('목표 → 묶음: 일본어 · 영어 목표', () => {
  assert.equal(matchedPack('フルマラソン完走'), 'marathon');
  assert.equal(matchedPack('5キロ減量'), 'diet');
  assert.equal(matchedPack('転職を成功させる'), 'jobchange');
  assert.equal(matchedPack('100万円貯める'), 'saving');
  assert.equal(matchedPack('Run a marathon'), 'marathon');
  assert.equal(matchedPack('Lose 10 kg'), 'diet');
  assert.equal(matchedPack('Get a new job'), 'jobchange');
  assert.equal(matchedPack('Read 50 books'), 'reading');
  assert.equal(matchedPack('Write a book'), 'writer');
  assert.equal(matchedPack('Save for a house'), 'saving');
  assert.equal(matchedPack('Restaurant list'), null);
});

test('묶음은 스물일곱, 저마다 서로 다른 여덟 무리이고 모두 있는 무리다', () => {
  const ids = new Set(Object.values(DOMAINS).flat());
  assert.equal(PACKS.length, 27);
  assert.equal(new Set(PACKS.map((p) => p.id)).size, 27);
  assert.equal(PACKS[PACKS.length - 1].id, 'balance');
  assert.ok(PACKS.findIndex((p) => p.id === 'startup') < PACKS.findIndex((p) => p.id === 'saving'));
  for (const p of PACKS) {
    assert.equal(p.groups.length, 8, p.id);
    assert.equal(new Set(p.groups).size, 8, p.id);
    for (const g of p.groups) assert.ok(ids.has(g), `${p.id}: ${g}`);
    for (const l of LANGS) {
      const keys = PACK_TEXT[l][p.id].keys;
      assert.ok(keys.length >= 3, `${l} ${p.id}`);
      for (const k of keys) assert.deepEqual(keyProblems(k), [], `${l} ${p.id}: ${k}`);
      // 여린 말만으로 된 묶음은 없다 — 제 말이 하나는 있어야 다른 묶음과 겨룬다
      assert.ok(keys.some((k) => !k.startsWith('~')), `${l} ${p.id}: 여린 말뿐이다`);
      // 같은 말을 여리게도 여느 말로도 적지 않는다(여느 말이 이겨서 여린 표시가 헛것이 된다)
      const bodies = keys.map((k) => k.replace(/^~/, ''));
      assert.equal(new Set(bodies).size, bodies.length, `${l} ${p.id}: 같은 말이 둘`);
    }
  }
  for (const id of ids) assert.ok(ICON_NAMES.includes(GROUP_ICON[id]), id);
});

test('권하는 실천: 글 · 유형 설정이 함께 온다', () => {
  const doc = docWith(['달리기']);
  const list = planFor(doc, 0, 'ko', TODAY);
  assert.equal(list.length, 10);
  assert.deepEqual(list[0], { id: 'run.run3', text: '주 3회 30분 달리기', config: { kind: 'habit', perWeek: 3 } });
  assert.deepEqual(list[1], { id: 'run.shoes', text: '발에 맞는 러닝화 고르기', config: { kind: 'once', due: '2026-10-21' } });
  assert.deepEqual(list[2], { id: 'run.km', text: '올해 300km 달리기', config: { kind: 'count', goal: 300, count: 0, unit: 'km', step: 5 } });
  assert.deepEqual(list[3].config, { kind: 'habit', days: [6] });
  assert.deepEqual(list[5].config, { kind: 'mind' });
  assert.deepEqual(list[6].config, { kind: 'count', goal: 3, count: 0, unit: '번' });
  assert.deepEqual(list[8].config, { kind: 'habit', days: [0, 1, 2, 3, 4, 5, 6] });
  assert.equal(planFor(doc, 0, 'en', TODAY)[0].text, 'Run 30 minutes 3 times a week');
  assert.equal(planFor(doc, 0, 'ja', TODAY)[2].config.unit, 'km');
});

test('권하는 실천: 표에 있는 글은 다시 권하지 않는다(띄어쓰기 · 다른 언어로 적혀 있어도)', () => {
  let doc = docWith(['달리기']);
  doc = write(doc, 0, 3, '주3회 30분 달리기');
  doc = write(doc, 5, 0, 'Finish a half marathon');
  const texts = planFor(doc, 0, 'ko', TODAY).map((s) => s.text);
  assert.equal(texts.length, 8);
  assert.ok(!texts.includes('주 3회 30분 달리기'));
  assert.ok(!texts.includes('하프 마라톤 완주하기'));
});

test('이름을 모르는 말로 바꾼 영역에는 권하지 않는다', () => {
  const doc = docWith(['ㅁㄴㅇㄹ']);
  assert.equal(areaGroup(doc, 0), null);
  assert.deepEqual(planFor(doc, 0, 'ko', TODAY), []);
  assert.deepEqual(fillAreaPlan(doc, 0, 'ko', TODAY), []);
});

test('영역 채우기: 빈칸에만, 칸 차례대로', () => {
  let doc = docWith(['달리기']);
  doc = write(doc, 0, 0, '내가 쓴 글');
  doc = write(doc, 0, 4, '또 내가 쓴 글');
  const cells = fillAreaPlan(doc, 0, 'ko', TODAY);
  assert.deepEqual(cells.map((c) => c.ai), [1, 2, 3, 5, 6, 7]);
  assert.ok(cells.every((c) => c.ti === 0));
  assert.equal(cells[0].text, '주 3회 30분 달리기');
  assert.equal(new Set(cells.map((c) => c.text)).size, 6);
});

test('표 채우기: 같은 무리의 영역이 둘이어도 같은 글을 두 번 넣지 않는다', () => {
  const doc = docWith(['달리기', '러닝', 'ㅁㄴㅇㄹ', 'ㅁㄴㅇㄹ', 'ㅁㄴㅇㄹ', 'ㅁㄴㅇㄹ', 'ㅁㄴㅇㄹ', 'ㅁㄴㅇㄹ']);
  const cells = fillChartPlan(doc, 'ko', TODAY);
  assert.equal(cells.filter((c) => c.ti === 0).length, 8);
  assert.equal(cells.filter((c) => c.ti === 1).length, 2); // 열 개 가운데 남은 둘
  assert.equal(new Set(cells.map((c) => planKey(c.text))).size, cells.length);
});

test('표를 한 번에 채워도 마감이 같은 날 몰리지 않는다: 영역 자리마다 며칠씩 벌린다', () => {
  const doc = { ...blankDoc(), themes: planThemes('balance', 'ko') };
  const cells = fillChartPlan(doc, 'ko', TODAY);
  const perDay = new Map();
  for (const c of cells) if (c.config.due) perDay.set(c.config.due, (perDay.get(c.config.due) ?? 0) + 1);
  const soon = [...perDay].filter(([d]) => d < '2027-09-01');
  assert.ok(soon.length >= 12, `마감 날이 ${soon.length}가지`);
  assert.ok(Math.max(...soon.map(([, n]) => n)) <= 2, `같은 날 마감 ${Math.max(...soon.map(([, n]) => n))}개`);
  // 권할 때 보이는 마감과 채울 때의 마감이 같다
  for (let ti = 0; ti < 8; ti++) {
    const shown = planFor(doc, ti, 'ko', TODAY).slice(0, 8);
    assert.deepEqual(cells.filter((c) => c.ti === ti).map((c) => c.config), shown.map((x) => x.config));
  }
});

test('채운 문서: 글과 유형이 함께 적히고, 그 사이에 쓴 칸은 덮지 않는다', () => {
  let doc = docWith(['달리기']);
  const cells = fillAreaPlan(doc, 0, 'ko', TODAY);
  doc = write(doc, 0, 1, '그 사이에 쓴 글');
  const next = fillPlanCells(doc, cells, DAY, TODAY.getTime());
  assert.equal(next.themes[0].actions[1].text, '그 사이에 쓴 글');
  assert.equal(written(next), 8);
  assert.equal(next.areasSet, true);
  const a0 = next.themes[0].actions[0];
  assert.equal(kindOf(a0), 'habit');
  assert.equal(a0.perWeek, 3);
  assert.equal(a0.since, DAY);
  const km = next.themes[0].actions[2];
  assert.equal(kindOf(km), 'count');
  assert.deepEqual([km.goal, km.unit, km.step, km.count ?? 0], [300, 'km', 5, 0]);
  // 저장본 검증을 거쳐도 그대로다(꼴이 여느 칸과 같다)
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(next))).themes[0].actions, next.themes[0].actions);
  // 아무것도 채우지 못하면 같은 문서
  assert.equal(fillPlanCells(next, cells, DAY, TODAY.getTime()), next);
  assert.equal(fillPlanCells(next, [], DAY, TODAY.getTime()), next);
});

test('채운 칸은 오늘로 이어진다: 주 3회 습관은 오늘, 한 주 마감은 사흘 전부터', () => {
  const doc0 = docWith(['달리기']);
  const doc = fillPlanCells(doc0, fillAreaPlan(doc0, 0, 'ko', TODAY), DAY, TODAY.getTime());
  assert.equal(autoToday(doc, 0, 0, TODAY), true); // 주 3회
  assert.equal(autoToday(doc, 0, 1, TODAY), false); // 한 주 뒤 마감
  assert.equal(autoToday(doc, 0, 1, new Date(2026, 9, 18, 9)), true); // 마감 사흘 전
  assert.equal(autoToday(doc, 0, 3, new Date(2026, 9, 17, 9)), true); // 토요일
  assert.equal(autoToday(doc, 0, 3, TODAY), false);
});

test('묶음의 영역으로 연 지도: 이름 · 색 · 아이콘, 실천은 비어 있다', () => {
  const themes = planThemes('marathon', 'ko');
  assert.equal(themes.length, 8);
  assert.equal(themes[0].title, '달리기');
  assert.ok(themes.every((t) => t.actions.length === 8 && t.actions.every((a) => a.text === '' && !a.done)));
  assert.ok(themes.every((t) => ICON_NAMES.includes(t.icon) && /^#[0-9A-Fa-f]{6}$/.test(t.color)));
  assert.equal(new Set(themes.map((t) => t.color)).size, 8);
  assert.deepEqual(packAreas('marathon', 'en').map((a) => a.group), ['run', 'strength', 'stretch', 'diet', 'sleep', 'rest', 'mind', 'routine']);
});

// ── 자료 ─────────────────────────────────────────────────────────────────────

const DOMAIN_OF = new Map(Object.entries(DOMAINS).flatMap(([d, ids]) => ids.map((id) => [id, d])));
const itemOf = (l, g, id) => {
  const v = GROUP_TEXT[l][g]?.items[id];
  return typeof v === 'string' ? { text: v } : v;
};
const LIMIT = { ko: { name: 7, text: 18 }, ja: { name: 8, text: 18 }, en: { name: 14, text: 32 } };
const chars = (s) => [...s].length;

test('자료: 갈래의 무리는 정한 차례대로 — 빠진 무리가 있는 갈래는 아직 쓰는 중이다', () => {
  const have = GROUPS.map((g) => g.id);
  assert.equal(new Set(have).size, have.length);
  for (const g of GROUPS) assert.ok(DOMAIN_OF.has(g.id), g.id);
  // 채워진 것들의 차례는 DOMAINS의 차례와 같다
  const order = Object.values(DOMAINS).flat().filter((id) => have.includes(id));
  assert.deepEqual(have, order);
});

test('자료: 무리마다 실천 열 개 — 유형 · 일정 · 마감의 꼴', () => {
  for (const g of GROUPS) {
    assert.equal(g.items.length, 10, g.id);
    assert.equal(new Set(g.items.map((x) => x.id)).size, 10, g.id);
    for (const it of g.items) {
      const at = `${g.id}.${it.id}`;
      assert.match(it.id, /^[a-z][a-z0-9]*$/, at);
      assert.ok(['once', 'habit', 'count', 'mind'].includes(it.kind), at);
      const keys = Object.keys(it).filter((k) => k !== 'id' && k !== 'kind').sort();
      if (it.kind === 'habit') {
        assert.ok((it.days ? 1 : 0) + (it.perWeek ? 1 : 0) === 1, `${at}: days나 perWeek 가운데 하나`);
        if (it.days) {
          assert.ok(it.days.length >= 1 && it.days.length <= 7, at);
          assert.deepEqual([...it.days], [...new Set(it.days)].sort((a, b) => a - b), at);
          assert.ok(it.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6), at);
        } else assert.ok(Number.isInteger(it.perWeek) && it.perWeek >= 1 && it.perWeek <= 6, at);
        assert.ok(keys.every((k) => k === 'days' || k === 'perWeek'), at);
      } else if (it.kind === 'count') {
        assert.ok(Number.isFinite(it.goal) && it.goal >= 2, `${at}: 목표 수`);
        if (it.step != null) assert.ok(it.step > 0 && it.step < it.goal && it.goal % it.step === 0, `${at}: 한 번에 더하는 수`);
        assert.ok(keys.every((k) => k === 'goal' || k === 'step'), at);
      } else if (it.kind === 'once') {
        assert.ok(['week', 'month', 'quarter', 'half', 'year'].includes(it.dueIn), `${at}: 한 번은 마감과 함께`);
        assert.deepEqual(keys, ['dueIn'], at);
      } else assert.deepEqual(keys, [], at);
    }
  }
});

test('자료: 앞의 여덟 개(한 영역을 다 채우는 것)의 섞임 — 날마다의 짐이 무겁지 않게', () => {
  for (const g of GROUPS) {
    const first = g.items.slice(0, 8);
    const n = (k) => first.filter((x) => x.kind === k).length;
    assert.equal(n('habit'), 2, `${g.id}: 습관은 둘`);
    assert.ok(n('once') >= 2 && n('once') <= 3, `${g.id}: 한 번은 둘이나 셋`);
    assert.ok(n('count') >= 1 && n('count') <= 2, `${g.id}: 쌓기는 하나나 둘`);
    assert.ok(n('mind') >= 1 && n('mind') <= 2, `${g.id}: 마음가짐은 하나나 둘`);
    // 맨 앞은 습관, 앞의 셋은 서로 다른 유형(권하는 세 줄이 고르게)
    assert.equal(first[0].kind, 'habit', g.id);
    assert.equal(new Set(first.slice(0, 3).map((x) => x.kind)).size, 3, `${g.id}: 앞의 셋은 서로 다른 유형`);
    // 채우고 며칠 안에 던져지는 한 번이 하나는 있다
    assert.ok(first.some((x) => x.kind === 'once' && (x.dueIn === 'week' || x.dueIn === 'month')), `${g.id}: 곧 마감인 한 번`);
    // 습관 둘 가운데 하나만 자주(주 4일 넘게) — 다른 하나는 주 하루이틀
    const heavy = first.filter((x) => x.kind === 'habit' && ((x.days?.length ?? 0) > 3 || (x.perWeek ?? 0) > 3)).length;
    const light = first.filter((x) => x.kind === 'habit' && x.days && x.days.length <= 2).length;
    assert.ok(heavy <= 1, `${g.id}: 자주 하는 습관은 하나까지`);
    assert.ok(light >= 1, `${g.id}: 요일을 정한 주 하루이틀 습관이 하나`);
  }
});

test('자료: 세 언어의 글 — 모든 실천에 글, 쌓기에는 단위, 길이, 말투', () => {
  for (const l of LANGS) {
    const seen = new Map();
    const names = new Map();
    for (const g of GROUPS) {
      const t = GROUP_TEXT[l][g.id];
      assert.ok(t, `${l} ${g.id}: 글이 없다`);
      assert.ok(t.name && chars(t.name) <= LIMIT[l].name, `${l} ${g.id}: 이름 '${t.name}'`);
      assert.deepEqual(textProblems(l, t.name), [], `${l} ${g.id}: ${t.name}`);
      assert.ok(!names.has(planKey(t.name)), `${l}: 이름 '${t.name}'이 ${names.get(planKey(t.name))}와 ${g.id}에 둘`);
      names.set(planKey(t.name), g.id);
      assert.ok(t.keys.length >= 3, `${l} ${g.id}: 열쇠말`);
      for (const k of t.keys) assert.deepEqual(keyProblems(k), [], `${l} ${g.id}: 열쇠말 '${k}'`);
      assert.deepEqual(Object.keys(t.items).sort(), g.items.map((x) => x.id).sort(), `${l} ${g.id}: 실천의 id`);
      for (const it of g.items) {
        const at = `${l} ${g.id}.${it.id}`;
        const v = itemOf(l, g.id, it.id);
        assert.ok(v.text && v.text === v.text.trim(), at);
        assert.ok(chars(v.text) <= LIMIT[l].text, `${at}: '${v.text}' ${chars(v.text)}자`);
        assert.deepEqual(textProblems(l, v.text), [], `${at}: ${v.text}`);
        assert.ok(!/[.。]$/.test(v.text), `${at}: 마침표 없이`);
        if (it.kind === 'count') {
          assert.ok(v.unit && chars(v.unit) <= 8 && v.unit === v.unit.trim(), `${at}: 단위`);
          assert.deepEqual(textProblems(l, v.unit), [], at);
        } else assert.equal(v.unit, undefined, `${at}: 쌓기가 아니면 단위 없이`);
        const k = planKey(v.text);
        assert.ok(!seen.has(k), `${l}: '${v.text}'가 ${seen.get(k)}와 ${g.id}.${it.id}에 둘`);
        seen.set(k, `${g.id}.${it.id}`);
      }
    }
  }
});

/** 글에 적은 횟수 · 요일 말이 일정과 맞는가 */
function scheduleSays(l, text) {
  const t = text.toLowerCase();
  if (l === 'ko') {
    const m = /주\s*(\d)\s*(회|번|일)/.exec(t);
    if (m) return { per: Number(m[1]) };
    if (/매일|날마다|하루\s*(한|\d)/.test(t)) return { days: 7 };
    if (/평일/.test(t)) return { set: [1, 2, 3, 4, 5] };
    if (/주말/.test(t)) return { set: [0, 6] };
  } else if (l === 'ja') {
    const m = /週\s*(\d)\s*(回|日)/.exec(t);
    if (m) return { per: Number(m[1]) };
    if (/毎日/.test(t)) return { days: 7 };
    if (/平日/.test(t)) return { set: [1, 2, 3, 4, 5] };
    if (/週末/.test(t)) return { set: [0, 6] };
  } else {
    const m = /(\d) (times|days) a week/.exec(t);
    if (m) return { per: Number(m[1]) };
    if (/twice a week/.test(t)) return { per: 2 };
    if (/once a week/.test(t)) return { per: 1 };
    if (/every day|daily|each day/.test(t)) return { days: 7 };
    if (/weekdays?/.test(t)) return { set: [1, 2, 3, 4, 5] };
    if (/weekends?/.test(t)) return { set: [0, 6] };
  }
  return null;
}

test('자료: 글에 적은 횟수 · 요일이 일정과 맞는다(주 3회라고 쓰고 매일로 정하지 않는다)', () => {
  for (const l of LANGS) for (const g of GROUPS) for (const it of g.items) {
    const v = itemOf(l, g.id, it.id);
    const says = v && scheduleSays(l, v.text);
    if (!says) continue;
    const at = `${l} ${g.id}.${it.id} '${v.text}'`;
    assert.equal(it.kind, 'habit', `${at}: 횟수 · 요일을 적은 글은 습관`);
    if (says.per) assert.ok(it.perWeek === says.per || it.days?.length === says.per, `${at}: 주 ${says.per}회`);
    if (says.days) assert.equal(it.days?.length, 7, `${at}: 매일`);
    if (says.set) assert.deepEqual([...(it.days ?? [])], says.set, at);
  }
});

test('자료: 무리의 이름은 세 언어 어디서나 그 무리로 읽힌다', () => {
  for (const g of GROUPS) for (const l of LANGS) {
    assert.equal(groupForArea(groupName(g.id, l)), g.id, `${l} ${g.id}: ${groupName(g.id, l)}`);
  }
});

test('자료: 글이 다 있는 묶음은 여덟 영역을 열 수 있고, 영역마다 빈칸 여덟을 채운다', () => {
  const have = new Set(GROUPS.map((g) => g.id));
  for (const p of PACKS) {
    if (!p.groups.every((g) => have.has(g))) continue;
    for (const l of LANGS) {
      const doc = { ...blankDoc(), themes: planThemes(p.id, l) };
      assert.deepEqual(doc.themes.map((_, ti) => areaGroup(doc, ti)), [...p.groups], `${l} ${p.id}`);
      const cells = fillChartPlan(doc, l, TODAY);
      assert.equal(cells.length, 64, `${l} ${p.id}`);
      const next = fillPlanCells(doc, cells, DAY, TODAY.getTime());
      assert.equal(written(next), 64, `${l} ${p.id}`);
      // 다 채운 표가 하루에 던지는 일 — 한 주 내내 무겁지 않다
      const loads = [0, 1, 2, 3, 4, 5, 6].map((d) => computeTodayItems(next, new Date(2026, 9, 14 + d, 9)).length);
      assert.ok(Math.max(...loads) <= 16, `${l} ${p.id}: 하루 ${Math.max(...loads)}줄`);
    }
  }
});

test('자료: 기본 영역 이름과 템플릿의 영역 이름 — 채워진 무리에 맞는 것은 그 무리로', () => {
  // 모든 갈래가 채워지면 tests/plan-titles.test.js가 이름마다의 무리를 고정한다. 여기서는 엉뚱한 무리로 가지 않는지만 본다
  const have = new Set(GROUPS.map((g) => g.id));
  for (const l of LANGS) {
    const titles = [...seedTitles(l), ...templates(l).flatMap((t) => t.areas.map((a) => a.title))];
    for (const title of titles) {
      const g = groupForArea(title);
      if (g) assert.ok(have.has(g), `${l} ${title} → ${g}`);
    }
  }
  assert.equal(predictedPack('ㅁㄴㅇㄹ'), null);
});

test('목표 → 묶음: 유학 · 기술 · 선수 · 논문 · 대학 생활 · 은퇴 · 살림 · 취미도 제 여덟 영역을 찾는다', () => {
  const table = [
    ['유학 준비', 'abroad'], ['워킹홀리데이', 'abroad'], ['영어 유학', 'abroad'], ['留学準備', 'abroad'], ['Study abroad', 'abroad'],
    ['코딩 공부', 'skill'], ['AI 공부', 'skill'], ['エンジニアになる', 'skill'], ['Become a developer', 'skill'],
    ['아이돌 데뷔', 'athlete'], ['프로게이머', 'athlete'], ['골프 대회 우승', 'athlete'], ['甲子園出場', 'athlete'], ['Win the championship', 'athlete'],
    ['박사 논문 완성', 'thesis'], ['修士論文を書く', 'thesis'], ['Finish my PhD', 'thesis'],
    ['대학 생활 즐기기', 'campus'], ['大学生活を楽しむ', 'campus'], ['Survive freshman year', 'campus'],
    ['은퇴 준비', 'retire'], ['인생 2막', 'retire'], ['老後に備える', 'retire'], ['Retire by 50', 'retire'],
    ['미니멀 라이프', 'living'], ['독립하기', 'living'], ['一人暮らしを始める', 'living'], ['Declutter my life', 'living'],
    ['피아노 배우기', 'hobby'], ['골프 싱글', 'hobby'], ['ピアノを習う', 'hobby'], ['Learn guitar', 'hobby'],
    // 더 좁은 말이 있으면 그쪽이 이긴다
    ['대학원 합격', 'exam'], ['개발자 이직', 'jobchange'], ['유학 자금 모으기', 'saving'], ['수영 배우기', 'fitness'], ['댄스로 다이어트', 'diet'],
    ['웹소설 작가 데뷔', 'writer'], ['마라톤 완주 메달', 'marathon'], ['연구원으로 취업', 'jobchange'], ['退職して世界一周', 'travel'],
  ];
  for (const [goal, pack] of table) assert.equal(matchedPack(goal), pack, goal);
});

test('목표 → 묶음: 낱말 속에 든 열쇠말에 속지 않는다', () => {
  const table = [
    // '아이'는 낱말로만 — 아이돌 · 아이디어 · 아이폰은 가족이 아니다
    ['아이와 주말 보내기', 'parenting'], ['우리 아이들과 여행', 'parenting'], ['아이디어 노트 만들기', null], ['아이폰 앱 출시', 'startup'],
    // '일주'는 낱말로만 — 일주일은 여행이 아니다
    ['제주 일주', 'travel'], ['일주일에 책 한 권', 'reading'], ['일주일에 세 번 운동', 'fitness'],
    // 같은 길이로 겨루던 말
    ['마음 건강 되찾기', 'wellness'], ['주식 투자 공부', 'saving'], ['投資の勉強', 'saving'], ['신입사원 적응', 'growth'], ['독립 출판', 'writer'],
    ['Lead a healthier life', 'fitness'], ['Research new job options', 'jobchange'], ['Draft my novel', 'writer'], ['Feel accepted', null], ['Excel at work', null],
    ['마음 비우기', 'wellness'], ['기타 등등 정리', null], ['사진 정리하기', null],
  ];
  for (const [goal, pack] of table) assert.equal(matchedPack(goal), pack, goal);
});

test('목표 → 묶음: 낱말 하나로는 뜻이 갈리던 말(raise · house · 이사)과 빠져 있던 말(임신 · 共通テスト · サブ4)', () => {
  const table = [
    // 임신 · 출산은 건강(운동)이 아니라 가족
    ['건강한 임신과 출산', 'family'], ['Have a healthy pregnancy', 'family'], ['妊活をがんばる', 'family'], ['Lose the baby weight', 'diet'],
    // raise: 월급을 올리는 말일 때만 성장 — 키우다 · 모으다는 아니다
    ['Get a raise', 'growth'], ['Negotiate a pay raise', 'growth'], ['Raise happy kids', 'parenting'], ['Raise chickens', null],
    // house: 사는(buy) 말일 때만 저축 — 치우다 · 옮기다는 아니다
    ['Buy a house', 'saving'], ['Save for a house', 'saving'], ['Clean the house', null], ['Keep the house tidy', 'living'], ['Move house by spring', 'living'],
    // 이사: 집을 옮기는 일은 살림, 자리(이사 승진)는 성장 — 낱말 속의 이사(대표이사)는 아니다
    ['이사 잘 마치기', 'living'], ['봄에 이사하기', 'living'], ['이사 승진', 'growth'], ['이사 되기', 'growth'], ['대표이사 취임', null],
    ['引越しの見積もりを取る', 'living'], ['部屋をきれいに保つ', 'living'], ['相撲部屋に入門する', null], ['部屋で筋トレ', 'fitness'],
    // 대학교 1학년 · 대학생은 시험이 아니라 대학 생활
    ['대학교 1학년 잘 보내기', 'campus'], ['알찬 대학생 방학', 'campus'], ['서울대학생 되기', 'exam'], ['Make the most of college', 'campus'],
    // 음악 · 그림
    ['작곡해서 음원 내기', 'hobby'], ['絵が上手くなりたい', 'hobby'], ['絵本を出版する', 'writer'], ['Record an album', 'hobby'],
    // 그 밖에 빠져 있던 말
    ['共通テスト8割', 'exam'], ['模試でA判定', 'exam'], ['サブ4達成', 'marathon'], ['Land my first job', 'jobchange'], ['더 좋은 회사로 옮기기', 'jobchange'], ['직장 옮기기', 'jobchange'], ['짐 옮기기', null],
    ['Earn $1k/month side income', 'startup'], ['Get six-pack abs', 'fitness'],
  ];
  for (const [goal, pack] of table) assert.equal(matchedPack(goal), pack, goal);
});

test('열쇠말의 꼴: 머리표는 ~ 다음에 =, 그 뒤는 다듬은 소문자', () => {
  for (const k of ['건강', '~건강', '=아이', '~=아이', 'a raise', '~healthy', '% raise', '10km']) assert.deepEqual(keyProblems(k), [], k);
  for (const k of ['', '~', '=', '~=', ' 건강', '~ 건강', '건강 ', 'Health', '~Health', '=~아이', '~~건강', '==아이', '~=~아이']) assert.notDeepEqual(keyProblems(k), [], `'${k}'`);
});

test('여린 열쇠말(~): 그 말만 있으면 그 묶음이고, 다른 열쇠말이 하나라도 맞으면 그쪽이 이긴다', () => {
  // 자료에 여린 말로 적혀 있다
  assert.ok(PACK_TEXT.ko.fitness.keys.includes('~건강'));
  assert.ok(PACK_TEXT.ja.exam.keys.includes('~勉強'));
  assert.ok(PACK_TEXT.en.fitness.keys.includes('~healthy'));
  const table = [
    // 그 말만 있는 목표는 그대로
    ['건강 챙기기', 'fitness'], ['행복하게 살기', 'wellness'], ['대학 가기', 'exam'], ['매일 30분 공부하기', 'exam'], ['마음 다스리기', 'wellness'], ['실력 키우기', 'growth'],
    ['健康になる', 'fitness'], ['幸せになる', 'wellness'], ['大学に行く', 'exam'], ['毎日勉強する', 'exam'],
    ['Get healthy', 'fitness'], ['Be happy', 'wellness'], ['Get into college', 'exam'], ['Study more', 'exam'], ['Build my skills', 'growth'],
    // 꾸밈말로 붙었을 때는 좁은 말이 이긴다 — 길이가 같아도('건강' · '가족'), 더 길어도('healthy' · 'family')
    ['건강한 가족', 'family'], ['건강한 노후', 'retire'], ['부모님 건강 챙기기', 'family'], ['건강한 마음 갖기', 'wellness'], ['행복한 노후', 'retire'],
    ['대학 친구들과 여행', 'travel'], ['마음껏 여행하기', 'travel'], ['졸업 여행 가기', 'travel'], ['졸업 논문 쓰기', 'thesis'], ['골프 점수 80대', 'hobby'], ['요리 실력 늘리기', 'hobby'],
    ['家族の健康', 'family'], ['健康な老後', 'retire'], ['幸せな老後', 'retire'], ['大学の友達と旅行', 'travel'], ['卒業旅行に行く', 'travel'],
    ['Healthy family', 'family'], ['Keep my kids healthy', 'parenting'], ['Healthy mind', 'wellness'], ['Happy wife, happy life', 'family'], ['Save for college', 'saving'],
    ['Stronger marriage', 'family'], ['Improve my piano skills', 'hobby'], ['Better conversations with my wife', 'family'], ['Graduate and get a job', 'jobchange'],
    // 공부 · 勉強 · study는 무엇을 공부하는지가 이긴다 — 시험 · 유학의 말이 함께 있으면 그쪽(앞 묶음)
    ['영어 공부', 'language'], ['영어공부 매일 하기', 'language'], ['어학 공부 꾸준히', 'language'], ['수능 영어 공부', 'exam'], ['유학 대비 영어 공부', 'abroad'], ['코딩 공부', 'skill'],
    ['英語の勉強', 'language'], ['英語を勉強する', 'language'], ['受験英語の勉強', 'exam'], ['留学のために英語の勉強', 'abroad'], ['Study Spanish daily', 'language'],
    // 한 글자 열쇠말(1)보다도 낮다
    ['건강과 돈', 'saving'], ['마음껏 책 읽기', 'reading'],
    // 여린 말끼리는 앞 묶음
    ['건강하고 행복하게', 'fitness'], ['Healthy and happy', 'fitness'],
  ];
  for (const [goal, pack] of table) assert.equal(matchedPack(goal), pack, goal);
});

test('여린 열쇠말(~): 낱말 단위(=)에도 붙는다 — 낱말로 떨어져 있을 때만 여리게 맞는다', () => {
  const kept = PACK_TEXT.ko.balance.keys;
  PACK_TEXT.ko.balance.keys = [...kept, '~=가나', '~다라마'];
  try {
    assert.equal(matchedPack('가나 채우기'), 'balance');
    assert.equal(matchedPack('가나를 채우기'), 'balance');
    assert.equal(matchedPack('가나다 채우기'), null, '낱말 속에 든 말');
    assert.equal(matchedPack('다라마 채우기'), 'balance');
    // 길이가 셋인 여린 말도 두 글자 열쇠말에 진다 — 길이를 세지 않는다
    assert.equal(matchedPack('다라마 여행'), 'travel');
    assert.equal(matchedPack('가나 여행'), 'travel');
  } finally {
    PACK_TEXT.ko.balance.keys = kept;
  }
  assert.equal(matchedPack('가나 채우기'), null);
  // 영역 이름 → 무리의 열쇠말도 같은 맞추기를 쓴다
  const run = GROUP_TEXT.ko.run;
  GROUP_TEXT.ko.run = { ...run, keys: [...run.keys, '~다라마'] };
  try {
    assert.equal(groupForArea('다라마'), 'run');
    assert.equal(groupForArea('다라마 독서'), 'reading');
  } finally {
    GROUP_TEXT.ko.run = run;
  }
  assert.equal(groupForArea('다라마'), null);
});

test('목표 → 묶음: 끊기 · 크리에이터 · 사람 만나기', () => {
  const table = [
    // 끊기 — 운동의 말과 겹쳐도 먼저, 더 긴 말(마라톤 · 다이어트)에는 진다
    ['금연 성공', 'quit'], ['술 줄이기', 'quit'], ['건강을 위해 금연', 'quit'], ['금연하고 운동 시작', 'quit'], ['금연하고 마라톤 완주', 'marathon'],
    ['야식 끊기', 'quit'], ['헬스장 끊기', 'fitness'], ['영어 학원 끊기', 'language'],
    ['禁煙する', 'quit'], ['お酒を控える', 'quit'], ['会社をやめる', null],
    ['Quit smoking', 'quit'], ['Stop drinking', 'quit'], ['Stay sober for a year', 'quit'], ['Quit my job', null], ['Drink more water', null],
    // 끊는 것의 이름만 적은 목표 — 영어의 이름은 여린 말이라 다른 일을 함께 적으면 그쪽으로
    ['음주 횟수 줄이기', 'quit'], ['흡연량 줄이기', 'quit'], ['飲酒を減らす', 'quit'], ['休肝日をつくる', 'quit'], ['Cut out alcohol', 'quit'], ['No cigarettes this year', 'quit'],
    ['Write a book about alcohol', 'writer'],
    // 크리에이터 — 글을 싣는 곳(블로그 · 브런치 · 뉴스레터)의 구독자는 작가
    ['유튜브 구독자 1만 명', 'creator'], ['인스타 팔로워 5만', 'creator'], ['팟캐스트 시작', 'creator'], ['구독자 1만 명', 'creator'],
    ['브런치 구독자 1000명', 'writer'], ['뉴스레터 구독자 1000명', 'writer'], ['웹툰 연재', 'writer'],
    ['YouTube登録者1万人', 'creator'], ['ライブ配信を始める', 'creator'], ['noteのフォロワー1000人', 'writer'], ['メルマガ登録者1000人', 'writer'],
    ['Grow my YouTube channel', 'creator'], ['Start a podcast', 'creator'], ['Reach 10k followers', 'creator'], ['1,000 newsletter subscribers', 'writer'], ['Be content with what I have', 'wellness'],
    // 사람 만나기 — 친구 · 봉사는 여린 말이라 다른 일을 함께 하는 목표는 그쪽으로
    ['좋은 사람 만나 연애하기', 'social'], ['인간관계 넓히기', 'social'], ['친구 만들기', 'social'], ['봉사활동 100시간', 'social'], ['여자친구 만들기', 'social'],
    ['좋은 사람 되기', null], ['친구와 유럽 여행', 'travel'], ['친구와 기타 배우기', 'hobby'], ['여자친구와 결혼', 'family'],
    ['婚活で良い人に出会う', 'social'], ['友達を増やす', 'social'], ['恋人をつくる', 'social'], ['ボランティアを続ける', 'social'], ['友達と旅行', 'travel'], ['ボランティアで留学', 'abroad'],
    ['Make new friends', 'social'], ['Find a partner', 'social'], ['Start dating again', 'social'], ['Volunteer 100 hours', 'social'],
    ['Make two close friends this year', 'social'], ['See my friends more often', 'social'], ['Run a marathon with a friend', 'marathon'],
    ['Be a better partner', 'family'], ['Travel with friends', 'travel'], ['Write about friendship', 'writer'], ['Volunteer at my kid’s school', 'parenting'],
  ];
  for (const [goal, pack] of table) assert.equal(matchedPack(goal), pack, goal);
});

test('새 묶음의 첫 영역은 그 목표의 일 그 자체다 — 끊기 · 콘텐츠 · 만남', () => {
  assert.deepEqual(packAreas('quit', 'ko').map((a) => a.name).slice(0, 2), ['끊기', '건강']);
  assert.deepEqual(packAreas('creator', 'ko').map((a) => a.name).slice(0, 2), ['콘텐츠', '구독자']);
  assert.deepEqual(packAreas('social', 'ko').map((a) => a.name).slice(0, 2), ['만남', '친구']);
  assert.deepEqual(packAreas('quit', 'en').map((a) => a.name).slice(0, 2), ['Quitting', 'Health']);
  assert.deepEqual(packAreas('creator', 'ja').map((a) => a.name).slice(0, 2), ['コンテンツ', 'ファン']);
  // 끊기의 실천은 무엇을 끊는지 적지 않는다 — 담배든 술이든 같은 글로 맞는다
  for (const l of ['ko', 'ja', 'en']) {
    const texts = Object.values(GROUP_TEXT[l].quit.items).map((v) => (typeof v === 'string' ? v : v.text)).join(' ');
    assert.doesNotMatch(texts, /담배|술|금연|금주|たばこ|タバコ|お酒|禁煙|禁酒|smok|drink|alcohol|cigarette/i, l);
  }
});

/** 묶음 하나로 표를 채울 때 보이는 글 — 영역마다 앞의 여덟 */
function packShown(id, l) {
  return PACKS.find((p) => p.id === id).groups.flatMap((g) => GROUPS.find((x) => x.id === g).items.slice(0, 8).map((it) => {
    const v = GROUP_TEXT[l][g].items[it.id];
    return typeof v === 'string' ? v : v.text;
  }));
}

test('목표 → 묶음: 아이의 말이 있으면 육아, 없으면 가족', () => {
  const table = [
    ['좋은 엄마 되기', 'parenting'], ['육아 잘하기', 'parenting'], ['아들과 캐치볼', 'parenting'], ['가족과 아이를 위해', 'parenting'], ['출산 후 육아', 'parenting'],
    ['결혼 준비', 'family'], ['신혼 생활 잘하기', 'family'], ['건강한 임신과 출산', 'family'], ['부모님께 효도하기', 'family'], ['아빠 건강 챙기기', 'family'],
    // '아이'는 낱말로만 본다 — 다른 낱말 속에 든 것은 세지 않는다
    ['아이디어 노트 만들기', null], ['아이폰 앱 출시', 'startup'], ['아이돌 데뷔', 'athlete'],
    ['子育てを楽しむ', 'parenting'], ['いいパパになる', 'parenting'], ['娘と遊ぶ', 'parenting'],
    ['結婚式の準備', 'family'], ['妊活をがんばる', 'family'], ['親孝行する', 'family'], ['母親の介護', 'family'],
    ['Be a good mom', 'parenting'], ['Spend more time with my kids', 'parenting'], ['Be a more patient mom', 'parenting'],
    ['Plan our wedding', 'family'], ['Have a healthy pregnancy', 'family'], ['Call my mom every week', 'family'], ['Visit my parents more', 'family'],
    // 아이가 아직 없는 목표 · 내 부모의 이야기는 아이의 말이 있어도 가족
    ['아이 갖기', 'family'], ['건강한 아기 낳기', 'family'], ['좋은 아들 되기', 'family'], ['아빠 되기', 'family'],
    ['子どもがほしい', 'family'], ['安産で元気な赤ちゃん', 'family'], ['赤ちゃんを迎える準備', 'family'], ['Have a baby', 'family'], ['Be a good son', 'family'], ['Call mom every week', 'family'],
  ];
  for (const [goal, pack] of table) assert.equal(matchedPack(goal), pack, goal);
  // 가족 묶음은 아이가 있다고 여기지 않는다 — 육아 영역은 육아 묶음에만
  assert.ok(!PACKS.find((p) => p.id === 'family').groups.includes('parenting'));
  assert.equal(PACKS.find((p) => p.id === 'parenting').groups[0], 'parenting');
  for (const l of ['ko', 'ja', 'en']) assert.doesNotMatch(packShown('family', l).join(' '), /아이|자녀|子ども|子供|child|kid/i, l);
});

test('묶음이 빌려 쓰는 영역은 그 목표에 맞는 말이다', () => {
  const groups = (id) => PACKS.find((p) => p.id === id).groups;
  const shown = (id, l) => packShown(id, l).join(' ');
  // 선수 · 무대의 목표에 사무실의 말(상사 · 고객 · 업계 · 전문서)을 보이지 않는다
  assert.deepEqual(groups('athlete').slice(0, 2), ['practice', 'stage']);
  assert.doesNotMatch(shown('athlete', 'ko'), /상사|고객|업계|전문서|업무/);
  assert.doesNotMatch(shown('athlete', 'ja'), /上司|お客様|業界|専門書|仕事/);
  assert.doesNotMatch(shown('athlete', 'en'), /boss|client|industry|work wins/i);
  // 나라 밖으로 떠나는 목표에는 일의 포트폴리오 대신 떠날 준비를
  assert.ok(groups('abroad').includes('departure'));
  assert.doesNotMatch(shown('abroad', 'ko'), /포트폴리오|업계/);
  // 집을 사려고 모으는 목표에 집 정리를 보이지 않는다
  assert.ok(!groups('saving').includes('home'));
  // 취미의 연습은 시험 공부의 복습이 아니다
  assert.ok(groups('hobby').includes('practice') && !groups('hobby').includes('review'));
  // 모임은 함께 하는 모임의 말로만 — 봉사와 이웃은 봉사 무리에서
  for (const l of ['ko', 'ja', 'en']) {
    const texts = Object.values(GROUP_TEXT[l].community.items).map((v) => (typeof v === 'string' ? v : v.text)).join(' ');
    assert.doesNotMatch(texts, /봉사|쓰레기|이웃|ボランティア|ごみ|近所|volunteer|litter|neighbo/i, l);
  }
  assert.equal(groupForArea('봉사'), 'volunteer');
  assert.equal(groupForArea('동아리'), 'community');
  // 다이어트 묶음의 건강관리는 몸무게를 재는 일부터 보인다
  assert.ok(groups('diet').includes('checkup'));
  assert.equal(GROUPS.find((x) => x.id === 'checkup').items[0].id, 'measure');
  assert.match(GROUP_TEXT.ko.checkup.items.measure, /체중/);
});

test('한 영역 안에 같은 일을 두 번 적지 않는다 — 무지출 · 강의 수', () => {
  for (const l of ['ko', 'ja', 'en']) {
    const texts = (g) => Object.values(GROUP_TEXT[l][g].items).map((v) => (typeof v === 'string' ? v : v.text));
    assert.equal(texts('budget').filter((t) => /무지출|お金を使わない|no-spend/.test(t)).length, 1, l);
    assert.equal(texts('course').filter((t) => /\d{2,}강|\d{2,}回分|\d{2,} lessons/.test(t)).length, 0, l);
  }
});

