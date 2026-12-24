// 영역 화면과 칸 편집 창이 내놓는 권하는 실천(src/lib/planArea.ts · src/components/plan/PlanArea.tsx).
// 앞쪽은 순수 도우미(줄의 정보 한 줄 · 구역에 보일 줄 · 편집 창의 고르기 줄과 설정), 뒤쪽은 화면이 지키는 것.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { blankDoc } = require('../src/data/defaults');
const { GROUPS } = require('../src/data/plan');
const { msg } = require('../src/i18n');
const { fillAreaPlan, fillPlanCells, groupName, planFor } = require('../src/lib/plan');
const { PLAN_FILL_MIN, PLAN_ROWS, areaPlan, offersFill, planHelp, planMeta, planPick, planRows, withPlanConfig } = require('../src/lib/planArea');
const { applyConfig, configOf, sameConfig } = require('../src/lib/kinds');
const { suggestKind, withSuggestion } = require('../src/lib/kindSuggest');
const { textProblems } = require('./i18nLint');

const LANGS = ['ko', 'ja', 'en'];
const TODAY = new Date(2026, 9, 14, 9, 30); // 2026-10-14 수요일
const DAY = '2026-10-14';
const src = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

/** 첫 영역의 이름만 정한 빈 표 */
function docWith(title) {
  const d = blankDoc();
  return { ...d, themes: d.themes.map((t, i) => (i === 0 ? { ...t, title } : t)) };
}
const write = (doc, ti, ai, text) => ({
  ...doc,
  themes: doc.themes.map((t, i) => (i === ti ? { ...t, actions: t.actions.map((a, j) => (j === ai ? { ...a, text } : a)) } : t)),
});
const RUN = () => docWith('달리기');

// ── 줄의 정보 한 줄 ───────────────────────────────────────────────────────────

test('planMeta(ko): 그 칸이 무엇이 되는지 — 유형 제안의 이름 그대로, 한 번은 마감 날짜까지', () => {
  const at = (c) => planMeta(c, 'ko', TODAY);
  assert.equal(at({ kind: 'habit', perWeek: 3 }), '주 3회 습관');
  assert.equal(at({ kind: 'habit', days: [6] }), '토요일 습관');
  assert.equal(at({ kind: 'habit', days: [0, 1, 2, 3, 4, 5, 6] }), '매일 습관');
  assert.equal(at({ kind: 'habit', days: [1, 2, 3, 4, 5] }), '평일 습관');
  assert.equal(at({ kind: 'habit', days: [1, 3, 5] }), '월·수·금 습관');
  assert.equal(at({ kind: 'count', goal: 12, count: 0, unit: '권' }), '12권 쌓기');
  assert.equal(at({ kind: 'count', goal: 300, count: 0, unit: 'km', step: 5 }), '300km 쌓기');
  assert.equal(at({ kind: 'count', goal: 1000, count: 0, unit: '만 원' }), '1,000만 원 쌓기');
  assert.equal(at({ kind: 'mind' }), '마음가짐');
  assert.equal(at({ kind: 'once' }), '한 번');
  assert.equal(at({ kind: 'once', due: '2026-11-13' }), '한 번 · 11월 13일까지');
  // 해가 다르면 해까지
  assert.equal(at({ kind: 'once', due: '2027-10-14' }), '한 번 · 2027년 10월 14일까지');
  // 꼴이 아닌 마감은 없는 것으로
  assert.equal(at({ kind: 'once', due: 'soon' }), '한 번');
});

test('planMeta: 요일이 비어 있으면 주 N회, 요일이 있으면 요일, 일정이 없으면 매일', () => {
  assert.equal(planMeta({ kind: 'habit', days: [], perWeek: 4 }, 'ko', TODAY), '주 4회 습관');
  // 요일이 있으면 요일이 먼저다(주 N회 값이 남아 있어도)
  assert.equal(planMeta({ kind: 'habit', days: [2, 4], perWeek: 3 }, 'ko', TODAY), '화·목 습관');
  // 일정이 없는 습관은 매일
  assert.equal(planMeta({ kind: 'habit' }, 'ko', TODAY), '매일 습관');
});

test('planMeta(ja · en): 같은 낱말장 — 영어는 줄 머리를 대문자로', () => {
  const ja = (c) => planMeta(c, 'ja', TODAY);
  assert.equal(ja({ kind: 'habit', perWeek: 3 }), '週3回の習慣');
  assert.equal(ja({ kind: 'habit', days: [6] }), '土曜日の習慣');
  assert.equal(ja({ kind: 'count', goal: 300, count: 0, unit: 'km' }), '300kmの積み上げ');
  assert.equal(ja({ kind: 'mind' }), '心がけ');
  assert.equal(ja({ kind: 'once' }), '単発');
  assert.equal(ja({ kind: 'once', due: '2026-10-21' }), '単発・10月21日まで');
  assert.equal(ja({ kind: 'once', due: '2027-10-14' }), '単発・2027年10月14日まで');
  const en = (c) => planMeta(c, 'en', TODAY);
  assert.equal(en({ kind: 'habit', perWeek: 3 }), 'A habit, 3 times a week');
  assert.equal(en({ kind: 'habit', perWeek: 1 }), 'A weekly habit');
  assert.equal(en({ kind: 'habit', days: [6] }), 'A Saturday habit');
  assert.equal(en({ kind: 'habit', days: [0, 1, 2, 3, 4, 5, 6] }), 'A daily habit');
  assert.equal(en({ kind: 'count', goal: 300, count: 0, unit: 'km' }), 'A count to 300 km');
  assert.equal(en({ kind: 'mind' }), 'A mindset');
  assert.equal(en({ kind: 'once' }), 'Once');
  assert.equal(en({ kind: 'once', due: '2026-10-21' }), 'Once · by Oct 21');
  assert.equal(en({ kind: 'once', due: '2027-10-14' }), 'Once · by Oct 14, 2027');
});

test('planMeta는 둘째 낱말장을 만들지 않는다 — kinds.suggest*(권하는 글을 적은 뒤의 말)와 같은 이름', () => {
  for (const l of ['ko', 'ja']) {
    const k = msg(l).kinds;
    assert.equal(planMeta({ kind: 'habit', perWeek: 2 }, l, TODAY), k.suggestPerWeek({ n: 2 }), l);
    assert.equal(planMeta({ kind: 'habit', days: [0, 6] }, l, TODAY), k.suggestDays({ dows: [0, 6] }), l);
    assert.equal(planMeta({ kind: 'count', goal: 50, count: 0, unit: 'km' }, l, TODAY), k.suggestCount({ n: 50, unit: 'km' }), l);
    assert.equal(planMeta({ kind: 'mind' }, l, TODAY), k.suggestMind, l);
    assert.equal(planMeta({ kind: 'once' }, l, TODAY), k.labelOnce, l);
  }
  const k = msg('en').kinds;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  assert.equal(planMeta({ kind: 'habit', perWeek: 2 }, 'en', TODAY), cap(k.suggestPerWeek({ n: 2 })));
  assert.equal(planMeta({ kind: 'count', goal: 50, count: 0, unit: 'km' }, 'en', TODAY), cap(k.suggestCount({ n: 50, unit: 'km' })));
  // 소스도 글에서 유형을 알아보지 않는다(설정이 정해져 있다)
  const lib = src('src/lib/planArea.ts');
  assert.doesNotMatch(lib, /kindSuggest|suggestKind|pickedConfig/);
  assert.match(lib, /k\.suggestPerWeek\(\{ n: pw \}\)/);
  assert.match(lib, /k\.suggestCount\(\{ n: c\.goal \?\? 0, unit: c\.unit \?\? '' \}\)/);
});

test('planMeta: 글이 있는 무리의 모든 실천에 한 줄이 붙고, 세 언어의 글 규칙을 지킨다', () => {
  let seen = 0;
  for (const g of GROUPS) {
    for (const l of LANGS) {
      const name = groupName(g.id, l);
      if (!name) continue;
      for (const s of planFor(docWith(name), 0, l, TODAY)) {
        const meta = planMeta(s.config, l, TODAY);
        assert.ok(meta.trim().length > 0, `${l} ${s.id}`);
        // 해는 마감이 내년일 때 그 날짜에서 나온다 — 바구니에 적어 둔 해(금지)가 아니라 그때의 날짜
        assert.deepEqual(textProblems(l, meta.replace(/20\d\d/, '')), [], `${l} ${s.id}: ${meta}`);
        assert.doesNotMatch(meta, /undefined|NaN|null/, `${l} ${s.id}: ${meta}`);
        seen += 1;
      }
    }
  }
  assert.ok(seen >= 30, '달리기 무리(열 개 × 세 언어)는 늘 있다');
});

// ── 영역 화면의 구역 ──────────────────────────────────────────────────────────

test('areaPlan: 빈칸이 있고 권할 것이 있을 때만 — 줄의 +는 첫 빈칸에, 한 번에 채우기는 빈칸마다 하나씩', () => {
  const doc = RUN();
  const p = areaPlan(doc, 0, 'ko', TODAY);
  assert.equal(p.ai, 0);
  assert.equal(p.all.length, 10);
  assert.deepEqual(p.all, planFor(doc, 0, 'ko', TODAY));
  assert.deepEqual(p.fill, fillAreaPlan(doc, 0, 'ko', TODAY));
  assert.deepEqual(p.fill.map((c) => c.ai), [0, 1, 2, 3, 4, 5, 6, 7]);
  // 앞의 두 칸을 적은 뒤 — 첫 빈칸은 3번 칸, 적은 글은 다시 권하지 않는다
  const some = write(write(doc, 0, 0, '아침 조깅'), 0, 1, p.all[0].text);
  const q = areaPlan(some, 0, 'ko', TODAY);
  assert.equal(q.ai, 2);
  assert.equal(q.all.length, 9);
  assert.ok(!q.all.some((s) => s.text === p.all[0].text));
  assert.equal(q.fill.length, 6);
});

test('areaPlan: 이름을 모르는 영역 · 다 적은 영역 · 없는 영역은 null — 범용 글로 메우지 않는다', () => {
  assert.equal(areaPlan(docWith('우리 강아지'), 0, 'ko', TODAY), null);
  assert.equal(areaPlan(docWith(''), 0, 'ko', TODAY), null);
  assert.equal(areaPlan(RUN(), 9, 'ko', TODAY), null);
  let full = RUN();
  for (let ai = 0; ai < 8; ai++) full = write(full, 0, ai, `내가 쓴 글 ${ai}`);
  assert.equal(areaPlan(full, 0, 'ko', TODAY), null);
});

test('areaPlan: 마지막 빈칸까지 적으면 구역이 사라진다 — 한 번에 채운 뒤에도, 줄을 하나씩 눌러도', () => {
  const doc = RUN();
  const p = areaPlan(doc, 0, 'ko', TODAY);
  assert.equal(areaPlan(fillPlanCells(doc, p.fill, DAY, TODAY.getTime()), 0, 'ko', TODAY), null);
  // 줄의 +를 여덟 번 — 늘 그때의 첫 빈칸에 첫 줄을 적는다
  let d = doc;
  for (let n = 0; n < 8; n++) {
    const now = areaPlan(d, 0, 'ko', TODAY);
    assert.equal(now.ai, n);
    d = fillPlanCells(d, [{ ...now.all[0], ti: 0, ai: now.ai }], DAY, TODAY.getTime());
  }
  assert.equal(areaPlan(d, 0, 'ko', TODAY), null);
  assert.equal(d.themes[0].actions.filter((a) => a.text.trim()).length, 8);
});

test('areaPlan: 한 칸만 비었어도 줄은 권한다(고를 수 있게) — 한 번에 채우기는 두 칸부터', () => {
  let d = RUN();
  for (let ai = 0; ai < 7; ai++) d = write(d, 0, ai, `내가 쓴 글 ${ai}`);
  const p = areaPlan(d, 0, 'ko', TODAY);
  assert.equal(p.ai, 7);
  assert.equal(p.all.length, 10);
  assert.equal(p.fill.length, 1);
  assert.equal(offersFill(p), false);
  assert.equal(PLAN_FILL_MIN, 2);
  const two = areaPlan(write(d, 0, 6, ''), 0, 'ko', TODAY);
  assert.equal(two.fill.length, 2);
  assert.equal(offersFill(two), true);
});

test('planRows: 처음에는 셋, 더 보기를 누르면 모두', () => {
  assert.equal(PLAN_ROWS, 3);
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.deepEqual(planRows(all, false), { rows: [1, 2, 3], more: 7 });
  assert.deepEqual(planRows(all, true), { rows: all, more: 0 });
  assert.deepEqual(planRows([1, 2], false), { rows: [1, 2], more: 0 });
  assert.deepEqual(planRows([], false), { rows: [], more: 0 });
  // 받은 배열을 고치지 않는다
  planRows(all, true).rows.push(11);
  assert.equal(all.length, 10);
});

// ── 말 ───────────────────────────────────────────────────────────────────────

test('말: 세 언어에 같은 새 낱말 — 권하는 실천 · 채우기(권할 때) · 더 보기', () => {
  const keys = ['areaPlanTitle', 'areaPlanMeta', 'areaPlanMore', 'areaPlanMoreSay', 'areaPlanFill', 'areaPlanFillRow'];
  for (const l of LANGS) for (const k of keys) assert.ok(msg(l).chart[k] != null, `${l}.${k}`);
  const ko = msg('ko').chart;
  assert.equal(ko.areaPlanTitle, '권하는 실천');
  assert.equal(ko.areaPlanMore, '더 보기');
  assert.equal(ko.areaPlanMoreSay({ n: 7 }), '권하는 실천 7개 더 보기');
  assert.equal(ko.areaPlanFill({ n: 7 }), '빈칸 7개 한 번에 채우기');
  assert.equal(ko.areaPlanFillRow, '권하는 실천으로 채우기');
  assert.equal(msg('ja').chart.areaPlanTitle, 'おすすめの行動');
  assert.equal(msg('ja').chart.areaPlanFill({ n: 7 }), '空きの7マスをまとめて埋める');
  assert.equal(msg('en').chart.areaPlanTitle, 'Suggested actions');
  assert.equal(msg('en').chart.areaPlanFill({ n: 7 }), 'Fill 7 empty squares at once');
  assert.equal(msg('en').chart.areaPlanMoreSay({ n: 1 }), 'Show 1 more suggested action');
  // 줄을 읽는 말은 무엇을 어디에 적는지까지 — '주 3회 30분 달리기, 주 3회 습관, 3번 칸에 쓰기'
  const s = planFor(RUN(), 0, 'ko', TODAY)[0];
  assert.equal(ko.suggestSay({ text: `${s.text}${msg('ko').core.listSep}${planMeta(s.config, 'ko', TODAY)}`, n: 3 }), '주 3회 30분 달리기, 주 3회 습관, 3번 칸에 쓰기');
  // 알고리즘 · 자동 · AI 같은 말은 쓰지 않는다 — 그냥 목록이다
  for (const l of LANGS) {
    for (const k of keys) {
      const v = msg(l).chart[k];
      const text = typeof v === 'function' ? v({ n: 3, label: 'x', d: null, y: 0 }) : v;
      assert.doesNotMatch(text, /AI|알고리즘|자동|스마트|smart|auto|アルゴリズム|自動/i, `${l}.${k}`);
      assert.doesNotMatch(text, /[!！]/, `${l}.${k}`);
    }
  }
});

// ── 화면 ─────────────────────────────────────────────────────────────────────

test('영역 화면: 빈칸에 권할 것이 있으면 구역을, 없으면(이름을 모르는 영역) 이전의 안내 한 줄을', () => {
  const p = src('src/screens/area/AreaPage.tsx');
  assert.match(p, /const plan = useMemo\(\(\) => \(showRest \? areaPlan\(doc, ti, undefined, new Date\(\)\) : null\), \[doc, ti, clock, m, showRest\]\);/);
  // 안내 한 줄은 구역이 없을 때만 — 이름을 모르는 영역은 그대로다
  assert.match(p, /\{showRest && p\.filled === 0 && !plan && \(\s*<Text[^>]*>\{m\.chart\.emptyHint\}<\/Text>/);
  // 구역은 적은 실천(이번 주 습관 · 그 밖의 실천) 아래 — 영역이 바뀌면 '더 보기'는 다시 접힌다(key)
  assert.match(p, /\{plan && \(\s*<PlanArea\s+key=\{ti\}\s+M=\{M\}\s+ti=\{ti\}\s+plan=\{plan\}/);
  assert.ok(p.indexOf('<PlanArea') > p.indexOf('label={m.chart.otherActions}'), '그 밖의 실천 아래');
  assert.ok(p.indexOf('<PlanArea') < p.indexOf('{more && <AreaMore'), '쪽 안에');
});

test('권하는 실천 구역: 줄(kit Row) · 끝의 + · 더 보기 · 한 번에 채우기, 적는 일은 모두 usePlanFill', () => {
  const c = src('src/components/plan/PlanArea.tsx');
  assert.match(c, /const fill = usePlanFill\(\);/);
  assert.doesNotMatch(c, /setActionText|setActionConfig|fillCells|kindSuggest|showToast/, '저장 · 알림 · 되돌리기는 usePlanFill이 맡는다');
  assert.match(c, /<Section M=\{M\} label=\{m\.chart\.areaPlanTitle\} \/>/);
  assert.match(c, /<Row\s+key=\{s\.id\}\s+M=\{M\}\s+bare\s+title=\{s\.text\}\s+titleLines=\{2\}\s+meta=\{metas\[i\]\}\s+divider=\{i > 0\}/);
  assert.match(c, /trailing=\{<Icon name="plus" size=\{PLAN\.plus\} color=\{M\.ink\} \/>\}/);
  // 줄의 +는 첫 빈칸 한 칸에, 한 번에 채우기는 빈칸마다 — 누를 때만 적는다
  assert.match(c, /onPress=\{\(\) => \{ tap\(\); fill\(\[\{ \.\.\.s, ti, ai: plan\.ai \}\]\); \}\}/);
  assert.match(c, /onPress=\{\(\) => \{ tap\(\); fill\(plan\.fill\); \}\}/);
  assert.equal((c.match(/\bfill\(/g) ?? []).length, 2, '적는 곳은 두 군데뿐(둘 다 onPress 안)');
  assert.doesNotMatch(c, /useEffect/, '그리는 것만으로는 아무것도 적지 않는다');
  assert.match(c, /testID=\{TID\.planRow\(i\)\}/);
  assert.match(c, /testID=\{TID\.planMore\}/);
  assert.match(c, /testID=\{TID\.planFillArea\}/);
  // 읽는 말: 무엇을 어디에 적는지 · 더 보기는 몇 개가 더 있는지
  assert.match(c, /accessibilityLabel=\{m\.chart\.suggestSay\(\{ text: `\$\{s\.text\}\$\{m\.core\.listSep\}\$\{metas\[i\]\}`, n \}\)\}/);
  assert.match(c, /accessibilityLabel=\{m\.chart\.areaPlanMoreSay\(\{ n: more \}\)\}/);
  assert.match(c, /\{canFill && \(\s*<QuietAction\s+M=\{M\}\s+label=\{m\.chart\.areaPlanFill\(\{ n: plan\.fill\.length \}\)\}/);
  // 카드 · 칩 · 배지 · 색 면 없이 — 줄과 조용한 글뿐
  assert.doesNotMatch(c, /borderRadius|backgroundColor|shadow|Pill|PaperChip|M\.dye|M\.tint|#[0-9A-Fa-f]{3,8}\b/);
});

test('··· 시트: 채울 수 있으면 "권하는 실천으로 채우기" 줄 — n번 칸 채우기 아래, 시트가 내려간 뒤 usePlanFill로', () => {
  const p = src('src/screens/area/AreaPage.tsx');
  const rows = p.slice(p.indexOf('function AreaMoreRows('));
  assert.match(rows, /const fill = usePlanFill\(\);/);
  // 빈칸이 있을 때만 권할 것을 찾는다 — 이름을 모르는 영역은 빈 목록이라 줄이 없다
  assert.match(rows, /const cells = empty >= 0 \? fillAreaPlan\(doc, ti\) : \[\];/);
  assert.match(rows, /\{cells\.length > 0 && \(\s*<LinkRow\s+M=\{M\}\s+glyph="grid"\s+title=\{m\.chart\.areaPlanFillRow\}\s+meta=\{m\.home\.areaBlank\(\{ n: cells\.length \}\)\}\s+divider/);
  // 누를 때만, 시트가 다 내려간 뒤에(choose → afterOverlays) 적는다
  assert.match(rows, /onPress=\{\(\) => choose\(\(\) => \{ fill\(cells\); \}\)\}/);
  assert.equal((rows.match(/\bfill\(/g) ?? []).length, 1);
  assert.ok(rows.indexOf('m.chart.areaPlanFillRow') > rows.indexOf('m.chart.fillAction('), 'n번 칸 채우기 아래');
  // 줄의 정보는 채울 칸 수 — 세 언어
  assert.equal(msg('ko').home.areaBlank({ n: 5 }), '빈칸 5개');
  assert.equal(msg('ja').home.areaBlank({ n: 5 }), '空き5マス');
  assert.equal(msg('en').home.areaBlank({ n: 1 }), '1 empty square');
  // 이름을 모르는 영역 · 다 적은 영역에는 채울 것이 없다
  assert.deepEqual(fillAreaPlan(docWith('우리 강아지'), 0, 'ko', TODAY), []);
  let full = RUN();
  for (let ai = 0; ai < 8; ai++) full = write(full, 0, ai, `내가 쓴 글 ${ai}`);
  assert.deepEqual(fillAreaPlan(full, 0, 'ko', TODAY), []);
});

// ── 칸 편집 창 ───────────────────────────────────────────────────────────────

test('planHelp: 무리가 있는 영역은 권하는 실천 셋(설정 · 한 줄과 함께), 표에 있는 글은 빠진다', () => {
  const doc = RUN();
  const rows = planHelp(doc, 0, 'ko', TODAY);
  const all = planFor(doc, 0, 'ko', TODAY);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((r) => r.text), all.slice(0, 3).map((s) => s.text));
  assert.deepEqual(rows.map((r) => r.meta), ['주 3회 습관', '한 번 · 10월 21일까지', '300km 쌓기']);
  assert.deepEqual(rows.map((r) => r.config), all.slice(0, 3).map((s) => s.config));
  assert.deepEqual(rows.map((r) => r.key), all.slice(0, 3).map((s) => s.id));
  // 첫 글을 적은 뒤에는 그다음 셋 — 다른 영역에 적어도 빠진다(표 전체에서 한 번만)
  const here = planHelp(write(doc, 0, 4, all[0].text), 0, 'ko', TODAY);
  assert.deepEqual(here.map((r) => r.text), all.slice(1, 4).map((s) => s.text));
  const there = planHelp(write(doc, 5, 2, all[1].text), 0, 'ko', TODAY);
  assert.deepEqual(there.map((r) => r.text), [all[0].text, all[2].text, all[3].text]);
});

test('planHelp: 무리가 없는 영역은 null(편집 창이 이전의 적는 예시를 그대로), 남은 것이 없으면 [] — 범용 글로 메우지 않는다', () => {
  assert.equal(planHelp(docWith('우리 강아지'), 0, 'ko', TODAY), null);
  assert.equal(planHelp(docWith(''), 0, 'ko', TODAY), null);
  // 열 개를 다 적은 표(일곱은 이 영역에, 셋은 다른 영역에) — 빈칸이 남아도 줄이 없다
  let d = RUN();
  const all = planFor(d, 0, 'ko', TODAY);
  all.forEach((s, i) => { d = i < 7 ? write(d, 0, i, s.text) : write(d, 1, i - 7, s.text); });
  assert.deepEqual(planHelp(d, 0, 'ko', TODAY), []);
});

test('withPlanConfig: 편집 창의 설정에 입히면 저장한 칸이 한 번에 채운 칸과 같다 — 모든 무리 · 세 언어', () => {
  const empty = blankDoc().themes[0].actions[0];
  const base = configOf(empty);
  let seen = 0;
  for (const g of GROUPS) {
    for (const l of LANGS) {
      const name = groupName(g.id, l);
      if (!name) continue;
      for (const s of planFor(docWith(name), 0, l, TODAY)) {
        const cfg = withPlanConfig(base, s.config);
        // 편집 창의 저장(글 → 설정)과 한 번에 채우기(fillPlanCells: 글 → 설정)가 같은 칸을 만든다
        assert.deepEqual(applyConfig({ ...empty, text: s.text }, cfg, DAY), applyConfig({ ...empty, text: s.text }, s.config, DAY), `${l} ${s.id}`);
        assert.ok(sameConfig(cfg, s.config), `${l} ${s.id}`);
        seen += 1;
      }
    }
  }
  assert.ok(seen >= 30);
});

test('withPlanConfig: 유형 고르기가 보는 값 — 주 N회는 요일을 비우고, 쌓기는 목표 · 단위 · 한 번에 더할 수, 한 번은 마감', () => {
  const base = configOf(blankDoc().themes[0].actions[0]);
  assert.deepEqual(base, { kind: 'once', days: [0, 1, 2, 3, 4, 5, 6], perWeek: 3, goal: undefined, unit: '', step: 1, count: 0 });
  // 습관 — 편집 창은 요일이 비어 있으면 '횟수로'(주 N회)로 본다
  assert.deepEqual(withPlanConfig(base, { kind: 'habit', perWeek: 4 }), { ...base, kind: 'habit', days: [], perWeek: 4 });
  assert.deepEqual(withPlanConfig(base, { kind: 'habit', days: [6] }), { ...base, kind: 'habit', days: [6] });
  assert.deepEqual(withPlanConfig(base, { kind: 'habit' }).days, [0, 1, 2, 3, 4, 5, 6]);
  // 쌓기 — 한 번에 더할 수가 없으면 1, 단위가 없으면 빈 글
  assert.deepEqual(withPlanConfig(base, { kind: 'count', goal: 300, count: 0, unit: 'km', step: 5 }), { ...base, kind: 'count', goal: 300, unit: 'km', step: 5, count: 0 });
  assert.deepEqual(withPlanConfig({ ...base, unit: '권', step: 2 }, { kind: 'count', goal: 3, count: 0 }), { ...base, kind: 'count', goal: 3, unit: '', step: 1, count: 0 });
  // 한 번 — 마감이 있으면 그 날짜, 없으면 이전에 고른 마감도 지운다
  assert.equal(withPlanConfig(base, { kind: 'once', due: '2026-10-21' }).due, '2026-10-21');
  assert.ok(!('due' in withPlanConfig({ ...base, due: '2026-12-01' }, { kind: 'once' })));
  // 마음가짐 — 다른 유형의 값은 그대로(유형을 바꿔 보면 돌아온다)
  assert.deepEqual(withPlanConfig({ ...base, due: '2026-12-01' }, { kind: 'mind' }), { ...base, due: '2026-12-01', kind: 'mind' });
  // 받은 설정을 고치지 않는다
  const b = { ...base, due: '2026-12-01' };
  withPlanConfig(b, { kind: 'once' });
  assert.equal(b.due, '2026-12-01');
});

test('withPlanConfig는 글에서 유형을 알아보지 않는다 — 글만 봐서는 알 수 없는 마음가짐 · 마감 · 한 번에 더할 수까지 정해진 그대로', () => {
  const base = configOf(blankDoc().themes[0].actions[0]);
  const all = planFor(RUN(), 0, 'ko', TODAY);
  // 마음가짐 — 글에서는 알아볼 수 없다(알아보는 길로 가면 '한 번'이 된다)
  const mind = all.find((s) => s.config.kind === 'mind');
  assert.equal(suggestKind(mind.text, 'ko'), null);
  assert.equal(withPlanConfig(base, mind.config).kind, 'mind');
  // 한 번 — 글에는 마감이 없지만 권하는 실천에는 있다
  const once = all.find((s) => s.config.kind === 'once' && s.config.due);
  assert.equal(withPlanConfig(base, once.config).due, once.config.due);
  assert.equal(withSuggestion(base, suggestKind(once.text, 'ko') ?? { kind: 'once' }).due, undefined);
  // 쌓기 — 글에서 읽으면 한 번에 1씩, 권하는 실천은 5km씩
  const km = all.find((s) => s.config.kind === 'count' && (s.config.step ?? 1) !== 1);
  assert.equal(withPlanConfig(base, km.config).step, km.config.step);
  assert.equal(withSuggestion(base, suggestKind(km.text, 'ko')).step, 1);
  assert.ok(!sameConfig(withSuggestion(base, suggestKind(km.text, 'ko')), withPlanConfig(base, km.config)));
});

test('planPick: 고른 글 그대로면 on, 고치면 edited, 다 지우면 cleared, 고르지 않았으면 none', () => {
  assert.equal(planPick(null, ''), 'none');
  assert.equal(planPick(undefined, '아무 글'), 'none');
  assert.equal(planPick('주 3회 30분 달리기', '주 3회 30분 달리기'), 'on');
  assert.equal(planPick('주 3회 30분 달리기', '주 3회 20분 달리기'), 'edited');
  // 끝에 빈칸을 하나 넣어도 고친 글이다(그 사람이 손댄 글)
  assert.equal(planPick('주 3회 30분 달리기', '주 3회 30분 달리기 '), 'edited');
  assert.equal(planPick('주 3회 30분 달리기', ''), 'cleared');
  assert.equal(planPick('주 3회 30분 달리기', '   '), 'cleared');
});

test('편집 창: 무리가 있는 영역의 빈 칸은 권하는 실천 줄 — 누르면 글과 설정이 함께, 그 밖의 영역은 이전의 적는 예시 그대로', () => {
  const e = src('src/overlays/CellEditor.tsx');
  // 줄: 권하는 실천이 먼저, 무리가 없으면 이전 코드 그대로(영역 이름의 적는 예시 가운데 이 영역에 없는 셋)
  assert.match(e, /const plan = planHelp\(doc, editor\.ti\);\s*if \(plan\) return plan;/);
  assert.match(e, /return suggestActions\(theme\.title\)\.filter\(\(s\) => !taken\.has\(s\)\)\.slice\(0, 3\)\.map\(\(s\) => \(\{ key: s, text: s \}\)\);/);
  assert.match(e, /if \(editor\.kind !== 'action' \|\| !emptyAction \|\| text\.trim\(\)\) return \[\];/);
  // 무리 이름과 힌트는 권하는 실천일 때만 바뀐다 — 영역 화면의 구역과 같은 이름
  assert.match(e, /<Group M=\{M\} label=\{help\[0\]\.config \? ed\.planTitle : ed\.helpTitle\}>/);
  assert.match(e, /accessibilityHint=\{s\.config \? ed\.planHint : ed\.helpHint\}/);
  for (const l of LANGS) assert.equal(msg(l).editor.planTitle, msg(l).chart.areaPlanTitle, l);
  assert.deepEqual(LANGS.map((l) => msg(l).editor.planHint), ['누르면 내용과 유형을 함께 적어요', 'タップすると内容と種類が入ります', 'Fills in the text and the type']);
  // 누르면: 글을 넣고, 권하는 실천이면 그것을 기억한다(적는 예시는 null — 이전처럼 글에서 알아본다)
  assert.match(e, /const takeHelp = \(s: EditorHelp\) => \{\s*tap\(\);\s*setText\(s\.text\);[\s\S]{0,120}setPlanned\(s\.config \? s : null\);\s*setAutoKind\(true\);\s*inputRef\.current\?\.focus\(\);/);
  // 고른 글 그대로인 동안: 그 설정을 유형 고르기에 입힌다(숫자 칸까지) — 글에서 알아보는 길로 가지 않는다
  assert.match(e, /const pick = planPick\(planned\?\.text, text\);/);
  assert.match(e, /if \(pick === 'on' && planCfg\) \{\s*setCfg\(\(c\) => withPlanConfig\(c, planCfg\)\);\s*if \(planCfg\.kind === 'count'\) setNums\(numTexts\(withPlanConfig\(\{ kind: 'count' \}, planCfg\)\)\);\s*setIssue\(null\);\s*return;\s*\}/);
  const effect = e.slice(e.indexOf("if (pick === 'on' && planCfg) {"), e.indexOf('// 이미 있던 칸은 다른 유형으로 읽히면'));
  assert.ok(effect.indexOf('return;') < effect.indexOf('applySuggestion(suggestion, false, '), '권하는 실천의 글에는 글에서 알아본 유형을 입히지 않는다');
  // 다 지우면 고르기 전으로 — 권한 마감 · 숫자가 다음에 적는 글에 남지 않는다
  assert.match(e, /if \(pick === 'cleared'\) \{\s*const c0: KindConfig = action \? configOf\(action\) : \{ kind: 'once' \};\s*setPlanned\(null\);\s*setCfg\(c0\);\s*setNums\(numTexts\(c0\)\);\s*return;\s*\}/);
  // 고른 글에는 '글을 보고 골랐어요'도, '…로 바꿀까요?'도 없다 — 글에서 알아본 것이 아니다
  assert.match(e, /auto=\{autoKind && !!suggestion && pick !== 'on'\}/);
  assert.match(e, /const offerable = !!action && \(action\.kind == null \|\| text\.trim\(\) !== action\.text\.trim\(\)\) && pick !== 'on';/);
  // 다른 칸으로 넘어가면 잊는다
  const reset = e.slice(e.indexOf('if (stateKey !== key) {'), e.indexOf('// 다음 칸으로 넘어가면 같은 입력칸에'));
  assert.match(reset, /setPlanned\(null\);/);
  // 저장은 이전 그대로 — 글과 설정을 함께 적는다
  assert.match(e, /if \(v !== action\.text\) setActionText\(editor\.ti, editor\.ai, v\);\s*setActionConfig\(editor\.ti, editor\.ai, cfg\);/);
});
