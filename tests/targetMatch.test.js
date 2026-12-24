// 글을 고쳐 다시 읽은 목표를 저장된 목표와 맞추기(src/lib/kindSuggest.ts matchTargets · withSuggestion).
// 편집 창의 '바꾸기'가 하는 일 그대로 — 저장된 칸의 설정 위에 제안을 얹어(withSuggestion) 칸에 입힌다(configCell).
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../src/lib/targets');
const K = require('../src/lib/kinds');
const H = require('../src/lib/history');
const { blankDoc, migrate } = require('../src/data/defaults');
const { suggestKind, withSuggestion, matchTargets, retargetFor } = require('../src/lib/kindSuggest');

const src = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const at = (d) => d.themes[0].actions[0];
const DAYS = ['2026-09-02', '2026-09-09', '2026-09-16', '2026-09-23'];
const TODAY = '2026-10-01';

/** 글을 적고 읽힌 대로 저장한 칸 — 아래에서 알아보기 쉽게 이름표만 차례대로 t1 · t2 …로 둔다(이름표의 꼴은 tests/targetIds.test.js) */
function written(text) {
  let d = migrate(JSON.parse(JSON.stringify({ ...blankDoc(), onboarded: true })));
  d = { ...d, themes: d.themes.map((th, i) => (i ? th : { ...th, actions: th.actions.map((a, j) => (j ? a : { ...a, text })) })) };
  const cfg = withSuggestion(K.configOf(at(d)), suggestKind(text, 'ko'), at(d));
  return H.configCell(d, 0, 0, { ...cfg, targets: cfg.targets.map((t, i) => ({ ...t, id: `t${i + 1}` })) }, DAYS[0], 1);
}

/** 재는 목표에 날마다 값을 적는다 */
function logged(d, id, values) {
  return values.reduce((x, v, i) => T.readTarget(x, 0, 0, id, v, DAYS[i]), d);
}

/** 편집 창에서 글을 고치고 '바꾸기'를 눌러 저장한다 — cfg: 그때 편집 중이던 설정(목표 줄을 뺐으면 뺀 채로) */
function reworded(d, text, cfg = K.configOf(at(d))) {
  const next = withSuggestion(cfg, suggestKind(text, 'ko'), at(d));
  const t = { ...d, themes: d.themes.map((th, i) => (i ? th : { ...th, actions: th.actions.map((a, j) => (j ? a : { ...a, text })) })) };
  return H.configCell(t, 0, 0, next, TODAY, 2);
}

const marks = (d) => Object.keys(d.dayLog).filter((day) => d.dayLog[day].includes('0-0')).length;
/** 나중에 더한 목표의 이름표(무작위 여덟 자)는 '+'로 — 이어받은 이름표만 그대로 보인다 */
const ADDED = /^t[a-z][0-9a-z]{7}$/;
const tag = (id) => (ADDED.test(id) ? '+' : id);
const distinct = (list) => new Set(list.map((t) => t.id)).size === list.length;

test('이름만 고친 목표는 같은 목표다 — 이름표와 적은 값, 그날 기록이 그대로 남는다', () => {
  for (const [from, to, name] of [
    ['체중 65kg', '몸무게 65kg', '몸무게'],
    ['채중 65kg', '체중 65kg', '체중'],
    ['토익 900점', '12월 토익 900점', '12월 토익'],
    ['Body fat under 15%', 'Bodyfat under 15%', 'Bodyfat'],
  ]) {
    const d = logged(written(from), 't1', [74, 73, 72, 71]);
    assert.equal(marks(d), 4, from);
    const e = reworded(d, to);
    assert.deepEqual(at(e).targets.map((t) => [t.id, t.name]), [['t1', name]], to);
    assert.deepEqual(at(e).tlog, at(d).tlog, to);
    assert.equal(marks(e), 4, to);
    assert.equal(T.targetsInfo(at(e)).items[0].cur, 71, to);
  }
});

test('여러 목표 가운데 하나만 이름을 고쳐도 그 목표의 값이 남는다', () => {
  let d = written('체중 65kg • 체지방 12%');
  d = logged(logged(d, 't1', [72, 71, 70]), 't2', [19, 18.5, 18]);
  const e = reworded(d, '몸무게 65kg • 체지방 12%');
  assert.deepEqual(at(e).targets.map((t) => [t.id, t.name]), [['t1', '몸무게'], ['t2', '체지방']]);
  assert.deepEqual(at(e).tlog, at(d).tlog);
});

test('단위가 같은 목표 둘의 이름을 함께 고치면 목표 수가 같은 것끼리 잇는다. 수도 다르면 잇지 않는다', () => {
  let d = written('벤치 80kg • 스쿼트 100kg');
  d = logged(logged(d, 't1', [60, 65]), 't2', [80, 85]);
  const e = reworded(d, '백스쿼트 100kg • 벤치프레스 80kg');
  assert.deepEqual(at(e).targets.map((t) => [t.id, t.name]), [['t2', '백스쿼트'], ['t1', '벤치프레스']]);
  assert.deepEqual(at(e).tlog, at(d).tlog);
  // 수까지 다르면 어느 것이 어느 것인지 알 수 없다 — 새 목표는 새 이름표를 쓰고, 값이 있는 예전 목표는 그대로 둔다
  const f = reworded(d, '데드 120kg • 로우 70kg');
  assert.deepEqual(at(f).targets.map((t) => [tag(t.id), t.name]), [['+', '데드'], ['+', '로우'], ['t1', '벤치'], ['t2', '스쿼트']]);
  assert.ok(distinct(at(f).targets));
  assert.deepEqual(at(f).tlog, at(d).tlog);
});

test('이름도 수도 다른 목표는 단위가 같아도 다른 목표다 — 예전 값이 새 목표의 기록으로 읽히지 않는다', () => {
  for (const [from, to, was, now] of [
    ['체중 70kg', '벤치프레스 100kg', '체중', '벤치프레스'],
    ['체지방 15%', '저축률 30%', '체지방', '저축률'],
    ['토익 900점', '텝스 450점', '토익', '텝스'],
    ['체중 65kg', '몸무게 63kg', '체중', '몸무게'],
  ]) {
    const d = logged(written(from), 't1', [74, 73, 72, 71]);
    const e = reworded(d, to);
    // 새 목표는 새 이름표로 값 없이 시작하고, 값이 있는 예전 목표는 제 이름 그대로 뒤에 남는다
    assert.deepEqual(at(e).targets.map((t) => [tag(t.id), t.name]), [['+', now], ['t1', was]], to);
    assert.deepEqual(at(e).tlog, at(d).tlog, to);
    assert.equal(T.targetsInfo(at(e)).items[0].cur, undefined, to);
    assert.equal(T.targetsInfo(at(e)).items[1].cur, 71, to);
    // 값이 없던 목표는 예전처럼 새 목표로 바뀐다
    assert.deepEqual(at(reworded(written(from), to)).targets.map((t) => [tag(t.id), t.name]), [['+', now]], to);
  }
});

test('짝이 없는 예전 목표 — 적은 값이 있으면 조용히 지우지 않고 그대로 두고, 없으면 예전처럼 뺀다', () => {
  const d = logged(written('체중 65kg'), 't1', [74, 73]);
  const e = reworded(d, '토익 900점');
  assert.deepEqual(at(e).targets.map((t) => [tag(t.id), t.name, t.unit]), [['+', '토익', '점'], ['t1', '체중', 'kg']]);
  assert.deepEqual(at(e).tlog, at(d).tlog);
  assert.equal(marks(e), 2);
  // 글에서 목표 하나를 뺀 것도 같다 — 값이 있는 목표는 남아서 '바꿀까요?'를 묻지 않는다
  let two = written('체중 65kg • 체지방 12%');
  two = logged(two, 't2', [19, 18]);
  const cfg = K.configOf(at(two));
  assert.ok(K.sameConfig(withSuggestion(cfg, suggestKind('체중 65kg', 'ko'), at(two)), cfg));
  // 값이 없는 목표만 빠진다
  assert.deepEqual(withSuggestion(cfg, suggestKind('체지방 12%', 'ko'), at(two)).targets.map((t) => t.id), ['t2']);
  const empty = written('체중 65kg');
  assert.deepEqual(at(reworded(empty, '토익 900점')).targets.map((t) => [tag(t.id), t.name]), [['+', '토익']]);
});

test('하는 목표는 이름이 같을 때만 같은 목표다 — 해낸 표시가 그 자리에 새로 적은 다른 목표로 옮겨 가지 않는다', () => {
  let d = written('토익 900점 • 오픽 AL');
  assert.deepEqual(at(d).targets.map((t) => [t.id, t.name, t.mode]), [['t1', '토익', 'level'], ['t2', '오픽 AL', 'check']]);
  d = T.checkTarget(logged(d, 't1', [800]), 0, 0, 't2', DAYS[1]);
  assert.equal(T.targetsInfo(at(d)).items[1].met, true);
  // 해낸 '오픽 AL' 자리에 다음 목표를 적었다 — 새 목표는 해내지 않은 채로, 해낸 목표는 그대로 남는다
  const e = reworded(d, '토익 900점 • JLPT N2');
  assert.deepEqual(at(e).targets.map((t) => [tag(t.id), t.name]), [['t1', '토익'], ['+', 'JLPT N2'], ['t2', '오픽 AL']]);
  assert.deepEqual(T.targetsInfo(at(e)).items.map((x) => x.met), [false, false, true]);
  assert.deepEqual(at(e).tlog, at(d).tlog);
  // 이름이 그대로면 자리가 바뀌어도 해낸 표시가 따라간다
  const moved = reworded(d, '오픽 AL • 토익 900점');
  assert.deepEqual(at(moved).targets.map((t) => [t.id, t.name]), [['t2', '오픽 AL'], ['t1', '토익']]);
  assert.deepEqual(at(moved).tlog, at(d).tlog);
  // 아직 해내지 않은 목표는 예전처럼 새 목표로 바뀐다
  const open = written('토익 900점 • 오픽 AL');
  assert.deepEqual(at(reworded(open, '토익 900점 • JLPT N2')).targets.map((t) => [tag(t.id), t.name]), [['t1', '토익'], ['+', 'JLPT N2']]);
});

test('값이 있는 목표를 두면 네 개를 넘을 때는 바꾸지 않는다(권하지 않는다)', () => {
  let d = written('벤치 80kg • 스쿼트 100kg • 데드 120kg');
  d = logged(logged(logged(d, 't1', [60]), 't2', [80]), 't3', [100]);
  const cfg = K.configOf(at(d));
  const s = suggestKind('토익 900점 • 오픽 AL', 'ko');
  assert.equal(s.kind, 'target');
  assert.equal(matchTargets(cfg.targets, s.targets, at(d)), null);
  assert.equal(withSuggestion(cfg, s, at(d)), cfg);
  // 하나를 줄에서 직접 빼면 들어간다
  const less = { ...cfg, targets: cfg.targets.slice(0, 2) };
  const fits = withSuggestion(less, s, at(d)).targets;
  assert.deepEqual([fits.map((t) => tag(t.id)), distinct(fits)], [['+', '+', 't1', 't2'], true]);
});

test('새 목표는 이 칸이 쓴 이름표를 다시 쓰지 않는다 — 이번 편집에서 뺀 목표와 값이 남은 이름표도', () => {
  let d = written('체중 65kg • 체지방 12%');
  d = logged(logged(d, 't1', [72, 71, 70, 69]), 't2', [19, 18.5, 18, 17.5]);
  // 편집 창에서 '체지방' 줄을 빼고, 글을 고쳐 '바꾸기'
  const cfg = K.configOf(at(d));
  const removed = { ...cfg, targets: cfg.targets.filter((t) => t.id !== 't2') };
  const e = reworded(d, '체중 65kg • 스쿼트 100kg', removed);
  assert.deepEqual(at(e).targets.map((t) => [tag(t.id), t.name]), [['t1', '체중'], ['+', '스쿼트']]);
  assert.deepEqual(at(e).tlog, { t1: at(d).tlog.t1 }, '뺀 목표의 값은 새 목표로 옮겨 가지 않는다');
  assert.equal(T.targetsInfo(at(e)).items[1].cur, undefined);
  // 목표 없이 값만 남은 이름표(저장본이 어긋난 경우)도 건너뛴다
  const stray = { targets: [{ id: 't1', name: '체중', mode: 'level', goal: 65, unit: 'kg' }], tlog: { t1: { [DAYS[0]]: 70 }, t5: { [DAYS[0]]: 1 } } };
  for (const random of [Math.random, () => 0, () => 0.999]) {
    const ids = matchTargets(stray.targets, suggestKind('체중 65kg • 스쿼트 100kg', 'ko').targets, stray, random).map((t) => t.id);
    assert.deepEqual([ids[0], tag(ids[1])], ['t1', '+']);
    assert.ok(!['t1', 't5'].includes(ids[1]));
  }
});

test('뺀 목표를 같은 이름으로 다시 적어도 예전 기록을 이어받지 않는다(types.ts — 이름표는 다시 쓰지 않는다)', () => {
  let d = written('체중 65kg • 체지방 12%');
  d = logged(d, 't2', [19, 18]);
  const cfg = K.configOf(at(d));
  const removed = { ...cfg, targets: cfg.targets.filter((t) => t.id !== 't2') };
  const e = reworded(d, '체중 65kg • 체지방 12% • 허리둘레 30인치', removed);
  assert.deepEqual(at(e).targets.map((t) => [tag(t.id), t.name]), [['t1', '체중'], ['+', '체지방'], ['+', '허리둘레']]);
  assert.ok(distinct(at(e).targets));
  assert.equal(at(e).tlog, undefined);
});

test('방법을 바꾼 목표 줄 — 그 값은 저장할 때 지워지는 것이라 붙들어 두지 않는다', () => {
  const d = logged(written('체중 65kg'), 't1', [74, 73]);
  const cfg = K.configOf(at(d));
  const asSum = { ...cfg, targets: [{ ...cfg.targets[0], mode: 'sum' }] };
  assert.deepEqual(withSuggestion(asSum, suggestKind('토익 900점', 'ko'), at(d)).targets.map((t) => [tag(t.id), t.name]), [['+', '토익']]);
});

test('시트의 "목표치로 바꾸기" — 다른 유형으로 바꿔 둔 칸의 예전 목표도 같은 규칙으로 맞춘다', () => {
  let d = written('체중 65kg • 체지방 12%');
  d = logged(d, 't2', [19, 18]);
  // 쌓기로 바꿔 둔 칸(예전 목표와 값은 칸에 남아 있다)
  d = H.configCell(d, 0, 0, { ...K.configOf(at(d)), kind: 'count', goal: 65, unit: 'kg' }, TODAY, 3);
  assert.equal(at(d).kind, 'count');
  const better = retargetFor({ ...at(d), text: '몸무게 65kg • 체지방 12%' }, 'ko');
  assert.deepEqual(better.targets.map((t) => [t.id, t.name]), [['t1', '몸무게'], ['t2', '체지방']]);
  // 값이 있는 예전 목표 넷을 둔 채로는 새 목표를 얹을 수 없다 — 권하지 않는다
  const full = {
    text: '토익 900점', note: '', done: false,
    targets: [1, 2, 3, 4].map((n) => ({ id: `t${n}`, name: `운동${n}`, mode: 'level', goal: 10 * n, unit: 'kg' })),
    tlog: Object.fromEntries([1, 2, 3, 4].map((n) => [`t${n}`, { [DAYS[0]]: n }])),
  };
  assert.equal(retargetFor(full, 'ko'), null);
});

test('나눠 적기 — 이 칸에 남는 조각의 목표는 저장된 목표와 맞춘다(t1부터 다시 매기지 않는다)', () => {
  const { splitCells, writeSplit } = require('../src/lib/splitCells');
  const { READING } = require('../src/theme/chart');
  let d = written('체중 65kg • 체지방 12%');
  d = logged(logged(d, 't1', [72, 71, 70]), 't2', [19, 18.5, 18]);
  const s = suggestKind('체지방 12% + 주 3회 헬스', 'ko');
  assert.deepEqual(s.split.map((p) => [p.text, p.cfg.kind]), [['체지방 12%', 'target'], ['주 3회 헬스', 'habit']]);
  const cells = splitCells(d, 0, 0, s.split, READING);
  const w = writeSplit(d, 0, cells, TODAY, 2);
  assert.equal(at(w).text, '체지방 12%');
  // '체지방'은 제 값(19 · 18.5 · 18)을 그대로, 글에서 빠진 '체중'은 값이 있어 그대로 남는다
  assert.deepEqual(at(w).targets.map((t) => [t.id, t.name]), [['t2', '체지방'], ['t1', '체중']]);
  assert.deepEqual(at(w).tlog, at(d).tlog);
  assert.equal(T.targetsInfo(at(w)).items[0].cur, 18);
  assert.equal(w.themes[0].actions[cells[1].ai].kind, 'habit');
  // 이름을 고친 조각도 같은 목표다
  const one = logged(written('체중 65kg'), 't1', [72, 71]);
  const r = suggestKind('몸무게 65kg + 주 3회 헬스', 'ko');
  const wr = writeSplit(one, 0, splitCells(one, 0, 0, r.split, READING), TODAY, 2);
  assert.deepEqual([at(wr).targets.map((t) => [t.id, t.name]), at(wr).tlog], [[['t1', '몸무게']], at(one).tlog]);
  // 빈칸으로 가는 조각은 처음 읽은 그대로
  const h = suggestKind('주 3회 헬스 + 체지방 12%', 'ko');
  const hc = splitCells(d, 0, 0, h.split, READING);
  assert.deepEqual(hc[1].cfg.targets, withSuggestion({ kind: 'once' }, suggestKind('체지방 12%', 'ko')).targets);
  // 값이 있는 목표 넷을 둔 채로는 새 목표를 얹을 수 없다 — 나눠 적기를 권하지 않는다
  let full = written('벤치 80kg • 스쿼트 100kg • 데드 120kg • 로우 70kg');
  for (const id of ['t1', 't2', 't3', 't4']) full = logged(full, id, [50]);
  assert.equal(splitCells(full, 0, 0, suggestKind('토익 900점 + 주 3회 헬스', 'ko').split, READING), null);
});

test('화면: 편집 창 · 빠른 적기가 저장된 칸을 함께 넘긴다', () => {
  const ed = src('src/overlays/CellEditor.tsx');
  assert.match(ed, /const savedRef = useRef\(action\);\n {2}savedRef\.current = action;/);
  assert.match(ed, /const n = withSuggestion\(c, s, savedRef\.current\);/);
  assert.match(ed, /!sameConfig\(withSuggestion\(cfg, suggestion, action\), cfg\) \? suggestion : null;/);
  assert.match(src('src/overlays/QuickAdd.tsx'), /withSuggestion\(configOf\(doc\.themes\[ti\]\.actions\[ai\]\), s, doc\.themes\[ti\]\.actions\[ai\]\)/);
});
