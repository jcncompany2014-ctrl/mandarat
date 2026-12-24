// 목표치의 목표들은 칸의 설정 묶음과 따로 맞춘다(src/lib/syncProject.ts — c/<k>/tg).
// 목표를 본 적 없는 기기(1.0, 아직 받지 않은 1.1)가 나중에 그 칸의 설정을 고쳐도 목표와 거기 적은 값이 두 기기에서 사라지지 않는다.
// 칸의 유형은 나중 설정을 따르고, 목표는 유형을 바꿔 둔 칸처럼 쓰이지 않은 채 남는다. 목표를 지우는 길은 칸 비우기 하나다.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../src/lib/targets');
const K = require('../src/lib/kinds');
const H = require('../src/lib/history');
const { blankDoc, migrate } = require('../src/data/defaults');
const { retargetFor, suggestKind, withSuggestion } = require('../src/lib/kindSuggest');
const { cleanSyncMeta } = require('../src/lib/syncMeta');
const { replicaOf } = require('../src/lib/syncMerge');
const { encodeReplica, decodeReplica } = require('../src/lib/syncFile');
const { stampPending, joinRemote } = require('../src/lib/syncEnvelope');

const at = (d) => d.themes[0].actions[0];
const TODAY = '2026-10-01';
const DAYS = ['2026-09-03', '2026-09-10', '2026-09-17', '2026-09-24'];
const TEXT = '체지방 9% 미만 • 근육량 31kg 이상';
const T0 = Date.UTC(2026, 9, 1, 3, 0, 0);
const MIN = 60_000;
const TG = 'c/0-0/tg';

/** 1.0이 저장한 그대로 — 글은 목표 둘인데 쌓기 31kg으로 읽힌 칸 */
function countDoc() {
  const d = blankDoc();
  d.themes[0].actions[0] = { text: TEXT, note: '', done: false, kind: 'count', goal: 31, unit: 'kg', count: 0 };
  return migrate(JSON.parse(JSON.stringify({ ...d, onboarded: true, todayDate: TODAY })));
}
const setCell = (d, fn) => ({ ...d, themes: d.themes.map((th, i) => (i ? th : { ...th, actions: th.actions.map((a, j) => (j ? a : fn(a))) })) });
const config = (patch, wall) => (d) => H.configCell(d, 0, 0, { ...K.configOf(at(d)), ...patch }, TODAY, wall);
/** 시트의 '목표 2개로 나눠 적기' */
const retarget = (wall) => (d) => H.configCell(d, 0, 0, retargetFor(at(d), 'ko', new Date(wall)).cfg, TODAY, wall);
/** 편집 창이 권하는 '바꾸기' — 글에서 읽은 목표로 */
const offer = (wall) => (d) => H.configCell(d, 0, 0, withSuggestion(K.configOf(at(d)), suggestKind(at(d).text, 'ko'), at(d)), TODAY, wall);
/** 목표 줄에서 첫 목표의 수를 고친다 */
const firstGoal = (goal, wall) => (d) => {
  const cfg = K.configOf(at(d));
  return H.configCell(d, 0, 0, { ...cfg, targets: cfg.targets.map((t, i) => (i ? t : { ...t, goal })) }, TODAY, wall);
};
/** 칸 비우기(저장소 clearAction) */
const clear = (wall) => (d) => ({ ...setCell(d, K.clearedAction), todayKeys: d.todayKeys.filter((k) => k !== '0-0'), dayLog: H.archiveCellLog(d.dayLog, '0-0', wall) });
const valueCount = (d) => Object.values(at(d).tlog ?? {}).reduce((n, days) => n + Object.keys(days).length, 0);

// ── 맞추기를 켠 기기 — 저장소가 하는 대로: 고치면 도장을 찍고(stampPending), 파일로 주고받아(encode → decode) 합친다(joinRemote)
class Device {
  constructor(dev, doc) {
    this.meta = cleanSyncMeta({ v: 1, dev, last: '', epoch: '', clock: {}, parts: {}, enabled: true, seen: {} });
    this.doc = doc;
    this.stamped = doc;
  }
  act(fn, wall) {
    this.doc = fn(this.doc);
    this.meta = stampPending(this.stamped, this.doc, this.meta, wall);
    this.stamped = this.doc;
    return this;
  }
  /** edit: 파일에 쓰기 전의 복제본을 고친다(다른 앱이 쓴 파일을 흉내 낼 때) */
  file(wall, edit) {
    const r = { ...replicaOf(this.doc, this.meta), at: wall };
    return decodeReplica(encodeReplica(edit ? edit(r) : r));
  }
  pull(remote, wall) {
    const r = joinRemote(this.doc, this.meta, remote, TODAY, wall);
    if (r.changed) this.doc = this.stamped = r.doc;
    this.meta = r.meta;
    return r.changed;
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
/** 그 경로의 도장을 뺀 시계 — 그 경로를 모르는 앱이 쓴 파일처럼 */
const without = (path) => (r) => ({ ...r, clock: Object.fromEntries(Object.entries(r.clock).filter(([p]) => p !== path)) });

/** 두 기기가 쌓기 칸으로 맞춰져 있다. 휴대폰이 목표 둘로 바꾸고 3주 동안 값을 여덟 번 적었다 — 태블릿은 아직 받지 않았다 */
function start() {
  const phone = new Device('aaaaaaaaaaaaaaaa', countDoc());
  const pad = new Device('bbbbbbbbbbbbbbbb', countDoc());
  phone.act((d) => d, T0);
  synced(phone, pad, T0 + 1000);
  phone.act(retarget(T0 + MIN), T0 + MIN);
  const [fat, muscle] = at(phone.doc).targets.map((t) => t.id);
  DAYS.forEach((day, i) => {
    phone.act((d) => T.readTarget(d, 0, 0, fat, 14 - i, day), T0 + (2 + i) * MIN);
    phone.act((d) => T.readTarget(d, 0, 0, muscle, 28 + i, day), T0 + (2 + i) * MIN + 1000);
  });
  assert.equal(K.configOf(at(phone.doc)).kind, 'target');
  assert.equal(valueCount(phone.doc), 8);
  return { phone, pad, goals: at(phone.doc).targets, values: at(phone.doc).tlog };
}

test('목표를 아직 받지 않은 기기가 나중에 그 칸의 설정을 고쳐도 목표와 적은 값이 두 기기에 남는다', () => {
  const { phone, pad, goals, values } = start();
  // 태블릿: 목표로 바뀐 줄 모르고 쌓기 목표를 31 → 32로(더 나중)
  pad.act(config({ goal: 32 }, T0 + 30 * MIN), T0 + 30 * MIN);
  synced(phone, pad, T0 + 40 * MIN);
  for (const dev of [phone, pad]) {
    const a = at(dev.doc);
    // 유형과 설정은 나중에 고친 쪽 — 목표와 값은 유형을 바꿔 둔 칸처럼 그대로 남는다
    assert.deepEqual([K.configOf(a).kind, a.goal, a.unit], ['count', 32, 'kg']);
    assert.deepEqual(a.targets, goals);
    assert.deepEqual(a.tlog, values);
  }
  assert.deepEqual(phone.doc, pad.doc);
  // 칸을 열어 편집 창이 권하는 '바꾸기'를 누르면(또는 유형을 목표치로 고르면) 적은 값 여덟 개가 그대로 돌아온다
  phone.act(offer(T0 + 50 * MIN), T0 + 50 * MIN);
  synced(phone, pad, T0 + 60 * MIN);
  for (const dev of [phone, pad]) {
    assert.equal(K.configOf(at(dev.doc)).kind, 'target');
    assert.deepEqual(at(dev.doc).targets.map((t) => t.id), goals.map((t) => t.id));
    assert.deepEqual(at(dev.doc).tlog, values);
    assert.deepEqual(T.targetsInfo(at(dev.doc)).items.map((x) => x.cur), [11, 31]);
  }
});

test('1.0 기기(1.1 파일은 받지 않는다)가 고친 설정을 받아도 목표와 값이 남는다', () => {
  const { phone, pad, goals, values } = start();
  pad.act(config({ goal: 32 }, T0 + 30 * MIN), T0 + 30 * MIN);
  // 1.0은 목표들의 경로를 모른다 — 그 파일의 시계에는 c/<k>/tg가 없다. 휴대폰만 받는다
  assert.equal(phone.pull(pad.file(T0 + 40 * MIN, without(TG)), T0 + 40 * MIN), true);
  const a = at(phone.doc);
  assert.deepEqual([K.configOf(a).kind, a.goal], ['count', 32]);
  assert.deepEqual(a.targets, goals);
  assert.deepEqual(a.tlog, values);
  // 휴대폰이 올리는 파일에도 그대로 실린다
  assert.deepEqual(at(phone.file(T0 + 41 * MIN).doc).tlog, values);
});

test('한 기기가 목표를 고치고 다른 기기가 유형을 바꿔도 둘 다 남는다', () => {
  const { phone, pad } = start();
  synced(phone, pad, T0 + 20 * MIN);
  // 휴대폰: 체지방 목표를 9 → 8로. 태블릿(목표를 받은 뒤): 습관으로 바꿨다(더 나중)
  phone.act(firstGoal(8, T0 + 30 * MIN), T0 + 30 * MIN);
  pad.act(config({ kind: 'habit', days: [1, 3, 5] }, T0 + 31 * MIN), T0 + 31 * MIN);
  synced(phone, pad, T0 + 40 * MIN);
  for (const dev of [phone, pad]) {
    assert.equal(K.configOf(at(dev.doc)).kind, 'habit');
    assert.deepEqual(at(dev.doc).targets.map((t) => t.goal), [8, 31]);
    assert.equal(valueCount(dev.doc), 8);
  }
});

test('두 기기가 저마다 목표를 고치면 나중에 고친 목록이 남는다', () => {
  const { phone, pad, values } = start();
  synced(phone, pad, T0 + 20 * MIN);
  phone.act(firstGoal(8, T0 + 30 * MIN), T0 + 30 * MIN);
  pad.act(firstGoal(10, T0 + 31 * MIN), T0 + 31 * MIN);
  synced(phone, pad, T0 + 40 * MIN);
  for (const dev of [phone, pad]) {
    assert.deepEqual([K.configOf(at(dev.doc)).kind, at(dev.doc).targets.map((t) => t.goal)], ['target', [10, 31]]);
    assert.deepEqual(at(dev.doc).tlog, values);
  }
});

test('목표를 고친 것보다 나중에 비운 칸에는 목표가 남지 않는다 — 비우기보다 나중에 고친 목표는 글이 없어 함께 지워진다', () => {
  let { phone, pad } = start();
  synced(phone, pad, T0 + 20 * MIN);
  phone.act(firstGoal(8, T0 + 30 * MIN), T0 + 30 * MIN);
  pad.act(clear(T0 + 31 * MIN), T0 + 31 * MIN);
  synced(phone, pad, T0 + 40 * MIN);
  for (const dev of [phone, pad]) assert.deepEqual(at(dev.doc), { text: '', note: '', done: false });
  // 비우기가 먼저여도 글은 비운 쪽이 나중이라 빈 칸이다 — 목표만 남지 않는다
  ({ phone, pad } = start());
  synced(phone, pad, T0 + 20 * MIN);
  pad.act(clear(T0 + 30 * MIN), T0 + 30 * MIN);
  phone.act(firstGoal(8, T0 + 31 * MIN), T0 + 31 * MIN);
  synced(phone, pad, T0 + 40 * MIN);
  for (const dev of [phone, pad]) assert.deepEqual([at(dev.doc).text, at(dev.doc).targets, at(dev.doc).tlog], ['', undefined, undefined]);
  assert.deepEqual(phone.doc, pad.doc);
});

test('칸을 비우면 다른 기기에서도 목표와 값이 지워진다 — 목표를 받은 기기에서 비워도, 받지 못한 기기에서 비워도', () => {
  // 목표를 받은 태블릿에서 비운다
  let { phone, pad } = start();
  synced(phone, pad, T0 + 20 * MIN);
  assert.equal(valueCount(pad.doc), 8);
  pad.act(clear(T0 + 30 * MIN), T0 + 30 * MIN);
  synced(phone, pad, T0 + 40 * MIN);
  for (const dev of [phone, pad]) assert.deepEqual(at(dev.doc), { text: '', note: '', done: false });

  // 목표를 받지 못한 태블릿에서 비운다 — 태블릿에는 지울 목표가 없어 지운 표시도 없다. 글이 빈 칸의 목표는 받은 기기가 치우고 제 도장을 찍는다
  ({ phone, pad } = start());
  pad.act(clear(T0 + 30 * MIN), T0 + 30 * MIN);
  assert.equal(pad.meta.clock[TG], undefined);
  const before = phone.meta.clock[TG];
  synced(phone, pad, T0 + 40 * MIN);
  for (const dev of [phone, pad]) assert.deepEqual(at(dev.doc), { text: '', note: '', done: false });
  assert.ok(phone.meta.clock[TG] > before, '치운 것에 이 기기 도장을 찍는다');
  assert.equal(pad.meta.clock[TG], phone.meta.clock[TG]);
  // 그 칸에 새로 적은 목표는 예전 값을 이어받지 않는다
  phone.act((d) => setCell(d, (a) => ({ ...a, text: TEXT })), T0 + 50 * MIN);
  phone.act(retarget(T0 + 51 * MIN), T0 + 51 * MIN);
  assert.equal(at(phone.doc).tlog, undefined);
});

test('목표를 받지 못한 기기에서 칸을 비웠다가 되돌리면 다른 기기의 목표와 값이 그대로 남는다. 비우고 다른 실천을 적으면 쓰이지 않은 채 남는다', () => {
  let { phone, pad, goals, values } = start();
  const kept = pad.doc;
  pad.act(clear(T0 + 30 * MIN), T0 + 30 * MIN);
  // '비웠어요 — 되돌리기': 저장소가 비우기 전 문서를 다시 쓴다
  pad.act(() => kept, T0 + 30 * MIN + 3000);
  synced(phone, pad, T0 + 40 * MIN);
  for (const dev of [phone, pad]) {
    assert.deepEqual([at(dev.doc).text, at(dev.doc).targets, at(dev.doc).tlog], [TEXT, goals, values]);
  }
  // 비우고 맞추기 전에 다른 실천을 적었다 — 칸은 그 실천이고, 휴대폰의 목표와 값은 지워지지 않고 쓰이지 않은 채 남는다
  ({ phone, pad, goals, values } = start());
  pad.act(clear(T0 + 30 * MIN), T0 + 30 * MIN);
  pad.act((d) => H.configCell(setCell(d, (a) => ({ ...a, text: '주 3회 운동' })), 0, 0, { kind: 'habit', perWeek: 3 }, TODAY, T0 + 31 * MIN), T0 + 31 * MIN);
  synced(phone, pad, T0 + 40 * MIN);
  for (const dev of [phone, pad]) {
    const a = at(dev.doc);
    assert.deepEqual([a.text, K.configOf(a).kind, a.perWeek, a.targets, a.tlog], ['주 3회 운동', 'habit', 3, goals, values]);
  }
});

test('목표를 설정 묶음에 함께 실어 쓰던 파일(c/<k>/tg의 도장이 없다)도 그대로 읽는다', () => {
  const { phone, pad, goals, values } = start();
  // 휴대폰의 파일을 예전 앱이 쓴 것처럼 — 목표들은 문서에 있고 시계에는 설정 묶음의 도장뿐이다
  const old = phone.file(T0 + 20 * MIN, without(TG));
  assert.equal(old.clock[TG], undefined);
  assert.ok(old.clock['c/0-0/cfg']);
  // 받지 않은 채 설정을 고친 태블릿이 그 파일을 받는다 — 목표와 값이 온다
  pad.act(config({ goal: 32 }, T0 + 30 * MIN), T0 + 30 * MIN);
  assert.equal(pad.pull(old, T0 + 40 * MIN), true);
  assert.deepEqual([K.configOf(at(pad.doc)).kind, at(pad.doc).goal], ['count', 32]);
  assert.deepEqual(at(pad.doc).targets, goals);
  assert.deepEqual(at(pad.doc).tlog, values);
  // 그 뒤에 고친 목표가 예전 파일의 목표를 이긴다
  pad.act(offer(T0 + 50 * MIN), T0 + 50 * MIN);
  pad.act(firstGoal(8, T0 + 51 * MIN), T0 + 51 * MIN);
  pad.pull(old, T0 + 60 * MIN);
  assert.deepEqual(at(pad.doc).targets.map((t) => t.goal), [8, 31]);
  assert.deepEqual(at(pad.doc).tlog, values);
});
