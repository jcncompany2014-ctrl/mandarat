// 만다라트 탭의 쓰기 안내(src/lib/chartCoach.ts · src/components/plan/ChartCoach.tsx) — 64칸을 다 쓸 때까지 다음 빈칸을 가리킨다.
// 앞쪽은 셈과 고르기(어느 칸을 가리키는지 · 접힌 줄의 수 · 미리 보기의 줄), 뒤쪽은 화면이 그 규칙을 그대로 쓰는지.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { blankDoc } = require('../src/data/defaults');
const { fillAreaPlan, fillChartPlan, fillPlanCells, planFor, planKey } = require('../src/lib/plan');
const {
  CHART_CELLS, COACH_PICKS, FILL_ALL_MIN, FILL_AREA_MIN, PREVIEW_LINES,
  chartCounts, chartFolio, coachIsOpen, coachMemory, coachOffer, coachTarget, coachView, fillPreview,
  onCoachChange, resetCoachMemory, setCoachOpen,
} = require('../src/lib/chartCoach');
const { GUIDE_FILL_TARGET } = require('../src/lib/pick');

const ROOT = path.join(__dirname, '..');
const src = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const TODAY = new Date(2026, 9, 14, 9, 30); // 2026-10-14 수요일
const DAY = '2026-10-14';
/** 이름을 모르는 영역(권할 것이 없다) */
const OWN = 'ㅁㄴㅇㄹ';

/** 영역 이름을 정한 빈 표 — 적지 않은 영역은 이름을 모르는 영역 */
function docWith(titles = []) {
  const d = blankDoc();
  return { ...d, themes: d.themes.map((t, i) => ({ ...t, title: titles[i] ?? OWN })) };
}
const edit = (doc, ti, ai, patch) => ({
  ...doc,
  themes: doc.themes.map((t, i) => (i === ti ? { ...t, actions: t.actions.map((a, j) => (j === ai ? { ...a, ...patch } : a)) } : t)),
});
const write = (doc, ti, ai, text = `글 ${ti}-${ai}`) => edit(doc, ti, ai, { text });
/** 영역 ti의 앞 n칸을 쓴다 */
const writeArea = (doc, ti, n = 8) => Array.from({ length: n }).reduce((d, _, ai) => write(d, ti, ai), doc);
const fill = (doc, cells) => fillPlanCells(doc, cells, DAY, TODAY.getTime());

// ── 셈 ───────────────────────────────────────────────────────────────────────

test('쓴 칸 · 빈칸 · 달성한 칸을 센다 — 띄어쓰기만 있는 칸은 빈칸', () => {
  let doc = docWith();
  assert.deepEqual(chartCounts(doc), { written: 0, blanks: CHART_CELLS, done: 0 });
  doc = writeArea(doc, 0);
  doc = write(doc, 1, 2, '   ');
  doc = edit(doc, 0, 3, { done: true });
  assert.deepEqual(chartCounts(doc), { written: 8, blanks: 56, done: 1 });
});

test("지도 위 줄: 빈칸이 있는 동안은 '쓴 칸', 64칸을 다 쓰면 '달성'", () => {
  assert.deepEqual(chartFolio({ written: 8, blanks: 56, done: 0 }), { kind: 'written', written: 8, done: 0 });
  assert.deepEqual(chartFolio({ written: 40, blanks: 24, done: 6 }), { kind: 'written', written: 40, done: 6 });
  assert.deepEqual(chartFolio({ written: 63, blanks: 1, done: 30 }), { kind: 'written', written: 63, done: 30 });
  assert.deepEqual(chartFolio({ written: 64, blanks: 0, done: 24 }), { kind: 'done', done: 24 });
});

// ── 가리키는 칸 ───────────────────────────────────────────────────────────────

test('안내는 빈칸이 있는 첫 영역의 첫 빈칸을 가리킨다', () => {
  let doc = docWith();
  assert.deepEqual(coachTarget(doc), { ti: 0, ai: 0 });
  doc = write(doc, 0, 0);
  assert.deepEqual(coachTarget(doc), { ti: 0, ai: 1 });
  // 가운데를 건너뛰고 쓴 칸 — 앞의 빈칸부터
  doc = write(doc, 0, 4);
  assert.deepEqual(coachTarget(doc), { ti: 0, ai: 1 });
  // 첫 영역을 다 쓰면 다음 영역으로
  doc = writeArea(doc, 0);
  assert.deepEqual(coachTarget(doc), { ti: 1, ai: 0 });
  // 뒤 영역을 먼저 써도 앞 영역의 빈칸을 가리킨다
  doc = writeArea(doc, 3);
  assert.deepEqual(coachTarget(doc), { ti: 1, ai: 0 });
  // 지운 칸이 생기면 그 칸으로 돌아간다
  doc = write(doc, 0, 5, '');
  assert.deepEqual(coachTarget(doc), { ti: 0, ai: 5 });
});

test('64칸을 다 쓰면 가리킬 칸이 없다', () => {
  let doc = docWith();
  for (let ti = 0; ti < 8; ti++) doc = writeArea(doc, ti);
  assert.equal(coachTarget(doc), null);
  assert.deepEqual(coachView(doc), { written: 64, blanks: 0, done: 0, mode: 'none', ti: -1, ai: -1 });
});

test('안내의 모습: 8칸 전은 처음 화면, 그 뒤는 접힌 한 줄, 다 쓰면 없다', () => {
  let doc = docWith();
  assert.equal(coachView(doc).mode, 'first');
  doc = writeArea(doc, 0, GUIDE_FILL_TARGET - 1);
  assert.deepEqual(coachView(doc), { written: 7, blanks: 57, done: 0, mode: 'first', ti: 0, ai: 7 });
  doc = write(doc, 0, 7);
  // 접힌 줄의 수 — '빈칸 56개 · (둘째 영역)부터 이어 쓰기'
  assert.deepEqual(coachView(doc), { written: 8, blanks: 56, done: 0, mode: 'fold', ti: 1, ai: 0 });
  // 여러 영역에 흩어 쓴 8칸도 접힌 줄 — 가리키는 곳은 여전히 첫 빈칸
  let spread = docWith();
  for (let ti = 0; ti < 8; ti++) spread = write(spread, ti, 0);
  assert.deepEqual(coachView(spread), { written: 8, blanks: 56, done: 0, mode: 'fold', ti: 0, ai: 1 });
});

test('펼침: 처음 화면은 늘, 그 뒤는 펼쳐 둔 영역을 가리키는 동안만 — 그 영역을 다 쓰면 저절로 접힌다', () => {
  let doc = writeArea(docWith(), 0);
  let view = coachView(doc);
  assert.equal(coachIsOpen(coachView(docWith()), null), true);
  assert.equal(coachIsOpen(view, null), false);
  assert.equal(coachIsOpen(view, 1), true);
  // 한 칸씩 쓰는 동안(1~7칸) 그대로 펼쳐 있다
  for (let ai = 0; ai < 7; ai++) {
    doc = write(doc, 1, ai);
    view = coachView(doc);
    assert.equal(view.ti, 1);
    assert.equal(coachIsOpen(view, 1), true, `${ai + 1}칸`);
  }
  // 여덟째 칸 — 안내는 다음 영역을 가리키고, 펼쳐 둔 영역이 아니라 접힌다
  doc = write(doc, 1, 7);
  view = coachView(doc);
  assert.equal(view.ti, 2);
  assert.equal(coachIsOpen(view, 1), false);
  // 다 쓴 표는 무엇을 펼쳐 두었든 없다
  assert.equal(coachIsOpen({ mode: 'none', ti: -1 }, -1), false);
});

// ── 권하는 것 ─────────────────────────────────────────────────────────────────

test('권하는 실천은 그 영역의 예상에서 앞의 세 줄 — 글과 유형 설정이 함께 온다', () => {
  const doc = docWith(['달리기']);
  const offer = coachOffer(doc, 0, 'ko', TODAY);
  assert.equal(offer.picks.length, COACH_PICKS);
  assert.deepEqual(offer.picks, planFor(doc, 0, 'ko', TODAY).slice(0, 3));
  assert.deepEqual(offer.picks[0], { id: 'run.run3', text: '주 3회 30분 달리기', config: { kind: 'habit', perWeek: 3 } });
  // 적은 글은 빠지고 다음 것이 올라온다
  const next = fill(doc, [{ ...offer.picks[0], ti: 0, ai: 0 }]);
  const after = coachOffer(next, 0, 'ko', TODAY).picks.map((s) => s.id);
  assert.ok(!after.includes('run.run3'));
  assert.deepEqual(after.slice(0, 2), offer.picks.slice(1).map((s) => s.id));
});

test('이름을 모르는 영역에는 아무것도 권하지 않는다 — 묻는 말과 직접 쓰기만 남는다', () => {
  const offer = coachOffer(docWith(), 0, 'ko', TODAY);
  assert.deepEqual(offer, { picks: [], area: [], all: [] });
});

test("'빈칸 n개 한 번에 채우기'는 두 칸부터 — 그 영역의 빈칸에만", () => {
  let doc = docWith(['달리기']);
  let offer = coachOffer(doc, 0, 'ko', TODAY);
  assert.equal(offer.area.length, 8);
  assert.deepEqual(offer.area, fillAreaPlan(doc, 0, 'ko', TODAY));
  assert.ok(offer.area.every((c) => c.ti === 0));
  // 여섯 칸을 쓰면 빈칸 둘 — 아직 권한다
  doc = writeArea(doc, 0, 6);
  offer = coachOffer(doc, 0, 'ko', TODAY);
  assert.deepEqual(offer.area.map((c) => c.ai), [6, 7]);
  assert.equal(offer.area.length, FILL_AREA_MIN);
  // 빈칸이 하나면 권하지 않는다(권하는 줄 하나를 누르는 것과 같다)
  doc = write(doc, 0, 6);
  offer = coachOffer(doc, 0, 'ko', TODAY);
  assert.deepEqual(offer.area, []);
  assert.ok(offer.picks.length > 0);
});

test("'남은 빈칸 모두 채우기'는 여덟 칸부터, 이 영역을 채우는 것보다 많을 때만", () => {
  // 달리기 영역 하나 — 채울 칸은 여덟이지만 '이 영역 채우기'와 같다
  const one = docWith(['달리기']);
  assert.equal(fillChartPlan(one, 'ko', TODAY).length, 8);
  assert.deepEqual(coachOffer(one, 0, 'ko', TODAY).all, []);
  // 같은 무리의 영역이 둘 — 여덟 + 남은 둘
  const two = docWith(['달리기', '러닝']);
  const offer = coachOffer(two, 0, 'ko', TODAY);
  assert.equal(offer.all.length, 10);
  assert.ok(offer.all.length >= FILL_ALL_MIN);
  assert.deepEqual(offer.all, fillChartPlan(two, 'ko', TODAY));
  // 같은 글을 두 번 넣지 않는다
  assert.equal(new Set(offer.all.map((c) => planKey(c.text))).size, offer.all.length);
  // 채울 칸이 여덟이 안 되면 권하지 않는다
  const few = writeArea(writeArea(two, 0, 4), 1, 5);
  assert.equal(fillChartPlan(few, 'ko', TODAY).length, FILL_ALL_MIN - 1);
  assert.deepEqual(coachOffer(few, 0, 'ko', TODAY).all, []);
  // 가리키는 영역이 이름을 모르는 영역이어도 표의 다른 영역에 채울 것이 있으면 권한다
  const mixed = docWith([OWN, '달리기', '러닝']);
  const m = coachOffer(mixed, 0, 'ko', TODAY);
  assert.deepEqual([m.picks.length, m.area.length, m.all.length], [0, 0, 10]);
});

// ── 미리 보기 ────────────────────────────────────────────────────────────────

test('미리 보기: 영역마다 몇 칸 · 먼저 적을 두 줄, 적을 것이 없는 영역은 직접 쓸 영역', () => {
  let doc = docWith(['달리기', OWN, '러닝']);
  // 넷째 영역은 다 썼다 — 직접 쓸 영역에도 들지 않는다
  doc = writeArea(doc, 3);
  const cells = fillChartPlan(doc, 'ko', TODAY);
  const p = fillPreview(doc, cells);
  assert.equal(p.total, 10);
  assert.deepEqual(p.rows.map((r) => [r.ti, r.count, r.more]), [[0, 8, 6], [2, 2, 0]]);
  assert.deepEqual(p.rows[0].lines, cells.filter((c) => c.ti === 0).slice(0, PREVIEW_LINES).map((c) => c.text));
  assert.deepEqual(p.rows[0].lines, ['주 3회 30분 달리기', '발에 맞는 러닝화 고르기']);
  assert.equal(p.rows[1].lines.length, 2);
  assert.deepEqual(p.own, [1, 4, 5, 6, 7]);
  // 줄의 수를 더하면 적을 칸의 수
  assert.equal(p.rows.reduce((s, r) => s + r.count, 0), p.total);
});

test('미리 보기대로 적힌다 — 한 번에 적고, 그 사이에 쓴 칸은 덮지 않는다', () => {
  const doc = docWith(['달리기', '러닝']);
  const cells = fillChartPlan(doc, 'ko', TODAY);
  const p = fillPreview(doc, cells);
  const next = fill(doc, cells);
  assert.equal(chartCounts(next).written, p.total);
  for (const r of p.rows) {
    const texts = next.themes[r.ti].actions.map((a) => a.text).filter(Boolean);
    assert.equal(texts.length, r.count);
    assert.deepEqual(texts.slice(0, r.lines.length), r.lines);
  }
  // 채운 뒤에는 더 채울 것이 없다 — 남은 영역은 직접 쓸 영역
  const after = fillPreview(next, fillChartPlan(next, 'ko', TODAY));
  assert.deepEqual(after.rows, []);
  assert.deepEqual(after.own, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(after.total, 0);
});

test('미리 보기: 적을 것이 하나뿐인 영역은 한 줄, 더 있는 수는 0', () => {
  const doc = docWith(['달리기']);
  const cells = fillAreaPlan(doc, 0, 'ko', TODAY).slice(0, 1);
  assert.deepEqual(fillPreview(doc, cells).rows, [{ ti: 0, count: 1, lines: [cells[0].text], more: 0 }]);
});

// ── 펼쳐 둔 영역의 기억 ───────────────────────────────────────────────────────

test('펼쳐 둔 영역은 앱이 켜져 있는 동안만 기억하고, 바뀌면 듣는 쪽에 알린다', () => {
  resetCoachMemory();
  assert.equal(coachMemory.openTi, null);
  let calls = 0;
  const off = onCoachChange(() => { calls++; });
  setCoachOpen(2);
  assert.equal(coachMemory.openTi, 2);
  assert.equal(calls, 1);
  setCoachOpen(null);
  assert.equal(coachMemory.openTi, null);
  assert.equal(calls, 2);
  off();
  setCoachOpen(5);
  assert.equal(calls, 2);
  resetCoachMemory();
  assert.equal(coachMemory.openTi, null);
});

// ── 화면 ─────────────────────────────────────────────────────────────────────

test('화면: 권하는 줄은 예상에서 오고, 누르면 usePlanFill로 글과 설정을 함께 적는다', () => {
  const c = src('src/components/plan/ChartCoach.tsx');
  assert.match(c, /const fill = usePlanFill\(\);/);
  assert.match(c, /coachOffer\(doc, ti\)/);
  assert.match(c, /const onPick = \(s: PlanSuggestion\) => \{ tap\(\); fill\(\[\{ \.\.\.s, ti, ai \}\]\); \};/);
  assert.match(c, /testID=\{TID\.planRow\(i\)\}/);
  assert.match(c, /accessibilityLabel=\{m\.chart\.suggestSay\(\{ text: s\.text, n: ai \+ 1 \}\)\}/);
  // 직접 쓰기는 그 칸의 편집 창(차례로 쓰기)
  assert.match(c, /openEditor\(\{ kind: 'action', ti, ai, seq: true \}\)/);
  // 예상한 설정을 그대로 적는다 — 글에서 유형을 다시 짐작하지 않고, 범용 예시도 쓰지 않는다
  assert.doesNotMatch(c, /kindSuggest|pickedConfig|suggestKind|suggestActions|exampleGroup|setActionText|setActionConfig|fillCells/);
  const g = src('src/screens/GridScreen.tsx');
  assert.match(g, /const coach = useChartCoach\(\);/);
  assert.match(g, /<ChartCoach M=\{M\} coach=\{coach\} \/>/);
  assert.doesNotMatch(g, /kindSuggest|pickedConfig|suggestActions|exampleGroup|setActionText|setActionConfig/);
});

test("화면: '빈칸 n개 한 번에 채우기'는 그 영역의 남은 빈칸을 usePlanFill로 — 채울 것이 있을 때만 그린다", () => {
  const c = src('src/components/plan/ChartCoach.tsx');
  assert.match(c, /const onFillArea = \(\) => \{ if \(offer\) \{ tap\(\); fill\(offer\.area\); \} \};/);
  assert.match(c, /offer\.area\.length > 0/);
  assert.match(c, /testID=\{TID\.planFillArea\}\s+M=\{M\}\s+label=\{m\.chart\.fillArea\(\{ n: offer\.area\.length \}\)\}\s+onPress=\{onFillArea\}/);
  assert.match(c, /accessibilityLabel=\{m\.chart\.fillAreaSay\(\{ area, n: offer\.area\.length \}\)\}/);
  const { msg } = require('../src/i18n');
  assert.equal(msg('ko').chart.fillArea({ n: 7 }), '빈칸 7개 한 번에 채우기');
  assert.equal(msg('ko').chart.fillAreaSay({ area: '달리기', n: 7 }), '달리기의 빈칸 7개를 권하는 실천으로 한 번에 채우기');
  assert.equal(msg('ja').chart.fillArea({ n: 7 }), '空きの7マスをまとめて埋める');
  assert.equal(msg('en').chart.fillArea({ n: 2 }), 'Fill 2 empty squares at once');
  // 알림은 적은 수를 말한다('채웠어요'는 달성과 헷갈려 쓰지 않는다)
  assert.equal(msg('ko').chart.planFilled({ n: 7 }), '빈칸 7개에 실천을 적었어요');
});
