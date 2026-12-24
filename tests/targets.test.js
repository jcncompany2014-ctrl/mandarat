// 목표치 — 재서 적는 값과 한 칸의 여러 목표(src/lib/targets.ts). 셈 · 적기 · 유형 바꾸기 · 저장본 다듬기 · 지난 기록.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../src/lib/targets');
const K = require('../src/lib/kinds');
const R = require('../src/lib/routine');
const H = require('../src/lib/history');
const { blankDoc, migrate } = require('../src/data/defaults');
const { freshAction } = require('../src/lib/archive');
const { doneDay } = require('../src/lib/yearReview');
const { planOps } = require('../src/lib/widgetOps');
const { suggestKind, withSuggestion } = require('../src/lib/kindSuggest');

const FAT = { id: 't1', name: '체지방', mode: 'level', goal: 9, unit: '%', op: 'lt' };
const MUSCLE = { id: 't2', name: '근육량', mode: 'level', goal: 31, unit: 'kg' };
const BOOK = { id: 't3', name: '책', mode: 'sum', goal: 24, unit: '권' };
const APP = { id: 't4', name: '앱 출시', mode: 'check', goal: 1 };
const docWith = (a) => {
  const d = blankDoc();
  d.themes[0].actions[0] = { text: '몸 만들기', note: '', done: false, ...a };
  return migrate(JSON.parse(JSON.stringify({ ...d, onboarded: true })));
};
const at = (d) => d.themes[0].actions[0];
const [D1, D2, D3] = ['2026-10-01', '2026-10-08', '2026-10-15'];

test('방향 — 이상 · 초과 · 이하 · 미만 · 도달(처음 잰 값에서 목표 쪽으로 넘어섰는가)', () => {
  assert.deepEqual([T.meets('ge', 31, 31, 28), T.meets('gt', 31, 31, 28), T.meets('le', 9, 9, 14), T.meets('lt', 9, 9, 14), T.meets('lt', 9, 8.9, 14)], [true, false, true, false, true]);
  // 63에서 늘려 70 · 82에서 줄여 70
  assert.deepEqual([T.meets('to', 70, 69.9, 63), T.meets('to', 70, 70.2, 63), T.meets('to', 70, 70.2, 82), T.meets('to', 70, 69.8, 82), T.meets('to', 70, 70, 70)], [false, true, false, true, true]);
});

test('재는 목표 — 마지막에 적은 값으로만 보고, 진행은 처음 잰 값에서 온 만큼', () => {
  const none = T.targetInfo(FAT, undefined);
  assert.deepEqual([none.cur, none.met, none.pct, none.left], [undefined, false, 0, 0]);
  const one = T.targetInfo(FAT, { [D1]: 14 });
  assert.deepEqual([one.cur, one.pct, one.left], [14, 0, 5]);
  const two = T.targetInfo(FAT, { [D2]: 11.5, [D1]: 14 });
  assert.deepEqual([two.cur, two.first, two.last, two.pct, two.left], [11.5, 14, D2, 50, 2.5]);
  // 목표 수에 딱 닿았지만 '미만'이면 아직 — 100%라고 하지 않는다
  assert.deepEqual([T.targetInfo(FAT, { [D1]: 14, [D2]: 9 }).met, T.targetInfo(FAT, { [D1]: 14, [D2]: 9 }).pct], [false, 99]);
  // 닿았다가 다시 멀어지면 풀린다 · 처음보다 멀어지면 0
  assert.equal(T.targetInfo(FAT, { [D1]: 14, [D2]: 8, [D3]: 10 }).met, false);
  assert.equal(T.targetInfo(FAT, { [D1]: 14, [D2]: 16 }).pct, 0);
});

test('적기 — 두 목표를 따로 적고, 모두 닿는 순간 칸이 달성되고, 다시 멀어지면 풀린다', () => {
  let d = docWith({ kind: 'target', targets: [FAT, MUSCLE] });
  d = T.readTarget(d, 0, 0, 't1', 14, D1);
  assert.deepEqual(at(d).tlog, { t1: { [D1]: 14 } });
  assert.deepEqual(d.dayLog[D1], ['0-0']);
  d = T.readTarget(d, 0, 0, 't2', 31.2, D1);
  assert.equal(at(d).done, false, '하나만 닿았다');
  d = T.readTarget(d, 0, 0, 't1', 8.8, D2);
  assert.equal(at(d).done, true);
  assert.equal(doneDay(d, 0, 0), D2);
  d = T.readTarget(d, 0, 0, 't1', 9.4, D3);
  assert.equal(at(d).done, false);
  // 같은 값을 다시 적으면 같은 문서(되돌리기 자리를 쓰지 않는다)
  assert.equal(T.readTarget(d, 0, 0, 't1', 9.4, D3), d);
  // 그날 값을 지우면 그날 기록도 함께 — 다른 목표를 적은 날은 남는다
  d = T.readTarget(d, 0, 0, 't1', null, D3);
  assert.equal(d.dayLog[D3], undefined);
  assert.equal(at(d).done, true);
  d = T.readTarget(d, 0, 0, 't1', null, D1);
  assert.deepEqual(d.dayLog[D1], ['0-0']);
  // 없는 목표 · 다른 유형 · 다른 방법은 그대로
  assert.equal(T.readTarget(d, 0, 0, 't9', 1, D1), d);
  assert.equal(T.addTarget(d, 0, 0, 't1', 1, D1), d);
  assert.equal(T.checkTarget(d, 0, 0, 't1', D1), d);
});

test('더하는 목표 · 하는 목표 — 한 칸에 섞어 담고, 뺄 때 처음 수 아래로 내려가지 않는다', () => {
  let d = docWith({ kind: 'target', targets: [{ ...BOOK, base: 20 }, APP] });
  const cur = (x) => T.targetsInfo(at(x)).items[0].cur;
  assert.equal(cur(d), 20);
  d = T.addTarget(d, 0, 0, 't3', 3, D1);
  d = T.addTarget(d, 0, 0, 't3', 1, D2);
  assert.equal(cur(d), 24);
  assert.equal(at(d).done, false, '앱 출시가 남았다');
  d = T.checkTarget(d, 0, 0, 't4', D3);
  assert.equal(at(d).done, true);
  assert.equal(doneDay(d, 0, 0), D3);
  d = T.addTarget(d, 0, 0, 't3', -2, D2);
  assert.deepEqual(at(d).tlog.t3, { [D1]: 2 }, '그날 것을 먼저, 모자라면 앞선 날에서');
  assert.equal(d.dayLog[D2], undefined);
  assert.equal(at(d).done, false);
  d = T.addTarget(d, 0, 0, 't3', -99, D3);
  assert.equal(cur(d), 20);
  d = T.checkTarget(d, 0, 0, 't4', D3);
  assert.deepEqual(d.dayLog, {});
  assert.equal(at(d).tlog, undefined);
});

test('여러 목표의 한 줄 — 하나면 지금 값과 목표, 여럿이면 몇 개 닿았는지', () => {
  const line = (a, l) => K.kindLine(docWith(a), 0, 0, new Date(2026, 9, 15), l);
  const one = line({ kind: 'target', targets: [FAT] }, 'ko');
  assert.deepEqual([one.short, one.long, one.plan, one.pct], ['목표 9% 미만', '목표 9% 미만', '목표 9% 미만', 0]);
  const read = line({ kind: 'target', targets: [FAT], tlog: { t1: { [D1]: 14, [D2]: 11.5 } } }, 'ko');
  assert.deepEqual([read.short, read.long, read.pct], ['11.5%', '11.5% · 목표 9% 미만', 50]);
  assert.equal(read.speech, '체지방 11.5%, 목표 9% 미만');
  const two = line({ kind: 'target', targets: [FAT, MUSCLE], tlog: { t1: { [D1]: 8 }, t2: { [D1]: 28 } } }, 'ko');
  assert.deepEqual([two.short, two.long, two.plan], ['목표 1/2', '체지방 8% · 근육량 28kg', '목표 2개']);
  assert.equal(line({ kind: 'target', targets: [FAT] }, 'en').plan, 'Target: under 9%');
  assert.equal(line({ kind: 'target', targets: [FAT] }, 'ja').plan, '目標 9%未満');
});

test('유형 바꾸기 — 잘못 읽힌 쌓기(근육량 31kg)를 두 목표로 바꾸면 지난 기록은 떼어 두고, 아무 값도 지어내지 않는다', () => {
  const text = '체지방 9% 미만 • 근육량 31kg 이상';
  let d = docWith({ text, kind: 'count', goal: 31, unit: 'kg', step: 1, count: 2, log: { [D1]: 2 } });
  d = { ...d, dayLog: { [D1]: ['0-0'] } };
  const cfg = withSuggestion(K.configOf(at(d)), suggestKind(text, 'ko'));
  const next = H.configCell(d, 0, 0, cfg, D2, 1_760_000_000_000);
  assert.deepEqual(at(next).targets.map((t) => [t.name, t.mode, t.op ?? 'ge', t.goal, t.unit]), [['체지방', 'level', 'lt', 9, '%'], ['근육량', 'level', 'ge', 31, 'kg']]);
  assert.equal(at(next).tlog, undefined);
  assert.equal(at(next).done, false);
  assert.ok(next.dayLog[D1].every((k) => H.isArchivedKey(k)));
});

test('유형 바꾸기 — 같은 목표의 쌓기는 지금까지 쌓은 수와 날짜를 이어받는다', () => {
  let d = docWith({ kind: 'count', goal: 24, unit: '권', count: 7, log: { [D1]: 2, [D2]: 1 } });
  d = { ...d, dayLog: { [D1]: ['0-0'], [D2]: ['0-0'] } };
  const next = H.configCell(d, 0, 0, { kind: 'target', targets: [BOOK, APP] }, D3, 1_760_000_000_000);
  assert.deepEqual([at(next).targets[0].base, at(next).tlog], [4, { t3: { [D1]: 2, [D2]: 1 } }]);
  assert.equal(T.targetsInfo(at(next)).items[0].cur, 7);
  assert.deepEqual(next.dayLog, { [D1]: ['0-0'], [D2]: ['0-0'] }, '그날 기록도 칸에 남는다');
});

test('유형 바꾸기 — 쌓기에서 나중에 줄인 수가 있어도 바꾼 뒤의 수는 쌓기가 보이던 수와 같다', () => {
  const SAVE = { id: 't1', name: '저축', mode: 'sum', goal: 1000, unit: '만 원' };
  // 100 · 200을 더하고 다른 날 150을 줄였다 — 줄인 수는 그날 더한 수에서만 빠져 앞선 날의 합(300)이 지금까지의 수(150)보다 크다
  let d = docWith({ kind: 'count', goal: 1000, unit: '만 원' });
  d = K.addCount(K.addCount(K.addCount(d, 0, 0, 100, D1), 0, 0, 200, D2), 0, 0, -150, D3);
  assert.deepEqual([at(d).count, at(d).log], [150, { [D1]: 100, [D2]: 200 }]);
  const next = H.configCell(d, 0, 0, { kind: 'target', targets: [SAVE, FAT] }, D3, 1_760_000_000_000);
  assert.equal(T.targetsInfo(at(next)).items[0].cur, 150);
  // 넘치는 만큼은 가까운 날부터 덜어 낸다
  assert.deepEqual([at(next).targets[0].base, at(next).tlog], [undefined, { t1: { [D1]: 100, [D2]: 50 } }]);
  assert.deepEqual([next.dayLog[D1], next.dayLog[D2]], [['0-0'], ['0-0']]);
  // 하루치가 다 덜리면 그날은 칸에서 떼어 둔다(그날 기록에는 남는다)
  const less = docWith({ kind: 'count', goal: 1000, unit: '만 원', count: 100, log: { [D1]: 100, [D2]: 200 } });
  const cut = H.configCell({ ...less, dayLog: { [D1]: ['0-0'], [D2]: ['0-0'] } }, 0, 0, { kind: 'target', targets: [SAVE] }, D3, 1_760_000_000_000);
  assert.deepEqual([T.targetsInfo(at(cut)).items[0].cur, at(cut).tlog], [100, { t1: { [D1]: 100 } }]);
  assert.deepEqual(cut.dayLog[D1], ['0-0']);
  assert.ok(cut.dayLog[D2].every((k) => H.isArchivedKey(k)));
  // 소수도 어긋나지 않는다
  const frac = docWith({ kind: 'count', goal: 10, unit: 'km', count: 0.3, log: { [D1]: 0.1, [D2]: 0.2, [D3]: 0.3 } });
  const f = H.configCell(frac, 0, 0, { kind: 'target', targets: [{ id: 't1', name: '달리기', mode: 'sum', goal: 10, unit: 'km' }] }, D3, 1);
  assert.deepEqual([T.targetsInfo(at(f)).items[0].cur, at(f).tlog], [0.3, { t1: { [D1]: 0.1, [D2]: 0.2 } }]);
});

test('목표 고치기 — 수를 바꾸면 기록은 그대로 두고 달성을 다시 정하고, 뺀 목표의 기록과 그 목표만 적은 날은 함께 빠진다', () => {
  let d = docWith({ kind: 'target', targets: [FAT, MUSCLE] });
  d = T.readTarget(d, 0, 0, 't1', 10, D1);
  d = T.readTarget(d, 0, 0, 't2', 32, D2);
  let e = H.configCell(d, 0, 0, { kind: 'target', targets: [{ ...FAT, goal: 12 }, MUSCLE] }, D3, 1);
  assert.equal(at(e).done, true);
  assert.deepEqual(at(e).tlog, at(d).tlog);
  e = H.configCell(d, 0, 0, { kind: 'target', targets: [MUSCLE] }, D3, 1);
  assert.deepEqual(at(e).tlog, { t2: { [D2]: 32 } });
  assert.equal(e.dayLog[D1], undefined);
  assert.equal(at(e).done, true);
  // 바뀐 게 없으면 그대로
  assert.equal(K.sameConfig(K.configOf(at(d)), { kind: 'target', targets: [FAT, MUSCLE] }), true);
  assert.equal(K.sameConfig(K.configOf(at(d)), { kind: 'target', targets: [MUSCLE, FAT] }), false);
});

test('다른 유형으로 갔다 와도 같은 날을 두 번 세지 않는다', () => {
  let d = docWith({ kind: 'target', targets: [FAT] });
  d = T.readTarget(d, 0, 0, 't1', 14, D1);
  const mind = H.configCell(d, 0, 0, { ...K.configOf(at(d)), kind: 'mind' }, D2, 1_760_000_000_000);
  const back = H.configCell(mind, 0, 0, { kind: 'target', targets: [FAT] }, D3, 1_760_000_100_000);
  const n = (back.dayLog[D1] ?? []).filter((k) => k === '0-0' || k.startsWith('0-xh')).length;
  assert.equal(n, 1, JSON.stringify(back.dayLog));
});

test('같은 이름 · 방법 · 단위의 목표는 이름표를 이어받고, 목표가 있던 칸에 더하는 새 목표는 번호가 아닌 새 이름표를 쓴다', () => {
  const c = { kind: 'target', targets: [FAT, MUSCLE] };
  const s = suggestKind('근육량 33kg 이상 · 체지방 8% 미만 · 허리둘레 30인치', 'ko');
  const got = withSuggestion(c, s).targets;
  assert.deepEqual(got.slice(0, 2).map((t) => [t.id, t.name, t.goal]), [['t2', '근육량', 33], ['t1', '체지방', 8]]);
  assert.deepEqual([got[2].name, got[2].goal], ['허리둘레', 30]);
  // 다음 번호(t3)를 쓰면 다른 기기가 더한 다른 목표와 같은 이름표가 된다 — 무작위 여덟 자(src/lib/targets.ts randomTargetId)
  assert.match(got[2].id, /^t[a-z][0-9a-z]{7}$/);
});

test('저장본 다듬기 — 모양이 틀린 목표와 값은 버리고, 목표가 남지 않은 칸은 유형 없는 칸이 된다', () => {
  assert.equal(T.cleanTargets('x'), undefined);
  assert.equal(T.cleanTargets([{ id: '../bad', goal: 1 }, { id: 't1', mode: 'sum', goal: 0 }]), undefined);
  assert.deepEqual(T.cleanTargets([FAT, { ...FAT, goal: 3 }, { id: 't5', mode: 'level', goal: 0, op: '?', unit: '만원' }]), [FAT, { id: 't5', name: '', mode: 'level', goal: 0, unit: '만 원' }]);
  assert.equal(T.cleanTargets(Array.from({ length: 9 }, (_, i) => ({ ...FAT, id: `t${i + 1}` }))).length, T.MAX_TARGETS);
  assert.deepEqual(T.cleanTlog({ t1: { [D1]: 14, bad: 3, [D2]: 'x' }, t7: { [D1]: 1 } }, [FAT]), { t1: { [D1]: 14 } });
  const d = docWith({ kind: 'target', targets: [{ id: 'x' }] });
  assert.equal(R.kindOf(at(d)), 'once');
  assert.equal(at(d).kind, undefined);
  // 저장본의 이름표가 객체의 물려받은 이름이어도 깨지지 않는다
  assert.equal(T.cleanTlog(JSON.parse('{"__proto__":{"2026-10-01":1}}'), [FAT]), undefined);
});

test('저장본 다듬기 — 없는 날에 적힌 값은 받지 않는다(쌓기 · 점수 · 그날 기록과 같은 날짜 규칙)', () => {
  const { DATE_RE } = require('../src/data/defaults');
  const { parseBackup } = require('../src/lib/backup');
  const { materialize } = require('../src/lib/syncMerge');
  const bad = ['2026-13-45', '9999-99-99', '2026-00-10', '2026-10-00', '2026-10-32'];
  for (const day of bad) assert.equal(DATE_RE.test(day), false, day);
  const days = Object.fromEntries([[D1, 72], [D2, 71], ...bad.map((day, i) => [day, 5 + i])]);
  assert.deepEqual(T.cleanTlog({ t1: days }, [MUSCLE]), undefined);
  assert.deepEqual(T.cleanTlog({ t1: days }, [FAT]), { t1: { [D1]: 72, [D2]: 71 } });
  // 백업 파일로 들어와도 같다 — 다른 기록(쌓기의 그날 수 · 점수)이 버리는 날은 목표치의 값에서도 버린다
  const raw = blankDoc();
  raw.themes[0].actions[0] = { text: '체지방 9% 미만', note: '', done: false, kind: 'target', targets: [FAT], tlog: { t1: days }, log: days, ratings: { '2026-13-45': 3 } };
  const read = parseBackup(JSON.stringify({ ...raw, onboarded: true }));
  assert.equal(read.ok, true);
  const a = read.doc.themes[0].actions[0];
  assert.deepEqual([a.tlog, a.log, a.ratings], [{ t1: { [D1]: 72, [D2]: 71 } }, { [D1]: 72, [D2]: 71 }, undefined]);
  // 마지막에 적은 값은 정말 적은 날의 것 — '9999-99-99'의 값이 지금 값으로 보이지 않는다
  assert.equal(T.targetsInfo(a).items[0].cur, 71);
  // 맞추기의 다듬기가 없는 날을 그날 기록에 넣지 않는다
  assert.deepEqual(Object.keys(materialize(read.doc).dayLog).sort(), [D1, D2]);
});

test('오늘 · 위젯 · 새 표 — 적은 날은 오늘 한 것, 위젯의 체크로는 적지 않고, 새 표는 목표만 가져간다', () => {
  let d = docWith({ kind: 'target', targets: [{ ...BOOK, base: 3 }] });
  const day = R.ymd(new Date(2026, 9, 15));
  assert.equal(R.doneToday(d, at(d), '0-0', day), false);
  assert.deepEqual(planOps([{ kind: 'check', k: '0-0', on: true, day, at: 1 }], d, new Date(2026, 9, 15, 9)), []);
  d = T.addTarget(d, 0, 0, 't3', 1, day);
  assert.equal(R.doneToday(d, at(d), '0-0', day), true);
  const fresh = freshAction(at(d), day);
  assert.deepEqual([fresh.targets, fresh.tlog, fresh.done], [[BOOK], undefined, false]);
});

test('잘못 읽힌 칸 — 정한 수가 글의 목표 중 하나일 때만 권한다. 사용자가 따로 정한 수 · 이미 맞는 쌓기 · 달성한 칸 · 마감을 둔 칸은 그대로', () => {
  const { retargetFor } = require('../src/lib/kindSuggest');
  const names = (a) => retargetFor({ note: '', done: false, ...a }, 'ko')?.targets.map((t) => t.name) ?? null;
  const two = '체지방 9% 미만 • 근육량 31kg 이상';
  assert.deepEqual(names({ text: two, kind: 'count', goal: 31, unit: 'kg' }), ['체지방', '근육량']);
  assert.deepEqual(names({ text: two }), ['체지방', '근육량'], '유형을 정하지 않은 칸');
  assert.deepEqual(names({ text: '몸무게 65kg', kind: 'count', goal: 65, unit: 'kg' }), ['몸무게']);
  for (const a of [
    { text: two, kind: 'count', goal: 12, unit: '회' }, { text: two, kind: 'habit', days: [1] }, { text: two, kind: 'mind' }, { text: two, done: true }, { text: two, due: '2026-12-31' },
    { text: '책 24권 읽기', kind: 'count', goal: 24, unit: '권' }, { text: '', kind: 'count', goal: 1 }, { text: two, kind: 'target', targets: [FAT, MUSCLE] },
  ]) assert.equal(names(a), null, JSON.stringify(a));
});

test('나눠 적기 — 첫 실천은 이 칸, 나머지는 시계 방향의 빈칸에. 빈칸이 모자라면 권하지 않는다', () => {
  const { splitCells, writeSplit } = require('../src/lib/splitCells');
  const { CLOCKWISE } = require('../src/theme/chart');
  const s = suggestKind('주 3회 헬스 + 하루 1만보 + 체지방 15%', 'ko');
  const d = blankDoc();
  d.themes[0].actions[2] = { text: '주 3회 헬스 + 하루 1만보 + 체지방 15%', note: '메모', done: false };
  const next = CLOCKWISE[(CLOCKWISE.indexOf(2) + 1) % 8];
  d.themes[0].actions[next] = { text: '이미 있는 것', note: '', done: false };
  const cells = splitCells(d, 0, 2, s.split, CLOCKWISE);
  assert.equal(cells[0].ai, 2);
  assert.ok(!cells.some((c) => c.ai === next) && new Set(cells.map((c) => c.ai)).size === 3);
  const w = writeSplit(d, 0, cells, D1, 1);
  assert.deepEqual(cells.map((c) => [w.themes[0].actions[c.ai].text, R.kindOf(w.themes[0].actions[c.ai])]), [['주 3회 헬스', 'habit'], ['하루 1만보', 'habit'], ['체지방 15%', 'target']]);
  assert.equal(w.themes[0].actions[2].note, '메모');
  assert.equal(w.themes[0].actions[next].text, '이미 있는 것');
  const full = { ...d, themes: d.themes.map((t, i) => (i ? t : { ...t, actions: t.actions.map((a, j) => (j === 2 || j === cells[1].ai ? a : { ...a, text: 'x' })) })) };
  assert.equal(splitCells(full, 0, 2, s.split, CLOCKWISE), null);
  assert.equal(splitCells(d, 0, 2, undefined, CLOCKWISE), null);
});

test('지난 값 그림 — 두 번부터, 날짜 간격대로, 목표선은 그림 안에. 모두 같은 값이면 가운데에 곧게', () => {
  const { trendShape, TREND_MAX } = require('../src/lib/targetTrend');
  const p = (day, value) => ({ day, value });
  assert.equal(trendShape([p(D1, 14)], 9, 300, 56, 5), null);
  assert.equal(trendShape([p(D1, 14), p(D2, 12)], 9, 0, 56, 5), null, '폭을 재기 전');
  const s = trendShape([p('2026-10-01', 14), p('2026-10-03', 12), p('2026-10-11', 11)], 9, 310, 56, 5);
  assert.deepEqual(s.dots.map((d) => d.x), [5, 65, 305]);
  assert.deepEqual([s.dots[0].y, s.goalY], [5, 51]);
  const flat = trendShape([p(D1, 9), p(D2, 9)], 9, 310, 56, 5);
  assert.deepEqual([flat.dots[0].y, flat.dots[1].y, flat.goalY], [28, 28, 28]);
  const many = Array.from({ length: 50 }, (_, i) => p(R.ymd(new Date(2026, 0, 1 + i)), i));
  assert.equal(trendShape(many, 60, 310, 56, 5).dots.length, TREND_MAX);
});

test('잰 값 읽기 — 음수 · 쉼표 · 치다 만 꼴', () => {
  const { parseReading } = require('../src/lib/amount');
  assert.deepEqual(['12.5', '-3', '−2.5', '1,200', '.5', '-0'].map(parseReading), [12.5, -3, -2.5, 1200, 0.5, 0]);
  for (const t of ['', '-', '12kg', '1..2', '--3', '99999999999']) assert.equal(parseReading(t), undefined, t);
});

test('이번 주 유형 줄 — 잰 값이 있는 주에만, 더하는 목표는 쌓기 줄에서 센다', () => {
  const { kindRows } = require('../src/lib/statsView');
  const { weekReview } = require('../src/lib/review');
  const now = new Date(2026, 9, 15);
  const row = (d) => kindRows(weekReview(d, now), d, now, 'ko').find((r) => r.key === 'target');
  let d = docWith({ kind: 'target', targets: [FAT, MUSCLE, BOOK] });
  assert.equal(row(d), undefined);
  d = T.readTarget(d, 0, 0, 't1', 8, '2026-10-05');
  assert.equal(row(d), undefined, '지난주에 잰 것');
  d = T.readTarget(T.readTarget(d, 0, 0, 't1', 8.5, '2026-10-13'), 0, 0, 't2', 29, D3);
  d = T.addTarget(d, 0, 0, 't3', 2, D3);
  assert.deepEqual([row(d).value, row(d).sub], ['2번 기록', '목표 2개 중 1개에 닿았어요']);
  assert.ok(kindRows(weekReview(d, now), d, now, 'ko').find((r) => r.key === 'count').value.includes('2권'));
});

test('쓰던 글 — 목표마다 치던 글자까지 이어 쓴다. 목표 묶음의 모양이 틀리면 권하지 않는다', () => {
  const { parseDraft, serializeDraft } = require('../src/lib/editorDraft');
  const d = { key: 'a0-0', text: 'x', cfg: { kind: 'target', targets: [FAT] }, nums: { goal: '', unit: '', step: '', count: '', t: { t1: { goal: '9.' } } }, base: '' };
  assert.deepEqual(parseDraft(serializeDraft(d)), d);
  assert.equal(parseDraft(serializeDraft({ ...d, cfg: { kind: 'target', targets: 'x' } })), null);
});

test('한 해 채워져 간 모습 — 목표치 칸도 그 장면까지 적은 값만', () => {
  const { fillFrames } = require('../src/lib/yearReview');
  let d = docWith({ kind: 'target', targets: [FAT] });
  d = T.readTarget(T.readTarget(d, 0, 0, 't1', 14, '2026-02-01'), 0, 0, 't1', 8, '2026-11-01');
  assert.equal(d.themes[0].actions[0].done, true);
  const f = fillFrames(d, '2026-01-01', '2026-12-31').map((x) => x.themes[0].actions[0]);
  assert.deepEqual(f.map((a) => [a.done, Object.keys(a.tlog.t1).length]), [[false, 1], [false, 1], [false, 1], [true, 2]]);
});

test('1.0 앱과 섞여 쓰기 — 목표치가 든 복제본은 1.0(schema 4)이 합치지 않는 판으로 쓰고, 1.0이 쓴 것은 읽는다', () => {
  const { encodeReplica, decodeReplica } = require('../src/lib/syncFile');
  const { newSyncMeta } = require('../src/lib/syncMeta');
  const { epoch, clock, parts, dev } = newSyncMeta(() => 0.5);
  const text = encodeReplica({ dev, epoch, clock, parts, doc: docWith({ kind: 'target', targets: [FAT] }), at: 1 });
  // 1.0은 targets · tlog를 모른다: 합치면 지우고 그 지운 것을 되돌려 보낸다 — schema가 4보다 커야 '더 새 앱'으로 알아본다
  assert.ok(JSON.parse(text).schema > 4);
  const old = decodeReplica(text.replace(/"schema":\d+/, '"schema":4'));
  assert.equal(old.newer, undefined);
  assert.equal(old.doc.themes[0].actions[0].targets.length, 1);
});
