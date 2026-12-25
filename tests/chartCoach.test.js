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
  onCoachChange, resetCoachMemory, setCoachOpen, showCoach,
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
  assert.deepEqual(coachView(doc), { written: 64, blanks: 0, done: 0, mode: 'none', ti: -1, ai: -1, areaWritten: 0 });
});

test('안내의 모습: 8칸 전은 처음 화면, 그 뒤는 접힌 한 줄, 다 쓰면 없다', () => {
  let doc = docWith();
  assert.equal(coachView(doc).mode, 'first');
  doc = writeArea(doc, 0, GUIDE_FILL_TARGET - 1);
  assert.deepEqual(coachView(doc), { written: 7, blanks: 57, done: 0, mode: 'first', ti: 0, ai: 7, areaWritten: 7 });
  doc = write(doc, 0, 7);
  // 접힌 줄의 수 — '빈칸 56개 · (둘째 영역)부터 이어 쓰기'
  assert.deepEqual(coachView(doc), { written: 8, blanks: 56, done: 0, mode: 'fold', ti: 1, ai: 0, areaWritten: 0 });
  // 여러 영역에 흩어 쓴 8칸도 접힌 줄 — 가리키는 곳은 여전히 첫 빈칸
  let spread = docWith();
  for (let ti = 0; ti < 8; ti++) spread = write(spread, ti, 0);
  assert.deepEqual(coachView(spread), { written: 8, blanks: 56, done: 0, mode: 'fold', ti: 0, ai: 1, areaWritten: 1 });
});

test('펼침: 처음 화면은 늘 펴 둔다 — 그 뒤는 접힌 한 줄이 기본, 쓰는 중인 영역(1~7칸)은 펴 둔다', () => {
  assert.equal(coachIsOpen(coachView(docWith()), null), true);
  // 첫 영역을 다 쓴 뒤 — 다음 영역은 아직 한 칸도 없다: 접혀 있다
  let doc = writeArea(docWith(), 0);
  let view = coachView(doc);
  assert.deepEqual([view.ti, view.areaWritten], [1, 0]);
  assert.equal(coachIsOpen(view, null), false);
  // 그 영역에 한 칸씩 쓰는 동안(1~7칸)은 펴 둔다
  for (let ai = 0; ai < 7; ai++) {
    doc = write(doc, 1, ai);
    view = coachView(doc);
    assert.deepEqual([view.ti, view.areaWritten], [1, ai + 1]);
    assert.equal(coachIsOpen(view, null), true, `${ai + 1}칸`);
  }
  // 여덟째 칸 — 안내는 다음 영역(빈 영역)을 가리키고 다시 접힌다
  doc = write(doc, 1, 7);
  view = coachView(doc);
  assert.deepEqual([view.ti, view.areaWritten], [2, 0]);
  assert.equal(coachIsOpen(view, null), false);
  // 다 쓴 표는 무엇을 골랐든 없다
  assert.equal(coachIsOpen({ mode: 'none', ti: -1, areaWritten: 0 }, { ti: -1, open: true }), false);
});

test('펼침: 주인이 여닫은 것은 그 영역을 가리키는 동안만 따른다', () => {
  // 빈 영역을 가리키는 접힌 줄을 눌러 펼쳤다
  let doc = writeArea(docWith(), 0);
  assert.equal(coachIsOpen(coachView(doc), { ti: 1, open: true }), true);
  // 쓰는 중인 영역의 펼친 안내를 접었다 — 한 칸 더 써도 접힌 채
  doc = write(doc, 1, 0);
  assert.equal(coachIsOpen(coachView(doc), { ti: 1, open: false }), false);
  doc = write(doc, 1, 1);
  assert.equal(coachIsOpen(coachView(doc), { ti: 1, open: false }), false);
  // 다른 영역에서 고른 것은 따르지 않는다 — 기본으로(쓰는 중이면 펴고, 빈 영역이면 접는다)
  assert.equal(coachIsOpen(coachView(doc), { ti: 5, open: false }), true);
  doc = writeArea(doc, 1);
  assert.equal(coachView(doc).ti, 2);
  assert.equal(coachIsOpen(coachView(doc), { ti: 1, open: true }), false);
  // 처음 화면은 접을 수 없다
  assert.equal(coachIsOpen(coachView(docWith()), { ti: 0, open: false }), true);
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

test('여닫은 것은 앱이 켜져 있는 동안만 기억하고, 바뀌면 듣는 쪽에 알린다 — 밖에서 부른 것은 따로 알린다', () => {
  resetCoachMemory();
  assert.equal(coachMemory.choice, null);
  const calls = [];
  const off = onCoachChange((show) => { calls.push(show); });
  // 줄을 눌러 펼치고 접는다
  setCoachOpen(2, true);
  assert.deepEqual(coachMemory.choice, { ti: 2, open: true });
  setCoachOpen(2, false);
  assert.deepEqual(coachMemory.choice, { ti: 2, open: false });
  assert.deepEqual(calls, [false, false]);
  // 알림의 '다음 영역 쓰기' — 그 영역에 펼치고, 지도를 보여 달라고 알린다
  showCoach(3);
  assert.deepEqual(coachMemory.choice, { ti: 3, open: true });
  assert.deepEqual(calls, [false, false, true]);
  off();
  showCoach(5);
  assert.equal(calls.length, 3);
  resetCoachMemory();
  assert.equal(coachMemory.choice, null);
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
  assert.match(g, /const coach = useChartCoach\(/);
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

test('화면: 빈칸이 있는 동안 안내가 지도 아래에 남는다 — 접힌 한 줄은 누르면 그 자리에서 펼쳐진다', () => {
  const c = src('src/components/plan/ChartCoach.tsx');
  // 펼침은 lib의 규칙 그대로, 줄을 누르면 그 영역에서 뒤집는다
  assert.match(c, /const open = coachIsOpen\(view, coachMemory\.choice\);/);
  assert.match(c, /const onToggle = \(\) => \{ tap\(\); setCoachOpen\(ti, !open\); \};/);
  // 처음 화면 · 접힌 한 줄 · 없음(64칸을 다 쓴 표) — 다 쓴 표에는 아무것도 그리지 않는다
  assert.match(c, /let body: React\.ReactNode = null;\s+if \(view\.mode === 'first'\) \{[\s\S]*?\} else if \(view\.mode === 'fold'\) \{/);
  // 접힌 줄 — 단추, 펼침 상태를 화면 읽기 · 웹 모두에 알린다
  const line = c.slice(c.indexOf('testID={TID.planCoach}'), c.indexOf('{open && ('));
  assert.match(line, /accessibilityRole="button"/);
  assert.match(line, /accessibilityLabel=\{`\$\{blanks\}\$\{m\.chart\.sep\}\$\{from\}`\}/);
  assert.match(line, /accessibilityState=\{\{ expanded: open \}\}\s+aria-expanded=\{open\}/);
  assert.match(line, /minHeight: FOLD\.row/);
  assert.match(c, /const FOLD = \{ top: 6, row: GEO\.row, glyph: 20, headTop: 8, headBottom: 6, markTop: 5, dotSpace: 2 \} as const;/);
  // 펼친 안내 — 묻는 말(머리) · 오른쪽의 '직접 쓰기'(글) · 권하는 줄 · 채우기 줄. 큰 단추는 처음 화면에만
  const openPart = c.slice(c.indexOf('{open && ('));
  assert.match(openPart, /<TextLink M=\{M\} label=\{m\.chart\.startWrite\} onPress=\{onWrite\} role="button" \/>/);
  assert.match(openPart, /\{picks\}\s+\{fills\}/);
  assert.doesNotMatch(openPart, /<Button/);
  // 만다라트 탭 — 안내는 늘 그리고(다 쓰면 스스로 사라진다), 다음 할 일은 처음 화면이 지난 뒤 그 아래에
  const g = src('src/screens/GridScreen.tsx');
  assert.match(g, /<ChartCoach M=\{M\} coach=\{coach\} \/>\s+\{!start && <NextStepRow M=\{M\} coach=\{coach\.view\.mode !== 'none'\} \/>\}/);
  // 안내가 있는 동안 '빈칸 n · …부터 채우기' 줄은 겹치니 그리지 않는다
  assert.match(g, /if \(!step \|\| \(coach && step\.kind === 'empty'\)\) return null;/);
  // 펼친 동안 가리키는 칸에 먹 테두리, 접으면 없다
  assert.match(g, /const startTi = coach\.open \? coach\.view\.ti : -1;\s+const startAi = coach\.open \? coach\.view\.ai : -1;/);
  // 밖에서 안내를 부르면(알림의 '다음 영역 쓰기') 크게 보던 블록을 접고 지도로
  assert.match(g, /const coach = useChartCoach\(\(\) => \{\s+scrollTop\(\);\s+gridMemory\.focus = null;\s+slide\.setValue\(0\);\s+setFocus\(null\);\s+\}\);/);
});

test("화면: 지도 위 줄은 64칸을 다 쓸 때까지 '쓴 칸', 달성한 칸이 생기면 함께 — 아래 한 줄은 다 쓴 뒤에만", () => {
  const f = src('src/screens/FullGrid.tsx');
  assert.match(f, /const folio = chartFolio\(chartCounts\(\{ themes \}\)\);\s+const writing = folio\.kind === 'written';/);
  assert.match(f, /const doneToo = writing && folio\.done > 0;/);
  assert.match(f, /\{writing \? m\.chart\.writtenFolio : m\.chart\.done\}/);
  assert.match(f, /\{writing \? `\$\{n\}\/64` : m\.chart\.of64\(\{ n \}\)\}/);
  assert.match(f, /\{doneToo && \([\s\S]*?m\.chart\.folioCells\(\{ n: folio\.done \}\)/);
  // 아래 한 줄: 안내는 다 쓴 뒤에만, 보기 바꾸기(onView)는 빈칸이 있어도 — 줄은 둘 중 하나라도 있으면 그린다
  assert.match(f, /\{\(!writing \|\| onView\) && \(\s+<View\s+style=\{\{\s+minHeight: SHEET\.line, marginTop: SHEET\.mapBottom, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center',/);
  assert.match(f, /\{!writing && <Text style=\{\[ROLE\.note, \{ color: M\.print, flexShrink: 1 \}\]\}>\{m\.chart\.mapNote\}<\/Text>\}/);
  // 처음 화면인지는 이제 지도가 묻지 않는다
  assert.doesNotMatch(f, /start \?|start: boolean|!start\b|, start,/);
  assert.doesNotMatch(src('src/screens/GridScreen.tsx'), /start=\{start\}/);
});

test('말: 접힌 줄 · 지도 위 줄 — 세 언어', () => {
  const { msg } = require('../src/i18n');
  const ko = msg('ko').chart;
  assert.equal(`${ko.coachBlanks({ n: 56 })}${msg('ko').core.dot}${ko.coachFrom({ area: '커리어' })}`, '빈칸 56개 · 커리어부터 이어 쓰기');
  assert.equal(`${ko.writtenFolio} 40/64 · ${ko.done} ${ko.folioCells({ n: 6 })}`, '쓴 칸 40/64 · 달성 6칸');
  assert.equal(`${ko.writtenOf64Say({ n: 40 })}${ko.sep}${ko.folioDoneSay({ n: 6 })}`, '64칸 중 40칸 썼어요, 6칸 달성');
  const ja = msg('ja').chart;
  assert.equal(`${ja.coachBlanks({ n: 56 })}${msg('ja').core.dot}${ja.coachFrom({ area: '仕事' })}`, '空きマス56・仕事から続けて書く');
  assert.equal(ja.folioCells({ n: 6 }), '6マス');
  const en = msg('en').chart;
  assert.equal(`${en.coachBlanks({ n: 56 })}${msg('en').core.dot}${en.coachFrom({ area: 'Career' })}`, '56 empty · continue with Career');
  assert.equal(`${en.writtenOf64Say({ n: 40 })}${en.sep}${en.folioDoneSay({ n: 6 })}`, '40 of 64 squares written, 6 achieved');
  for (const l of ['ko', 'ja', 'en']) {
    for (const k of ['coachOpenHint', 'coachCloseHint']) assert.ok(msg(l).chart[k], `${l}.${k}`);
  }
});

test("화면: '남은 빈칸 모두 채우기'는 먼저 보여 주는 시트를 열 뿐 — 시트의 단추를 눌러야 usePlanFill로 한 번에 적는다", () => {
  const c = src('src/components/plan/ChartCoach.tsx');
  // 표에 채울 칸이 있을 때만(lib coachOffer — 여덟 칸부터), 누르면 시트만 연다
  assert.match(c, /\{offer\.all\.length > 0 && \(\s+<Pressable\s+ref=\{allRef\}\s+onPress=\{onFillAll\}\s+testID=\{TID\.planFillAll\}/);
  assert.match(c, /const onFillAll = \(\) => \{ tap\(\); setSheet\(true\); \};/);
  assert.match(c, /accessibilityLabel=\{m\.chart\.fillAll\}\s+\{\.\.\.a11yLangProp\(\)\}\s+accessibilityHint=\{m\.chart\.fillAllHint\}/);
  assert.match(c, /minHeight: FILL\.h/);
  assert.match(c, /const FILL = \{ h: 44, gap: 16, chevron: 16 \} as const;/);
  // 시트는 안내의 모습과 따로, 늘 같은 자리 — 채운 뒤 안내가 바뀌어도 새 시트가 다시 뜨지 않는다
  assert.match(c, /return \(\s+<>\s+\{body\}[\s\S]*?\{sheet && <ChartFillSheet M=\{M\} onClose=\{\(\) => setSheet\(false\)\} returnFocusRef=\{allRef\} \/>\}\s+<\/>\s+\);/);

  const sh = src('src/components/plan/ChartFillSheet.tsx');
  // 시트를 연 때의 표로 한 번만 고른다(적은 뒤 내려가는 동안 줄이 바뀌지 않게)
  assert.match(sh, /const \[plan\] = useState<Plan>\(\(\) => \{\s+const doc = getDoc\(\);\s+const cells = fillChartPlan\(doc\);\s+return \{ doc, cells, preview: fillPreview\(doc, cells\) \};\s+\}\);/);
  assert.match(sh, /<Sheet\s+M=\{M\}\s+onClose=\{onClose\}\s+maxHeightPct=\{0\.88\}\s+ownClose\s+pad\s+returnFocusRef=\{returnFocusRef\}\s+footer=\{<Confirm M=\{M\} cells=\{cells\} \/>\}/);
  assert.match(sh, /<SheetHead M=\{M\} title=\{m\.chart\.fillAll\} body=\{m\.chart\.fillSheetBody\(\{ n: preview\.total \}\)\} \/>/);
  // 영역 줄 — 영역 표시 · 이름 · 몇 칸 · 먼저 적을 두 줄, 한 덩어리로 읽는다
  assert.match(sh, /preview\.rows\.map\(\(r, i\) => \(\s+<AreaLines key=\{r\.ti\} M=\{M\} row=\{r\} name=\{areaTitle\(doc, r\.ti\)\} divider=\{i > 0\} \/>/);
  assert.match(sh, /accessibilityLabel=\{m\.chart\.fillSheetAreaSay\(\{ area: name, n: row\.count, text: said \}\)\}/);
  assert.match(sh, /<DyeMark M=\{M\} area=\{row\.ti\} \/>/);
  // 권할 것이 없는 영역은 따로
  assert.match(sh, /\{preview\.own\.length > 0 && <OwnAreas /);
  assert.match(sh, /<Section M=\{M\} label=\{m\.chart\.fillOwn\} tone="label" \/>/);
  // 바닥 단추 — 적고 나서 시트를 내린다
  assert.match(sh, /testID=\{TID\.planFillConfirm\}\s+M=\{M\}\s+label=\{m\.chart\.fillConfirm\(\{ n: cells\.length \}\)\}/);
  assert.match(sh, /const fill = usePlanFill\(\);/);
  assert.match(sh, /fill\(cells\);\s+dismiss\(true\);/);
  assert.doesNotMatch(sh, /fillCells|setActionText|setActionConfig|kindSuggest/);
});

test('말: 표 채우기 — 세 언어, 채우기는 권하는 말에만 · 결과는 적었어요', () => {
  const { msg } = require('../src/i18n');
  const ko = msg('ko').chart;
  assert.equal(ko.fillAll, '남은 빈칸 모두 채우기');
  assert.equal(ko.fillConfirm({ n: 48 }), '빈칸 48개 채우기');
  assert.equal(ko.fillOwn, '직접 쓸 영역');
  assert.equal(ko.fillSheetCells({ n: 7 }), '7칸');
  assert.equal(ko.fillSheetMore({ n: 5 }), '외 5개');
  assert.equal(ko.fillSheetAreaSay({ area: '커리어', n: 7, text: '이력서 갱신, 사이드 프로젝트, 외 5개' }), '커리어, 7칸, 이력서 갱신, 사이드 프로젝트, 외 5개');
  assert.match(ko.fillSheetBody({ n: 48 }), /^권하는 실천을 빈칸 48개에 적어요\./);
  assert.equal(msg('ja').chart.fillConfirm({ n: 48 }), '空きの48マスを埋める');
  assert.match(msg('ja').chart.fillSheetBody({ n: 48 }), /^おすすめの行動を、空きの48マスに書きます。/);
  assert.equal(msg('en').chart.fillConfirm({ n: 1 }), 'Fill 1 empty square');
  assert.equal(msg('en').chart.fillSheetCells({ n: 8 }), '8 squares');
  assert.match(msg('en').chart.fillSheetBody({ n: 48 }), /^Writes suggested actions in 48 empty squares\./);
  // 예상을 부르는 이름 — 권하는 실천 · おすすめの行動 · suggested actions. 기계가 골랐다는 말은 하지 않는다
  for (const l of ['ko', 'ja', 'en']) {
    const c = msg(l).chart;
    const all = [c.fillAll, c.fillAllHint, c.fillOwn, c.fillSheetBody({ n: 9 }), c.fillConfirm({ n: 9 }), c.fillArea({ n: 9 }), c.fillAreaSay({ area: 'A', n: 9 })].join(' ');
    assert.doesNotMatch(all, /AI|추천 알고리즘|자동|smart|Smart|自動|スマート|!|！|채웠/, l);
  }
});
