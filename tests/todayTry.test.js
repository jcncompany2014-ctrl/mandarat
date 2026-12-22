// '오늘 해 볼 것' — 적어 두었지만 저절로는 오늘에 오지 않는 칸을 권하는 규칙(src/lib/todayTry.ts)과 오늘 화면의 자리.
// 순수 계산은 값으로, 화면(.tsx)은 RN 없이 불러올 수 없어 소스의 모양으로 본다.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { msg, LANGS } = require('../src/i18n');
const { todayItems, ymd } = require('../src/lib/routine');
const { addCount } = require('../src/lib/kinds');
const T = require('../src/lib/todayTry');

const ROOT = path.join(__dirname, '..');
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const slice = (s, start, end) => {
  const i = s.indexOf(start);
  assert.ok(i >= 0, `missing: ${start}`);
  const j = end ? s.indexOf(end, i + start.length) : -1;
  return s.slice(i, j > i ? j : undefined);
};

const WED = new Date(2026, 9, 14, 9, 30); // 2026-10-14 수요일
const day = (n) => new Date(2026, 9, 14 + n, 9, 30);
const EVERY = [0, 1, 2, 3, 4, 5, 6];

/** 여덟 영역 문서 — fill은 { 'ti-ai': 칸 } */
function mk(fill = {}, more = {}) {
  return {
    themes: Array.from({ length: 8 }, (_, ti) => ({
      title: `영역 ${ti + 1}`, color: '#000000', icon: 'heart',
      actions: Array.from({ length: 8 }, (_, ai) => ({ text: '', note: '', done: false, ...(fill[`${ti}-${ai}`] ?? {}) })),
    })),
    dayLog: {}, todayKeys: [], todayExtra: [], ...more,
  };
}
const once = (text, more = {}) => ({ text, ...more });
const count = (text, n, goal, more = {}) => ({ text, kind: 'count', count: n, goal, unit: '권', ...more });
const habit = (text, more = {}) => ({ text, kind: 'habit', days: EVERY, ...more });
const keys = (list) => list.map((t) => t.key);
const whys = (list) => list.map((t) => t.why);

// ── 후보 ─────────────────────────────────────────────────────────────────────

test('후보 — 적었고 · 달성하지 않았고 · 오늘 목록에 없는 한 번(마감 없음 · 마감이 멂)과 목표에 못 미친 쌓기', () => {
  const doc = mk({
    '0-0': once('마감 없는 한 번'),
    '1-0': once('마감이 먼 한 번', { due: '2026-11-28' }),
    '2-0': count('책 12권', 7, 12),
  });
  const got = T.todayTry(doc, WED);
  assert.deepEqual(got.map((t) => [t.ti, t.ai, t.key, t.why]).sort(), [[0, 0, '0-0', 'noDue'], [1, 0, '1-0', 'later'], [2, 0, '2-0', 'count']]);
});

test('후보가 아닌 칸 — 습관 · 마음가짐 · 빈 칸 · 달성한 칸 · 목표에 닿은 쌓기 · 이미 오늘 목록에 있는 칸', () => {
  const doc = mk({
    '0-0': habit('요일 습관', { days: [1] }), // 수요일엔 오늘 목록에도 없다 — 그래도 권하지 않는다
    '0-1': { text: '주 3회 습관', kind: 'habit', perWeek: 3 },
    '0-2': { text: '이전 저장본 습관', days: [1, 5] }, // kind가 없어도 요일이 있으면 습관
    '1-0': { text: '마음가짐', kind: 'mind' },
    '2-0': once('   '),
    '2-1': once('달성한 한 번', { done: true }),
    '3-0': count('다 쌓은 쌓기', 12, 12, { done: true }),
    '3-1': count('목표에 닿은 쌓기', 10, 10),
    '3-2': count('손으로 달성 표시한 쌓기', 2, 10, { done: true }),
    '4-0': once('마감이 사흘 안', { due: '2026-10-17' }), // D-3 — 저절로 오늘에 담긴다
    '4-1': once('마감 지남', { due: '2026-10-10' }),
    '5-0': once('직접 담아 둔 한 번'),
    '6-0': count('직접 담아 둔 쌓기', 1, 10),
  }, { todayKeys: ['5-0', '6-0'] });
  // 오늘 목록: 주 3회 습관 · 마감이 사흘 안 · 마감 지남 · 직접 담은 둘
  assert.deepEqual(todayItems(doc, WED).map((it) => it.key).sort(), ['0-1', '4-0', '4-1', '5-0', '6-0']);
  assert.deepEqual(T.todayTry(doc, WED), []);
  // tryWhy — 칸 하나의 답
  const tk = ymd(WED);
  assert.equal(T.tryWhy(doc.themes[0].actions[0], tk), null);
  assert.equal(T.tryWhy(doc.themes[1].actions[0], tk), null);
  assert.equal(T.tryWhy(doc.themes[2].actions[0], tk), null);
  assert.equal(T.tryWhy(doc.themes[3].actions[1], tk), null);
  assert.equal(T.tryWhy(doc.themes[4].actions[0], tk), null);
  assert.equal(T.tryWhy(undefined, tk), null);
  assert.equal(T.tryWhy(once('한 번'), tk), 'noDue');
  assert.equal(T.tryWhy(once('나흘 뒤 마감', { due: '2026-10-18' }), tk), 'later');
  assert.equal(T.tryWhy(count('쌓기', 0, 5), tk), 'count');
});

test('표에 적은 칸이 하나도 없으면 권하지 않는다', () => {
  assert.deepEqual(T.todayTry(mk(), WED), []);
  assert.deepEqual(T.todayTry(mk({}, { todayExtra: [{ id: 'a', ti: 0, text: '직접 적은 일', done: false }] }), WED), []);
});

// ── 차례 ─────────────────────────────────────────────────────────────────────

test('마감 없는 한 번 · 쌓기가 마감이 먼 한 번보다 먼저, 마감이 먼 것끼리는 가까운 마감부터', () => {
  const doc = mk({
    '0-0': once('먼 마감', { due: '2026-12-20' }),
    '1-0': once('가까운 마감', { due: '2026-10-30' }),
    '2-0': once('마감 없음'),
    '3-0': count('쌓기', 1, 10),
    '4-0': once('중간 마감', { due: '2026-11-15' }),
  });
  // 어느 날이든: 앞 둘은 마감 없는 한 번과 쌓기, 셋째는 가장 가까운 마감
  for (let n = 0; n < 9; n++) {
    const got = T.todayTry(doc, day(n));
    assert.deepEqual(keys(got).slice(0, 2).sort(), ['2-0', '3-0'], `+${n}일`);
    assert.equal(got[2].key, '1-0', `+${n}일`);
    assert.equal(got[2].why, 'later');
  }
  // 마감이 먼 것만 있으면 가까운 마감부터 셋
  const far = mk({ '0-0': once('a', { due: '2026-12-20' }), '1-0': once('b', { due: '2026-10-30' }), '4-0': once('c', { due: '2026-11-15' }), '5-0': once('d', { due: '2027-01-04' }) });
  assert.deepEqual(keys(T.todayTry(far, WED)), ['1-0', '4-0', '0-0']);
  // 한 영역에 먼 마감이 둘이면 가까운 쪽 하나만
  const two = mk({ '0-0': once('늦은 것', { due: '2026-12-20' }), '0-1': once('이른 것', { due: '2026-11-01' }) });
  assert.deepEqual(keys(T.todayTry(two, WED)), ['0-1']);
  // 마감 없는 칸이 있는 영역은 그 영역의 먼 마감을 내놓지 않는다(영역마다 하나)
  const both = mk({ '0-0': once('먼 마감', { due: '2026-12-20' }), '0-1': once('마감 없음') });
  assert.deepEqual(T.todayTry(both, WED).map((t) => [t.key, t.why]), [['0-1', 'noDue']]);
});

test('영역마다 하나 — 한 영역에 후보가 여럿이어도 하나만 나온다', () => {
  const doc = mk({ '0-0': once('a'), '0-1': once('b'), '0-2': once('c'), '0-3': count('d', 1, 5), '1-0': once('e'), '1-1': once('f') });
  for (let n = 0; n < 16; n++) {
    const got = T.todayTry(doc, day(n));
    assert.equal(got.length, 2, `+${n}일`);
    assert.deepEqual(got.map((t) => t.ti).sort(), [0, 1], `+${n}일`);
  }
});

test('오늘 목록에 아무것도 없는 영역이 먼저 — 오늘 할 일이 있는 영역은 자리가 남을 때만', () => {
  const doc = mk({
    '0-0': habit('매일 습관'), '0-1': once('습관 있는 영역의 한 번'),
    '1-0': once('b'), '2-0': once('c'), '3-0': once('d'),
  });
  for (let n = 0; n < 8; n++) assert.deepEqual(T.todayTry(doc, day(n)).map((t) => t.ti).sort(), [1, 2, 3], `+${n}일`);
  // 직접 적은 할 일도 '오늘 목록에 있는 것'이다
  const extra = mk({ '0-0': once('a'), '1-0': once('b'), '2-0': once('c'), '3-0': once('d') }, { todayExtra: [{ id: 'x1', ti: 2, text: '직접 적은 일', done: false }] });
  for (let n = 0; n < 8; n++) assert.deepEqual(T.todayTry(extra, day(n)).map((t) => t.ti).sort(), [0, 1, 3], `+${n}일`);
  // 다른 영역이 모자라면 오늘 할 일이 있는 영역도 맨 뒤에 나온다
  const few = mk({ '0-0': habit('매일 습관'), '0-1': once('a'), '1-0': once('b') });
  assert.deepEqual(keys(T.todayTry(few, WED)), ['1-0', '0-1']);
});

test('지난 7일 기록이 적은 영역이 먼저 — 여드레 전 기록은 세지 않는다', () => {
  const fill = { '1-0': once('a'), '2-0': once('b'), '3-0': once('c'), '4-0': once('d') };
  const doc = mk(fill, {
    dayLog: {
      '2026-10-06': ['3-5', '3-6', '3-7'], // 여드레 전 — 세지 않는다
      '2026-10-08': ['1-5'], // 엿새 전(오늘 포함 7일의 첫날)
      '2026-10-13': ['1-6', '2-5', '1-xabc'],
    },
  });
  for (let n = 0; n < 2; n++) {
    const got = T.todayTry(doc, day(n)).map((t) => t.ti);
    assert.deepEqual(got.slice(0, 2).sort(), [3, 4], `+${n}일`); // 기록 0
    assert.equal(got[2], 2, `+${n}일`); // 기록 1 — 영역 1(기록 3)은 빠진다
  }
  assert.deepEqual(T.todayTry(doc, WED, 4).map((t) => t.ti).slice(2), [2, 1]);
});

test('쌓기는 손댄 지 오래된 것 먼저 — 같은 처지의 영역끼리, 더한 적 없는 것이 맨 앞', () => {
  const doc = mk({
    '1-0': count('한 달 반 전에 더함', 3, 10, { log: { '2026-09-01': 1 } }),
    '2-0': count('더한 적 없음', 0, 10),
    '3-0': count('3주 전에 더함', 5, 10, { log: { '2026-08-01': 1, '2026-09-20': 2 } }),
    '4-0': once('마감 없는 한 번'),
  });
  for (let n = 0; n < 9; n++) {
    assert.deepEqual(keys(T.todayTry(doc, day(n))), ['2-0', '1-0', '3-0'], `+${n}일`);
    assert.deepEqual(keys(T.todayTry(doc, day(n), 4)), ['2-0', '1-0', '3-0', '4-0'], `+${n}일`);
  }
  // 앞날에 적힌(잘못된) 기록과 0은 손댄 것으로 치지 않는다
  const odd = mk({ '1-0': count('a', 3, 10, { log: { '2026-09-01': 1, '2026-12-01': 2, '2026-10-01': 0 } }), '2-0': count('b', 1, 10, { log: { '2026-09-05': 1 } }) });
  assert.deepEqual(keys(T.todayTry(odd, WED)), ['1-0', '2-0']);
});

test('한 영역 안의 차례 — 쌓기(손댄 지 오래된 것부터) 다음에 마감 없는 한 번, 날마다 한 칸씩 돈다', () => {
  const ring = (doc, days) => Array.from({ length: days }, (_, n) => T.todayTry(doc, day(n))[0].key);
  const follows = (seq, order) => seq.slice(1).filter((k, i) => order[(order.indexOf(seq[i]) + 1) % order.length] === k).length;
  const a = mk({ '0-0': count('오래된 쌓기', 1, 9, { log: { '2026-08-01': 1 } }), '0-1': count('요즘 쌓기', 1, 9, { log: { '2026-09-25': 1 } }), '0-2': once('한 번') });
  const b = mk({ '0-0': count('요즘 쌓기', 1, 9, { log: { '2026-09-25': 1 } }), '0-1': count('오래된 쌓기', 1, 9, { log: { '2026-08-01': 1 } }), '0-2': once('한 번') });
  const sa = ring(a, 8);
  const sb = ring(b, 8);
  // 여드레 가운데 바퀴가 바뀌는 하루만 빼고 다음 날은 고리의 다음 칸
  assert.ok(follows(sa, ['0-0', '0-1', '0-2']) >= 6, sa.join(' '));
  assert.ok(follows(sb, ['0-1', '0-0', '0-2']) >= 6, sb.join(' '));
  assert.ok(follows(sa, ['0-1', '0-0', '0-2']) <= 1, sa.join(' '));
  assert.equal(new Set(sa).size, 3);
});

// ── 날마다 도는 차례 ─────────────────────────────────────────────────────────

test('같은 날에는 같은 답(시각과 무관) · 날이 바뀌면 다른 칸', () => {
  const fill = {};
  for (let ti = 0; ti < 8; ti++) for (let ai = 0; ai < 4; ai++) fill[`${ti}-${ai}`] = once(`한 번 ${ti}-${ai}`);
  const doc = mk(fill);
  const morning = T.todayTry(doc, new Date(2026, 9, 14, 0, 0, 1));
  const night = T.todayTry(doc, new Date(2026, 9, 14, 23, 59, 59));
  assert.deepEqual(morning, night);
  assert.deepEqual(T.todayTry(doc, WED), morning);
  assert.equal(morning.length, 3);
  // 같은 내용의 다른 문서 객체여도 같은 답(저장한 것도 무작위도 없다)
  assert.deepEqual(T.todayTry(mk(fill), WED), morning);
  const next = T.todayTry(doc, day(1));
  assert.equal(next.length, 3);
  assert.notDeepEqual(keys(next), keys(morning));
  // 영역이 모두 같은 처지면 이튿날은 다른 세 영역
  assert.equal(new Set([...morning, ...next].map((t) => t.ti)).size, 6);
  // 한 주 동안 같은 세 칸이 되풀이되지 않는다
  const week = Array.from({ length: 7 }, (_, n) => keys(T.todayTry(doc, day(n))).join());
  assert.equal(new Set(week).size, 7);
});

test('권할 영역이 늘 같아도(다른 영역은 오늘 할 일이 있다) 그 영역의 칸은 날마다 바뀐다', () => {
  const doc = mk({
    '0-0': habit('매일 습관'), '1-0': habit('매일 습관'),
    '5-0': once('a'), '5-1': once('b'), '5-2': once('c'),
    '6-0': once('d'), '6-1': once('e'),
  });
  const seen = new Set();
  let prev = '';
  let repeats = 0;
  for (let n = 0; n < 16; n++) {
    const got = T.todayTry(doc, day(n));
    assert.deepEqual(got.map((t) => t.ti).sort(), [5, 6]);
    const five = got.find((t) => t.ti === 5).key;
    if (five === prev) repeats += 1;
    prev = five;
    got.forEach((t) => seen.add(t.key));
  }
  assert.equal(seen.size, 5);
  assert.ok(repeats <= 1, `${repeats}`); // 이틀 잇달아 같은 칸은 바퀴가 바뀌는 날 한 번까지
});

test('차례가 돌아 모든 후보가 언젠가 나온다 — 영역이 같은 박자로만 나와도 빠지는 칸이 없다', () => {
  const offered = (doc, days, max) => {
    const seen = new Set();
    for (let n = 0; n < days; n++) T.todayTry(doc, day(n), max).forEach((t) => seen.add(t.key));
    return seen;
  };
  // 영역마다 후보 1~8개(모두 같은 처지)
  const a = {};
  for (let ti = 0; ti < 8; ti++) for (let ai = 0; ai <= ti; ai++) a[`${ti}-${ai}`] = once(`한 번 ${ti}-${ai}`);
  assert.equal(offered(mk(a), 80).size, 36);
  assert.equal(offered(mk(a), 80, 1).size, 36);
  // 영역마다 네 칸(여덟 날 박자와 맞물리기 쉬운 수)
  const b = {};
  for (let ti = 0; ti < 8; ti++) for (let ai = 0; ai < 4; ai++) b[`${ti}-${ai}`] = once(`한 번 ${ti}-${ai}`);
  assert.equal(offered(mk(b), 40).size, 32);
  // 쌓기와 한 번이 섞이고 영역마다 습관이 있는 표(영역이 모두 '오늘 할 일이 있는' 처지)
  const c = {};
  for (let ti = 0; ti < 8; ti++) {
    c[`${ti}-0`] = { text: `주 1회 ${ti}`, kind: 'habit', perWeek: 1 };
    c[`${ti}-1`] = count(`쌓기 ${ti}`, 1, 10);
    c[`${ti}-2`] = once(`한 번 ${ti}-2`);
    c[`${ti}-3`] = once(`한 번 ${ti}-3`);
    if (ti % 2) c[`${ti}-4`] = count(`쌓기 둘 ${ti}`, 2, 10, { log: { '2026-09-01': 2 } });
  }
  // 오늘 남은 줄이 여덟이라 권하지 않는다 — 넷을 해서 남은 줄을 넷으로 줄인다(둘 권한다)
  const busy = mk(c);
  assert.deepEqual(T.todayTry(busy, WED), []);
  const done = mk(c, { dayLog: { '2026-10-14': ['0-0', '1-0', '2-0', '3-0'] } });
  assert.equal(T.todayTry(done, WED).length, 2);
});

// ── 몇 개 ────────────────────────────────────────────────────────────────────

test('몇 개 — 오늘 남은 줄이 셋까지면 셋, 넷이면 둘, 다섯이면 하나, 여섯부터는 권하지 않는다', () => {
  const offers = {};
  for (let ti = 2; ti < 8; ti++) offers[`${ti}-0`] = once(`한 번 ${ti}`);
  const withOpen = (open, doneN = 0) => {
    const fill = { ...offers };
    for (let i = 0; i < open + doneN; i++) fill[`0-${i}`] = habit(`습관 ${i}`);
    const log = Array.from({ length: doneN }, (_, i) => `0-${open + i}`);
    return mk(fill, { dayLog: doneN ? { '2026-10-14': log } : {} });
  };
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((n) => T.todayTry(withOpen(n), WED).length), [3, 3, 3, 3, 2, 1, 0, 0]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((n) => T.tryRoom(withOpen(n), WED)), [3, 3, 3, 3, 2, 1, 0, 0]);
  // 끝낸 줄은 남은 줄이 아니다 — 여덟 줄 가운데 넷을 했으면 남은 넷으로 센다
  assert.equal(T.todayTry(withOpen(4, 4), WED).length, 2);
  // 직접 적은 할 일도 남은 줄이다
  const extras = (n) => mk(offers, { todayExtra: Array.from({ length: n }, (_, i) => ({ id: `x${i}`, ti: 1, text: `일 ${i}`, done: false })) });
  assert.deepEqual([3, 4, 5, 6].map((n) => T.todayTry(extras(n), WED).length), [3, 2, 1, 0]);
  // max — 많아야 그만큼, 남은 줄에 따라 그보다 적게
  assert.equal(T.todayTry(withOpen(0), WED, 1).length, 1);
  assert.equal(T.todayTry(withOpen(0), WED, 5).length, 5);
  assert.equal(T.todayTry(withOpen(4), WED, 5).length, 2);
  assert.equal(T.todayTry(withOpen(0), WED, 0).length, 0);
  assert.deepEqual([T.TRY_MAX, T.TRY_FULL, T.TRY_DAYS], [3, 6, 7]);
});

test('다 한 날(하루 마감)에는 권하지 않는다 — 하나라도 풀면 다시 권한다', () => {
  const fill = { '0-0': habit('습관 a'), '0-1': habit('습관 b'), '2-0': once('c'), '3-0': once('d'), '4-0': count('e', 1, 5) };
  const closed = mk(fill, { dayLog: { '2026-10-14': ['0-0', '0-1'] }, todayExtra: [{ id: 'x', ti: 1, text: '직접 적은 일', done: true }] });
  assert.equal(T.tryRoom(closed, WED), 0);
  assert.deepEqual(T.todayTry(closed, WED), []);
  const reopened = mk(fill, { dayLog: { '2026-10-14': ['0-0'] }, todayExtra: [{ id: 'x', ti: 1, text: '직접 적은 일', done: true }] });
  assert.equal(T.todayTry(reopened, WED).length, 3);
  // 오늘 목록이 비어 있는 날(아무것도 정해지지 않은 날)은 다 한 날이 아니다 — 가장 필요한 때
  const empty = mk({ '2-0': once('c'), '3-0': once('d'), '4-0': count('e', 1, 5), '5-0': once('f') });
  assert.equal(todayItems(empty, WED).length, 0);
  assert.equal(T.todayTry(empty, WED).length, 3);
});

// ── 화면에 있는 동안 ─────────────────────────────────────────────────────────

test('tryLeft — 담은 칸은 빠지고 빈자리는 채우지 않는다. 되돌리면 제자리로, 달성 · 지움 · 습관으로 바꾼 칸도 빠진다', () => {
  const fill = { '1-0': once('a'), '2-0': once('b'), '3-0': count('c', 1, 5), '4-0': once('d'), '5-0': once('e') };
  const doc = mk(fill);
  const picks = T.todayTry(doc, WED);
  assert.equal(picks.length, 3);
  assert.deepEqual(T.tryLeft(doc, WED, picks), picks);
  assert.equal(T.tryLeft(doc, WED, picks)[0], picks[0], '바뀌지 않은 줄은 같은 객체');
  // 첫 줄을 오늘에 담는다
  const added = { ...doc, todayKeys: [picks[0].key] };
  assert.deepEqual(keys(T.tryLeft(added, WED, picks)), keys(picks).slice(1));
  // 담기 전으로 되돌리면 그 줄이 제자리로 돌아온다
  assert.deepEqual(keys(T.tryLeft({ ...added, todayKeys: [] }, WED, picks)), keys(picks));
  // 달성 · 지움 · 습관으로 바꿈
  const edit = (key, a) => mk({ ...fill, [key]: a });
  const second = picks[1];
  assert.ok(!keys(T.tryLeft(edit(second.key, { ...fill[second.key], done: true }), WED, picks)).includes(second.key));
  assert.ok(!keys(T.tryLeft(edit(second.key, once('')), WED, picks)).includes(second.key));
  assert.ok(!keys(T.tryLeft(edit(second.key, habit('습관이 됨')), WED, picks)).includes(second.key));
  // 쌓기가 목표에 닿으면 빠진다(오늘 목록 밖에서 더했을 때)
  const reached = addCount(doc, 3, 0, 4, ymd(WED));
  assert.ok(!keys(T.tryLeft(reached, WED, picks)).includes('3-0'));
  // 마감을 정하면 까닭이 바뀐다 — 먼 마감은 남고, 사흘 안이면 오늘 목록으로 간다
  const once1 = picks.find((p) => p.why === 'noDue');
  const far = T.tryLeft(edit(once1.key, once('a', { due: '2026-11-30' })), WED, picks).find((p) => p.key === once1.key);
  assert.equal(far.why, 'later');
  assert.ok(!keys(T.tryLeft(edit(once1.key, once('a', { due: '2026-10-15' })), WED, picks)).includes(once1.key));
  assert.deepEqual(T.tryLeft(doc, WED, []), []);
});

// ── 줄의 글 ──────────────────────────────────────────────────────────────────

test('줄의 정보 — 쌓기 7/12권 · 한 번 · 한 번 · 11월 28일까지(ko · ja · en), 소리로는 12권 중 7권', () => {
  const doc = mk({
    '0-0': count('책 12권 읽기', 7, 12),
    '1-0': once('혼자 여행'),
    '2-0': once('자격증 취득', { due: '2026-11-28' }),
    '3-0': once('새해 계획', { due: '2027-01-04' }),
    '4-0': { text: 'Run 100 km', kind: 'count', count: 12, goal: 100, unit: 'km' },
  });
  const p = (key, why) => ({ ti: Number(key[0]), ai: 0, key, why });
  assert.deepEqual(T.tryMeta(doc, p('0-0', 'count'), WED, 'ko'), { text: '쌓기 7/12권', speech: '쌓기, 12권 중 7권' });
  assert.deepEqual(T.tryMeta(doc, p('1-0', 'noDue'), WED, 'ko'), { text: '한 번', speech: '한 번' });
  assert.deepEqual(T.tryMeta(doc, p('2-0', 'later'), WED, 'ko'), { text: '한 번 · 11월 28일까지', speech: '한 번, 11월 28일까지' });
  assert.deepEqual(T.tryMeta(doc, p('3-0', 'later'), WED, 'ko'), { text: '한 번 · 2027년 1월 4일까지', speech: '한 번, 2027년 1월 4일까지' });
  assert.equal(T.tryMeta(doc, p('0-0', 'count'), WED, 'ja').text, '積み上げ 7/12권'); // 단위는 주인이 적은 글 그대로
  assert.deepEqual(T.tryMeta(doc, p('2-0', 'later'), WED, 'ja'), { text: '単発・11月28日まで', speech: '単発、11月28日まで' });
  assert.equal(T.tryMeta(doc, p('3-0', 'later'), WED, 'ja').text, '単発・2027年1月4日まで');
  assert.equal(T.tryMeta(doc, p('1-0', 'noDue'), WED, 'ja').text, '単発');
  assert.deepEqual(T.tryMeta(doc, p('4-0', 'count'), WED, 'en'), { text: 'Count 12/100 km', speech: 'Count, 12 of 100 km' });
  assert.deepEqual(T.tryMeta(doc, p('2-0', 'later'), WED, 'en'), { text: 'Once · by Nov 28', speech: 'Once, by Nov 28' });
  assert.equal(T.tryMeta(doc, p('3-0', 'later'), WED, 'en').text, 'Once · by Jan 4, 2027');
  assert.equal(T.tryMeta(doc, p('1-0', 'noDue'), WED, 'en').text, 'Once');
  // 그사이 지워진 칸 — 넘어지지 않는다
  assert.deepEqual(T.tryMeta(mk(), p('0-0', 'count'), WED, 'ko'), { text: '한 번', speech: '한 번' });
});

test('말 — 머리 · 줄의 화면 읽기(누르면 하는 일까지) · 세 언어 같은 키', () => {
  const ko = msg('ko').today;
  assert.equal(ko.tryTitle, '오늘 해 볼 것');
  assert.equal(ko.trySay({ text: '혼자 여행', area: '모험', meta: '한 번' }), '혼자 여행, 모험, 한 번, 오늘 할 일에 담기');
  assert.equal(msg('ja').today.tryTitle, '今日やってみること');
  assert.equal(msg('ja').today.trySay({ text: '一人旅', area: '冒険', meta: '単発' }), '一人旅、冒険、単発、今日やることに追加');
  assert.equal(msg('en').today.tryTitle, 'Try today');
  assert.equal(msg('en').today.trySay({ text: 'Solo trip', area: 'Adventure', meta: 'Once' }), 'Solo trip, Adventure, Once, add to Today');
  for (const l of LANGS) {
    for (const k of ['tryTitle', 'tryBy', 'trySay']) assert.ok(k in msg(l).today, `${l}.${k}`);
    // 권하는 말에 기계가 골랐다는 낱말을 쓰지 않는다
    assert.doesNotMatch(msg(l).today.tryTitle, /AI|추천|자동|smart|おすすめ|自動/i);
  }
  // 담은 뒤의 알림은 실천 시트의 것을 그대로 쓴다
  assert.equal(msg('ko').sheet.todayAdded, '오늘 할 일에 담았어요');
});

// ── 예시 문서 ────────────────────────────────────────────────────────────────

test('예시 문서 — 아침(남은 줄 아홉)에는 권하지 않고, 줄이 줄면 오늘 할 일이 없는 영역의 칸을 권한다', () => {
  const { demoDoc, DEMO_DAY } = require('../scripts/smoke/demoDoc');
  const doc = demoDoc();
  assert.deepEqual(T.todayTry(doc, DEMO_DAY), []);
  // 습관 여섯을 하고 나면(남은 줄 셋) 셋을 권한다 — 재정 · 취미 · 모험은 오늘 할 일이 없는 영역
  const log = { ...doc.dayLog, '2026-10-14': ['0-1', '0-0', '0-2', '0-3', '0-6', '2-2', '2-3'] };
  const later = { ...doc, dayLog: log };
  const got = T.todayTry(later, DEMO_DAY);
  assert.equal(got.length, 3);
  assert.deepEqual(got.map((t) => t.ti).sort(), [4, 5, 7]);
  assert.deepEqual(whys(got), ['noDue', 'noDue', 'noDue']);
  for (const t of got) assert.ok(later.themes[t.ti].actions[t.ai].text.trim());
});

// ── 화면 ─────────────────────────────────────────────────────────────────────

test('오늘 화면 — 목록 보기에서만, 목록 아래 · 더 고르기 위. 하루 마감 · 영역 거르기 · 다 한 날에는 없다', () => {
  const s = src('src/screens/Today.tsx');
  const list = slice(s, 'function TodayList(', '/** 하루 마감의 머리');
  // 권할 칸은 목록에 들어올 때 한 번 고른다 — 빈 목록에서 일찍 돌아가기 전에(빈 목록 ↔ 목록이 바뀌어도 다시 고르지 않게)
  const hook = list.indexOf('const offers = useTodayTry();');
  assert.ok(hook > 0 && hook < list.indexOf('if (total === 0) return'));
  assert.match(list, /if \(total === 0\) return <TodayEmpty M=\{M\} canPick=\{canPick\} offers=\{offers\} \/>;/);
  // 하루 마감(접은 목록)에는 없다
  const closed = slice(list, 'if (close.shown) {', 'const rows = all.filter(');
  assert.doesNotMatch(closed, /TodayTry|offers/);
  // 목록 줄 아래 · '실천에서 더 고르기' 위, 영역을 골라 거른 동안과 다 한 날에는 없다
  const body = list.slice(list.indexOf('<View>{rows.map(renderLine)}</View>'));
  assert.match(body, /\{area == null && !complete && <TodayTry M=\{M\} offers=\{offers\} \/>\}/);
  assert.ok(body.indexOf('<TodayTry') < body.indexOf('{showPick && ('));
  // 연속 기록 · 보드 보기에는 없다(목록 보기 안에서만 부른다)
  assert.doesNotMatch(src('src/screens/TodayModes.tsx'), /TodayTry|todayTry/);
  const top = slice(s, 'export const Today = memo(', '// ── 하루 마감');
  assert.doesNotMatch(top, /TodayTry|useTodayTry/);
  // 홈과 위젯은 그대로
  for (const f of ['src/screens/Dashboard.tsx', 'src/lib/widgetSnapshot.ts', 'src/lib/home.ts']) assert.doesNotMatch(src(f), /todayTry|TodayTry/, f);
});

test('빈 목록 — 물음 한 줄 아래 권하는 줄, 그 아래 실천에서 고르기(권할 것이 없으면 예전 그대로)', () => {
  const s = src('src/screens/Today.tsx');
  const empty = slice(s, 'function TodayEmpty(', '// ── 보기 고르기');
  assert.match(empty, /function TodayEmpty\(\{ M, canPick, offers \}: \{ M: M; canPick: boolean; offers: TodayTryPick\[\] \}\)/);
  // 권할 것이 있으면 물음 줄의 '실천에서 고르기'는 권하는 줄 아래로 내려간다
  assert.match(empty, /action=\{offers\.length > 0 \? undefined : \{ label: m\.today\.pickFromActions, onPress: pick \}\}/);
  // 빈 목록에서는 물음 한 줄이 머리 — 구역 머리 없이 줄만, 그 아래 '실천에서 더 고르기'
  assert.match(empty, /\{kind === 'pick' && <TodayTry M=\{M\} offers=\{offers\} head=\{false\} more=\{openPick\} \/>\}/);
  // 표가 비어 있을 때(만다라트 채우기)와 다 담았을 때는 권하지 않는다
  assert.doesNotMatch(slice(empty, "{kind === 'fill' && (", "{kind === 'pick' && ("), /TodayTry/);
});

test('권하는 줄 — kit 줄(영역 표시 · 글 · 정보 · 끝의 +), 누르면 실천 시트와 같은 담기 · 같은 알림 · 되돌리기', () => {
  const s = src('src/components/plan/TodayTry.tsx');
  // 들어올 때 · 날이 바뀔 때만 고르고, 그 뒤로는 빠지기만 한다
  const hook = slice(s, 'export function useTodayTry(', 'export const TodayTry = memo(');
  assert.match(hook, /const \[picked, setPicked\] = useState\(\(\) => \(\{ day, list: todayTry\(doc, new Date\(\)\) \}\)\);/);
  assert.match(hook, /if \(picked\.day !== day\) setPicked\(\{ day, list: todayTry\(doc, new Date\(\)\) \}\);/);
  assert.match(hook, /tryLeft\(doc, new Date\(\), picked\.list\)/);
  const view = slice(s, 'export const TodayTry = memo(', undefined);
  assert.match(view, /if \(offers\.length === 0\) return null;/);
  assert.match(view, /\{head && <Section M=\{M\} label=\{m\.today\.tryTitle\} \/>\}/);
  // 담기 — 실천 시트(ActionSheet)와 같은 동작 · 같은 글 · 되돌리기
  assert.match(view, /toggleToday\(key\);\s*showToast\(m\.sheet\.todayAdded, \{\s*label: m\.common\.undo,/);
  // 두 번 눌러도 한 번만 담는다(담기는 뒤집기라 두 번이면 도로 빠진다). 되돌리기도 담겨 있을 때만 뺀다
  assert.match(view, /if \(getDoc\(\)\.todayKeys\.includes\(key\)\) return;\s*checkHaptic\(\);\s*animateLayout\(\);\s*toggleToday\(key\);/);
  assert.match(view, /onPress: \(\) => \{\s*if \(!getDoc\(\)\.todayKeys\.includes\(key\)\) return;\s*animateLayout\(\);\s*toggleToday\(key\);\s*\},/);
  // 줄과 +는 같은 일을 한다
  assert.equal((view.match(/onPress=\{\(\) => add\(t\.key\)\}/g) || []).length, 2);
  // 줄은 kit Row — 영역 표시와 이름 · 정보, 끝의 +
  assert.match(view, /<Row\s+key=\{t\.key\}\s+M=\{M\}/);
  assert.match(view, /area=\{t\.ti\}\s+areaName=\{area\}\s+meta=\{meta\.text\}/);
  // 구역 머리 아래에서는 머리와 같은 x에서 시작하는 줄, 빈 목록에서는 물음 글과 같은 x — 글자를 키우면 줄이 자란다(잘리지 않는다)
  assert.match(view, /bare=\{head\}/);
  assert.match(view, /titleLines=\{big \? S\.wrapLines : 1\}/);
  assert.match(view, /metaLines=\{big \? 0 : 1\}/);
  // +는 화면 읽기에서 따로 읽지 않는다(줄 하나가 단추 하나)
  assert.match(view, /testID=\{TID\.todayTryAdd\(i\)\}[\s\S]{0,260}accessible=\{false\}\s+importantForAccessibility="no"\s+tabIndex=\{-1\}/);
  assert.match(view, /testID=\{TID\.todayTry\(i\)\}/);
  assert.match(view, /testID=\{TID\.todayTryAdd\(i\)\}/);
  assert.match(view, /<Icon name="plus"/);
  // 화면 읽기 — 줄 하나가 단추 하나: 글 · 영역 · 정보(소리로 읽을 말) · 누르면 하는 일
  assert.match(view, /accessibilityLabel=\{m\.today\.trySay\(\{ text, area, meta: meta\.speech \}\)\}/);
  // 자리 — 목록 아래 24 · 줄 끝 + 16(표의 권하는 줄과 같은 크기) · 글자를 1.35배부터 키우면 제목 세 줄까지(오늘 줄과 같은 값)
  assert.deepEqual(T.TRY_SPACE, { top: 24, moreTop: 6, plus: 16, wrapScale: 1.35, wrapLines: 3 });
  assert.match(src('src/components/TodayRow.tsx'), /const TITLE_WRAP_SCALE = 1\.35;\s*const TITLE_WRAP_LINES = 3;/);
  assert.match(view, /<View style=\{head \? \{ marginTop: S\.top \} : null\}>/);
  assert.match(view, /<Icon name="plus" size=\{S\.plus\} color=\{M\.ink\} \/>/);
  // 카드 · 칩 · 배지 · 손으로 쓴 색이 없다
  const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /#[0-9A-Fa-f]{3,8}\b|rgba?\(|shadow|borderRadius|LinearGradient/);
  // 예상 실천을 표에 적는 일은 하지 않는다(여기는 이미 적힌 칸을 오늘에 담을 뿐)
  assert.doesNotMatch(code, /usePlanFill|fillCells|kindSuggest/);
});

test('훑어보기 장면 · 기기 흐름 — 권하는 줄을 담고 되돌린다(목록은 그대로라 뒤의 걸음이 그대로 돈다)', () => {
  const scene = src('scripts/smoke/x-d.js');
  // 남은 줄을 셋으로 줄이고 탭을 나갔다 들어와야 권하는 줄이 놓인다(들어올 때 한 번 고른다)
  const step = slice(scene, '// 오늘 해 볼 것 —', '// 하루 마감 —');
  assert.match(step, /\(await unchecked\.count\(\)\) > 3/);
  assert.match(step, /h\.tap\(h\.TID\.tab\('grid'\)\);[\s\S]*h\.tap\(h\.TID\.tab\('today'\)\);[\s\S]*h\.tid\(h\.TID\.todayTry\(0\)\)\.scrollIntoViewIfNeeded\(\);/);
  assert.match(step, /h\.tap\(h\.TID\.todayTryAdd\(0\)\);[\s\S]*h\.shot\('xd-try-added'\);[\s\S]*h\.tap\(h\.TID\.toastAction\);/);
  // 기기 흐름 — 줄이 화면에 보일 때만(남은 줄이 많은 날에는 구역이 없다)
  const flow = src('.maestro/phone/02-today-check.yaml');
  assert.match(flow, /when:\n\s+visible:\n\s+id: "today-try-0"\n\s+commands:\n\s+- tapOn:\n\s+id: "today-try-0"/);
  assert.match(flow, /id: "toast-action"\n\s+timeout: 5000\n\s+- tapOn:\n\s+id: "toast-action"/);
  const { TID } = require('../src/lib/testIds');
  assert.deepEqual([TID.todayTry(0), TID.todayTryAdd(0), TID.toastAction], ['today-try-0', 'today-try-add-0', 'toast-action']);
});
