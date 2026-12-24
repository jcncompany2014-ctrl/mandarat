// 목표의 이름표(src/lib/targets.ts) — 다시 쓰지 않는다. 글에서 처음 읽은 목표는 방법 · 단위 · 이름에서 정해지는 여덟 자('tk3f09xab'),
// 나중에 더한 목표는 무작위 여덟 자, 방법을 바꾼 목표는 새 이름표. 번호('t1')는 편집 창에서 직접 만든 첫 목표와 예전 저장본의 것.
// 두 기기가 저마다 고친 뒤 맞춰도 한 목표에 적은 값이 다른 목표나 다른 방법의 값으로 읽히지 않는다.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../src/lib/targets');
const K = require('../src/lib/kinds');
const H = require('../src/lib/history');
const { rng } = require('./helpers/docFuzz');
const { blankDoc, migrate } = require('../src/data/defaults');
const { makeBackup, parseBackup } = require('../src/lib/backup');
const { suggestKind, withSuggestion, matchTargets } = require('../src/lib/kindSuggest');
const { cleanSyncMeta } = require('../src/lib/syncMeta');
const { replicaOf } = require('../src/lib/syncMerge');
const { encodeReplica, decodeReplica } = require('../src/lib/syncFile');
const { stampPending, joinRemote } = require('../src/lib/syncEnvelope');

const src = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const WORD = /^t[a-z][0-9a-z]{7}$/;
/** 여덟 자 이름표의 첫 글자 — 그 이름표가 붙은 방법 */
const LETTER = { level: 'adgjmpsv', sum: 'behknqtw', check: 'cfilorux' };
const at = (d) => d.themes[0].actions[0];
const [D1, D2, D3] = ['2026-09-21', '2026-09-28', '2026-09-29'];
const TODAY = '2026-10-01';
const WEIGHT = { id: 't1', name: '체중', mode: 'level', goal: 65, unit: 'kg' };
const FAT = { id: 't2', name: '체지방', mode: 'level', goal: 12, unit: '%' };

function docWith(a) {
  const d = blankDoc();
  d.themes[0].actions[0] = { text: '체중 65kg • 체지방 12%', note: '', done: false, ...a };
  return migrate(JSON.parse(JSON.stringify({ ...d, onboarded: true, todayDate: TODAY })));
}
const setText = (d, text) => ({ ...d, themes: d.themes.map((th, i) => (i ? th : { ...th, actions: th.actions.map((a, j) => (j ? a : { ...a, text })) })) });

// ── 맞추기를 켠 기기 둘 — 저장소가 하는 대로: 고치면 도장을 찍고(stampPending), 파일로 주고받아(encode → decode) 합친다(joinRemote)
const T0 = Date.UTC(2026, 9, 1, 3, 0, 0);
class Device {
  constructor(dev, doc) {
    this.meta = cleanSyncMeta({ v: 1, dev, last: '', epoch: '', clock: {}, parts: {}, enabled: true, seen: {} });
    this.doc = doc;
    this.stamped = doc;
    this.random = rng(dev.charCodeAt(0));
  }
  act(fn, wall) {
    this.doc = fn(this.doc);
    this.meta = stampPending(this.stamped, this.doc, this.meta, wall);
    this.stamped = this.doc;
    return this;
  }
  file(wall) {
    return decodeReplica(encodeReplica({ ...replicaOf(this.doc, this.meta), at: wall }));
  }
  pull(remote, wall) {
    const r = joinRemote(this.doc, this.meta, remote, TODAY, wall);
    if (r.changed) this.doc = this.stamped = r.doc;
    this.meta = r.meta;
    return r.changed;
  }
  /** 편집 창에서 글을 고치고 '바꾸기'를 눌러 저장 — cfg: 그때 편집 중이던 설정 */
  reword(text, wall, cfg) {
    return this.act((d) => {
      const next = withSuggestion(cfg ?? K.configOf(at(d)), suggestKind(text, 'ko'), at(d), this.random);
      return H.configCell(setText(d, text), 0, 0, next, TODAY, wall);
    }, wall);
  }
}
function synced(A, B, wall) {
  for (let i = 0; i < 6; i++) {
    const a = A.pull(B.file(wall + i * 10), wall + i * 10 + 1);
    const b = B.pull(A.file(wall + i * 10 + 2), wall + i * 10 + 3);
    if (!a && !b) return;
  }
  assert.fail('두 기기가 가라앉지 않는다');
}
function pair() {
  const doc = docWith({ kind: 'target', targets: [WEIGHT, FAT], tlog: { t1: { [D1]: 70 }, t2: { [D1]: 18 } } });
  const A = new Device('aaaaaaaaaaaaaaaa', doc);
  const B = new Device('bbbbbbbbbbbbbbbb', doc);
  A.act((d) => d, T0);
  synced(A, B, T0 + 1000);
  return [A, B];
}
const valuesOf = (d, name) => {
  const t = at(d).targets.find((x) => x.name === name);
  return t ? at(d).tlog?.[t.id] : null;
};

test('이름표의 꼴 — 번호와 여덟 자를 모두 받는다(저장본 · 백업 · 맞추기 파일)', () => {
  for (const id of ['t1', 't42', 't9999', 'tk3f09xab', 'taaaaaaaa', 'tz0000000']) assert.ok(T.cleanTargets([{ ...WEIGHT, id }]), id);
  for (const id of ['t0', 't01', 't12345', 'tK3f09xab', 't1abcdefg', 't3f09xabc', 'tk3f09xa', 'tk3f09xabc', 'x1', '', 't', 'tk3f09xa/', '__proto__']) {
    assert.equal(T.cleanTargets([{ ...WEIGHT, id }]), undefined, id);
  }
  const a = { kind: 'target', targets: [WEIGHT, { ...FAT, id: 'tk3f09xab' }], tlog: { t1: { [D1]: 70 }, tk3f09xab: { [D1]: 18, [D2]: 17 } } };
  const d = docWith(a);
  assert.deepEqual([at(d).targets, at(d).tlog], [a.targets, a.tlog]);
  // 백업으로 나갔다 들어와도, 맞추기 파일로 오가도 그대로
  const back = parseBackup(makeBackup(d, new Date(2026, 9, 1)));
  assert.equal(back.ok, true);
  assert.deepEqual([at(back.doc).targets, at(back.doc).tlog], [a.targets, a.tlog]);
  const dev = new Device('aaaaaaaaaaaaaaaa', docWith({}));
  dev.act(() => d, T0);
  assert.deepEqual([at(dev.file(T0).doc).targets, at(dev.file(T0).doc).tlog], [a.targets, a.tlog]);
});

test('처음 읽는 목표의 이름표는 방법 · 단위 · 이름에서 정해진다 — 같은 글은 어느 기기에서나 같고, 다른 목표는 다르다', () => {
  const ids = (text, random) => matchTargets(undefined, suggestKind(text, 'ko').targets, undefined, random).map((t) => t.id);
  const one = ids('체중 65kg • 체지방 12% • 허리둘레 30인치', rng(1));
  assert.deepEqual(ids('체중 65kg • 체지방 12% • 허리둘레 30인치', rng(2)), one);
  assert.ok(one.every((id) => WORD.test(id)) && new Set(one).size === 3, one.join());
  // 같은 목표는 글의 어디에 있어도, 목표 수가 달라도 같은 이름표
  assert.deepEqual(ids('체지방 10% • 체중 70kg', rng(3)), [one[1], one[0]]);
  // 이름 · 단위 · 방법 가운데 하나라도 다르면 다른 이름표 — 서로 다른 글을 읽은 두 기기의 목표가 겹치지 않는다
  const all = [...one, ...ids('몸무게 65kg • 토익 900점', rng(4)), ...ids('책 24권 읽기 • 앱 출시', rng(5)), ...ids('체중 65점', rng(6))];
  assert.equal(new Set(all).size, all.length, all.join());
  // 한 글에 같은 목표가 두 번 읽혀도 겹치지 않는다(둘째는 다른 이름표 — 어느 기기에서나 같다)
  const twin = [{ id: 'x', name: '체중', mode: 'level', goal: 65, unit: 'kg' }, { id: 'y', name: '체중', mode: 'level', goal: 60, unit: 'kg' }];
  const twice = matchTargets(undefined, twin.map((t, i) => ({ ...t, id: `t${i + 1}` }))).map((t) => t.id);
  assert.deepEqual([twice[0], twice[1] !== twice[0], WORD.test(twice[1])], [one[0], true, true]);
  assert.deepEqual(matchTargets(undefined, twin.map((t, i) => ({ ...t, id: `t${i + 1}` }))).map((t) => t.id), twice);
  assert.equal(T.firstTargetId({ mode: 'level', name: '체중', unit: 'kg' }), one[0]);
  // 이름표가 고르게 퍼진다 — 이름 2,000개가 모두 다른 이름표를 받고, 자리마다 여러 글자가 나온다
  const many = Array.from({ length: 2000 }, (_, i) => T.firstTargetId({ mode: 'level', name: `목표 ${i}`, unit: 'kg' }));
  assert.ok(many.every((id) => WORD.test(id)));
  assert.equal(new Set(many).size, many.length);
  for (let pos = 2; pos < 9; pos++) assert.ok(new Set(many.map((id) => id[pos])).size >= 30, `자리 ${pos}`);
  // 첫 글자는 방법을 함께 담는다 — 재는 목표는 a·d·g…, 더하는 목표는 b·e·h…, 하는 목표는 c·f·i… 여덟 글자씩
  assert.deepEqual([...new Set(many.map((id) => id[1]))].sort().join(''), LETTER.level);
  for (const mode of ['level', 'sum', 'check']) {
    const ids = Array.from({ length: 300 }, (_, i) => T.firstTargetId({ mode, name: `목표 ${i}` }));
    assert.deepEqual([...new Set(ids.map((id) => id[1]))].sort().join(''), LETTER[mode], mode);
    const random = rng(7);
    const added = Array.from({ length: 300 }, () => T.randomTargetId([], undefined, random, mode));
    assert.deepEqual([...new Set(added.map((id) => id[1]))].sort().join(''), LETTER[mode], mode);
  }
  // 편집 창에서 직접 만드는 첫 목표는 번호 — 번호는 번호 이름표만 센다
  assert.equal(T.nextTargetId(undefined), 't1');
  assert.equal(T.nextTargetId([WEIGHT, { ...FAT, id: 'tk3f09xab' }], { t3: { [D1]: 1 }, tz9999999: { [D1]: 1 } }), 't4');
  // 편집 창이 유형을 목표치로 처음 고를 때도 글에서 읽은 목표는 같은 규칙으로 이름표를 받는다
  assert.match(src('src/overlays/CellEditor.tsx'), /const got = suggestion\?\.kind === 'target' \? withSuggestion\(cfg, suggestion, action\)\.targets : undefined;/);
});

test('나중에 더하는 목표는 무작위 여덟 자 — 이미 쓴 이름표를 피하고, 번호와 겹치지 않는다', () => {
  const used = new Set();
  const random = rng(7);
  for (let i = 0; i < 500; i++) {
    const id = T.randomTargetId([WEIGHT, FAT], { t3: { [D1]: 1 } }, random);
    assert.match(id, WORD);
    used.add(id);
  }
  assert.ok(used.size > 495, `겹침이 너무 많다: ${used.size}`);
  // 같은 수만 내는 무작위여도 멈추지 않고 다른 이름표를 낸다
  for (const stuck of [() => 0, () => 0.5, () => 0.999999, () => 1, () => NaN]) {
    const first = T.randomTargetId([], undefined, stuck);
    const second = T.randomTargetId([{ ...WEIGHT, id: first }], undefined, stuck);
    const third = T.randomTargetId([{ ...WEIGHT, id: first }], { [second]: { [D1]: 1 } }, stuck);
    assert.ok([first, second, third].every((id) => WORD.test(id)) && new Set([first, second, third]).size === 3, [first, second, third].join());
  }
  // 편집 창의 '목표 더하기'가 쓴다 — 저장된 목표와 값이 남은 이름표까지 피해서
  assert.match(src('src/overlays/CellEditor.tsx'), /const id = randomTargetId\(\[\.\.\.\(cfg\.targets \?\? \[\]\), \.\.\.\(action\?\.targets \?\? \[\]\)\], action\?\.tlog\);/);
});

test('방법을 바꾼 목표는 새 이름표를 받는다 — 예전 기록은 빠지고, 같은 바꿈은 어느 기기에서나 같은 이름표가 된다', () => {
  let d = docWith({ kind: 'target', targets: [WEIGHT, FAT] });
  d = T.readTarget(T.readTarget(d, 0, 0, 't1', 70, D1), 0, 0, 't2', 18, D2);
  const cfg = K.configOf(at(d));
  const asSum = { ...cfg, targets: [{ ...WEIGHT, mode: 'sum' }, FAT] };
  const e = H.configCell(d, 0, 0, asSum, TODAY, 1);
  const id = at(e).targets[0].id;
  assert.match(id, WORD);
  assert.deepEqual(at(e).targets.map((t) => [t.name, t.mode]), [['체중', 'sum'], ['체지방', 'level']]);
  assert.deepEqual(at(e).tlog, { t2: { [D2]: 18 } });
  assert.equal(e.dayLog[D1], undefined, '그 목표만 적은 날은 그날 기록에서도 빠진다');
  assert.equal(at(H.configCell(d, 0, 0, asSum, TODAY, 2)).targets[0].id, id);
  // 방법마다, 목표마다 다른 이름표 — 고르게 퍼진다
  const derived = [];
  for (let i = 0; i < 300; i++) {
    for (const mode of ['sum', 'check']) {
      const one = docWith({ kind: 'target', targets: [{ ...WEIGHT, id: T.firstTargetId({ mode: 'level', name: `목표 ${i}`, unit: 'kg' }) }] });
      derived.push(at(H.configCell(one, 0, 0, { kind: 'target', targets: [{ ...at(one).targets[0], mode }] }, TODAY, 1)).targets[0].id);
    }
  }
  assert.ok(derived.every((x) => WORD.test(x)) && new Set(derived).size === derived.length);
  for (let pos = 2; pos < 9; pos++) assert.ok(new Set(derived.map((x) => x[pos])).size >= 20, `자리 ${pos}`);
  assert.deepEqual([...new Set(derived.map((x) => x[1]))].sort().join(''), [...LETTER.sum, ...LETTER.check].sort().join(''));
  // 다시 재기로 바꿔도 예전 이름표(t1)로 돌아가지 않는다
  const back = H.configCell(e, 0, 0, { ...K.configOf(at(e)), targets: [{ ...at(e).targets[0], mode: 'level' }, FAT] }, TODAY, 3);
  assert.match(at(back).targets[0].id, WORD);
  assert.ok(!['t1', id].includes(at(back).targets[0].id));
  // 편집 창에서 바꿨다가 저장 전에 되돌린 것은 바뀐 것이 없다 — 이름표도 값도 그대로
  assert.deepEqual(H.configCell(d, 0, 0, { ...cfg, targets: [{ ...WEIGHT, goal: 64 }, FAT] }, TODAY, 4).themes[0].actions[0].tlog, at(d).tlog);
  // 다른 유형에서 처음 오는 목표는 받은 이름표 그대로
  const fresh = H.configCell(docWith({}), 0, 0, { kind: 'target', targets: [{ ...WEIGHT, mode: 'sum' }] }, TODAY, 5);
  assert.equal(at(fresh).targets[0].id, 't1');
});

test('두 기기 — 한쪽이 목표를 빼고 새 목표를 더해도, 다른 쪽이 뺀 목표에 적은 값이 새 목표로 가지 않는다', () => {
  for (const sameEdit of [true, false]) {
    const [phone, pad] = pair();
    // 휴대폰: 체지방 17.0을 적었다(아직 맞추지 않았다)
    phone.act((d) => T.readTarget(d, 0, 0, 't2', 17, D2), T0 + 60_000);
    // 태블릿: 편집 창에서 '체지방' 줄을 빼고 글을 고쳐 '바꾸기' — 새 목표 '스쿼트'. 한 번의 편집에서, 또는 줄을 빼고 저장한 뒤 따로
    const cfg = K.configOf(at(pad.doc));
    const removed = { ...cfg, targets: cfg.targets.filter((t) => t.id !== 't2') };
    if (sameEdit) pad.reword('체중 65kg • 스쿼트 100kg', T0 + 120_000, removed);
    else {
      pad.act((d) => H.configCell(d, 0, 0, removed, TODAY, 1), T0 + 120_000);
      assert.deepEqual(at(pad.doc).targets.map((t) => t.id), ['t1']);
      pad.reword('체중 65kg • 스쿼트 100kg', T0 + 130_000);
    }
    assert.match(at(pad.doc).targets[1].id, WORD);
    synced(phone, pad, T0 + 180_000);
    for (const dev of [phone, pad]) {
      assert.deepEqual(at(dev.doc).targets.map((t) => t.name), ['체중', '스쿼트']);
      assert.equal(valuesOf(dev.doc, '스쿼트'), undefined, '체지방 17이 스쿼트의 값으로 읽히지 않는다');
      assert.deepEqual(valuesOf(dev.doc, '체중'), { [D1]: 70 });
    }
  }
});

test('두 기기 — 저마다 다른 목표를 더해도 한 목표의 값이 다른 목표의 값으로 읽히지 않는다', () => {
  const [phone, pad] = pair();
  phone.reword('체중 65kg • 체지방 12% • 허리둘레 80cm', T0 + 60_000);
  const waist = at(phone.doc).targets[2].id;
  phone.act((d) => T.readTarget(d, 0, 0, waist, 80, D2), T0 + 61_000);
  pad.reword('체중 65kg • 체지방 12% • 벤치 100kg', T0 + 120_000);
  const bench = at(pad.doc).targets[2].id;
  pad.act((d) => T.readTarget(d, 0, 0, bench, 86, D3), T0 + 121_000);
  assert.ok(WORD.test(waist) && WORD.test(bench) && waist !== bench);
  synced(phone, pad, T0 + 180_000);
  for (const dev of [phone, pad]) {
    // 정한 것은 나중에 고친 쪽(태블릿)의 것 — 허리둘레에 적은 80은 벤치의 값이 아니다
    assert.deepEqual(at(dev.doc).targets.map((t) => t.name), ['체중', '체지방', '벤치']);
    assert.deepEqual(valuesOf(dev.doc, '벤치'), { [D3]: 86 });
  }
});

test('두 기기 — 같은 빈칸에 저마다 처음 적은 목표: 다른 글이면 값이 섞이지 않고, 같은 글이면 양쪽 값이 한 목표로 모인다', () => {
  const blank = docWith({ text: '' });
  const start = () => {
    const A = new Device('aaaaaaaaaaaaaaaa', blank);
    const B = new Device('bbbbbbbbbbbbbbbb', blank);
    A.act((d) => d, T0);
    synced(A, B, T0 + 1000);
    return [A, B];
  };
  const idOf = (dev, name) => at(dev.doc).targets.find((t) => t.name === name).id;
  // 휴대폰: '토익 900점 • 오픽 AL'을 적고 오픽을 해냈다. 태블릿: 같은 칸에 '체중 65kg • 체지방 12%'를 적었다(나중)
  const [phone, pad] = start();
  phone.reword('토익 900점 • 오픽 AL', T0 + 60_000);
  phone.act((d) => T.checkTarget(d, 0, 0, idOf(phone, '오픽 AL'), D2), T0 + 61_000);
  phone.act((d) => T.readTarget(d, 0, 0, idOf(phone, '토익'), 850, D2), T0 + 62_000);
  pad.reword('체중 65kg • 체지방 12%', T0 + 120_000);
  synced(phone, pad, T0 + 180_000);
  for (const dev of [phone, pad]) {
    assert.deepEqual(at(dev.doc).targets.map((t) => t.name), ['체중', '체지방']);
    assert.equal(at(dev.doc).tlog, undefined, '토익 850 · 오픽의 체크가 체중 · 체지방의 값으로 읽히지 않는다');
  }
  // 같은 글을 저마다 읽었다면 이름표가 같다 — 양쪽에서 잰 값이 한 목표로 모인다
  const [a, b] = start();
  a.reword('체중 65kg • 체지방 12%', T0 + 60_000);
  b.reword('체중 65kg • 체지방 12%', T0 + 61_000);
  assert.deepEqual(at(a.doc).targets, at(b.doc).targets);
  a.act((d) => T.readTarget(d, 0, 0, idOf(a, '체중'), 70, D2), T0 + 62_000);
  b.act((d) => T.readTarget(d, 0, 0, idOf(b, '체중'), 69, D3), T0 + 63_000);
  synced(a, b, T0 + 180_000);
  for (const dev of [a, b]) assert.deepEqual(valuesOf(dev.doc, '체중'), { [D2]: 70, [D3]: 69 });
});

test('글에서 읽은 목표의 방법을 처음 저장하기 전에 바꿔도, 같은 글을 그대로 저장한 다른 기기의 목표와 이름표가 겹치지 않는다', () => {
  const read = withSuggestion({ kind: 'once' }, suggestKind('체중 65kg', 'ko'));
  const asRead = at(H.configCell(docWith({ text: '체중 65kg' }), 0, 0, read, TODAY, 1)).targets[0];
  assert.deepEqual([asRead.mode, LETTER.level.includes(asRead.id[1])], ['level', true]);
  // 편집 창에서 방법을 더하기로 바꾸고 저장 — 읽을 때 받은 이름표(재기의 것)를 그대로 쓰지 않는다
  const flipped = { ...read, targets: read.targets.map((t) => ({ ...t, mode: 'sum' })) };
  const saved = at(H.configCell(docWith({ text: '체중 65kg' }), 0, 0, flipped, TODAY, 1)).targets[0];
  assert.deepEqual([saved.mode, saved.id !== asRead.id, LETTER.sum.includes(saved.id[1])], ['sum', true, true]);
  // 같은 바꿈은 어느 기기에서나 같은 이름표
  assert.equal(at(H.configCell(docWith({ text: '체중 65kg' }), 0, 0, flipped, TODAY, 9)).targets[0].id, saved.id);
  // 이름 · 수 · 단위만 고친 것은 읽을 때의 이름표 그대로(다른 기기의 같은 목표와 값이 모인다)
  const renamed = { ...read, targets: read.targets.map((t) => ({ ...t, name: '몸무게', goal: 63 })) };
  assert.equal(at(H.configCell(docWith({ text: '체중 65kg' }), 0, 0, renamed, TODAY, 1)).targets[0].id, asRead.id);
  // 두 기기: 한쪽은 읽힌 대로 저장해 70을 적고, 다른 쪽은 더하기로 바꿔 저장했다(나중) — 잰 70이 더한 70으로 읽히지 않는다
  const blank = docWith({ text: '체중 65kg' });
  const A = new Device('aaaaaaaaaaaaaaaa', blank);
  const B = new Device('bbbbbbbbbbbbbbbb', blank);
  A.act((d) => d, T0);
  synced(A, B, T0 + 1000);
  A.act((d) => H.configCell(d, 0, 0, read, TODAY, T0 + 60_000), T0 + 60_000);
  A.act((d) => T.readTarget(d, 0, 0, asRead.id, 70, D2), T0 + 61_000);
  B.act((d) => H.configCell(d, 0, 0, flipped, TODAY, T0 + 120_000), T0 + 120_000);
  synced(A, B, T0 + 180_000);
  for (const dev of [A, B]) {
    assert.deepEqual(at(dev.doc).targets.map((t) => [t.id, t.mode]), [[saved.id, 'sum']]);
    assert.equal(at(dev.doc).tlog, undefined);
    assert.equal(T.targetsInfo(at(dev.doc)).items[0].cur, 0);
  }
});

test('두 기기 — 한쪽이 방법을 바꿔도, 다른 쪽이 예전 방법으로 적은 값이 새 방법의 값으로 읽히지 않는다', () => {
  const [phone, pad] = pair();
  // 휴대폰: 체중을 쟀다(69). 태블릿: 그 사이 체중을 '더하기'로 바꿨다
  phone.act((d) => T.readTarget(d, 0, 0, 't1', 69, D2), T0 + 60_000);
  pad.act((d) => H.configCell(d, 0, 0, { ...K.configOf(at(d)), targets: [{ ...WEIGHT, mode: 'sum' }, FAT] }, TODAY, 1), T0 + 120_000);
  synced(phone, pad, T0 + 180_000);
  for (const dev of [phone, pad]) {
    assert.deepEqual(at(dev.doc).targets.map((t) => [t.name, t.mode]), [['체중', 'sum'], ['체지방', 'level']]);
    assert.equal(valuesOf(dev.doc, '체중'), undefined, '잰 값 69가 더한 수 69로 읽히지 않는다');
    assert.equal(T.targetsInfo(at(dev.doc)).items[0].cur, 0);
    assert.deepEqual(valuesOf(dev.doc, '체지방'), { [D1]: 18 });
  }
  // 두 기기가 같은 목표를 같은 방법으로 바꾸면 같은 이름표 — 양쪽에서 더한 수가 한 목표로 모인다
  const [a, b] = pair();
  const toSum = (d) => H.configCell(d, 0, 0, { ...K.configOf(at(d)), targets: [{ ...WEIGHT, mode: 'sum', goal: 100 }, FAT] }, TODAY, 1);
  a.act(toSum, T0 + 60_000);
  b.act(toSum, T0 + 61_000);
  const id = at(a.doc).targets[0].id;
  assert.equal(at(b.doc).targets[0].id, id);
  a.act((d) => T.addTarget(d, 0, 0, id, 3, D2), T0 + 62_000);
  b.act((d) => T.addTarget(d, 0, 0, id, 4, D3), T0 + 63_000);
  synced(a, b, T0 + 180_000);
  for (const dev of [a, b]) assert.deepEqual(at(dev.doc).tlog[id], { [D2]: 3, [D3]: 4 });
});
