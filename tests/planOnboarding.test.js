// 처음 화면이 목표에서 여덟 영역을 예상한다(U1) — 미리보기에 무엇을 놓을지(src/lib/planOnboarding.ts)와
// 화면이 그것을 쓰는 자리(src/screens/Onboarding.tsx · src/components/plan/PlanOnboarding.tsx).
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { GROUP_TEXT, PACKS } = require('../src/data/plan');
const { DOMAINS } = require('../src/data/plan/types');
const { packAreas, planThemes, predictedPack } = require('../src/lib/plan');
const { GOAL_STILL_MS, goalAreas, goalPack, keptDecline } = require('../src/lib/planOnboarding');
const { fitBox, longestWord } = require('../src/lib/text');
const { PRETENDARD_GLYPHS } = require('../src/lib/labelFit');
const { MAP_LABEL, keepWords, mapLabel } = require('../src/components/chart/geometry');
const { blankDoc, migrate, sampleThemes, scaffoldThemes, seedTitles } = require('../src/data/defaults');
const { startNewChart } = require('../src/lib/archive');
const { templates } = require('../src/data/templates');
const { msg } = require('../src/i18n');

const ROOT = path.join(__dirname, '..');
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const onb = src('src/screens/Onboarding.tsx');
const part = src('src/components/plan/PlanOnboarding.tsx');
const LANGS = ['ko', 'ja', 'en'];
const GROUP_IDS = Object.values(DOMAINS).flat();

/** 자료에 적힌 영역 이름 — [언어, 무리, 이름] (아래에서 빈 무리를 메우기 전에 읽어 둔다) */
const WRITTEN = LANGS.flatMap((l) => GROUP_IDS.filter((g) => GROUP_TEXT[l][g]?.name).map((g) => [l, g, GROUP_TEXT[l][g].name]));

// 무리의 글이 다 들어오기 전에도 규칙을 볼 수 있게 — 이름이 아직 없는 무리에는 이 파일 안에서만 임시 이름을 둔다
// (테스트 파일은 저마다 다른 프로세스에서 돈다. 자료가 다 차 있으면 아무것도 하지 않는다)
for (const l of LANGS) {
  for (const g of GROUP_IDS) if (!GROUP_TEXT[l][g]?.name) GROUP_TEXT[l][g] = { name: `${g} ${l}`, keys: [], items: {} };
}

const DEFAULTS = seedTitles('ko');
const MARATHON = '풀코스 마라톤 완주';
const DIET = '10kg 감량';
const NONE = 'ㅁㄴㅇㄹ';
const view = (goal, { template = null, declined = null, l = 'ko' } = {}) => goalAreas({ goal, template, declined, defaults: DEFAULTS }, l);

// ── 무엇을 보일지 ────────────────────────────────────────────────────────────

test('목표가 묶음에 맞으면 그 묶음의 여덟 영역 + 기본 영역으로 가는 링크', () => {
  assert.equal(predictedPack(MARATHON), 'marathon');
  const v = view(MARATHON);
  assert.deepEqual([v.from, v.pack, v.swap, v.key], ['goal', 'marathon', 'default', 'goal:marathon']);
  assert.deepEqual(v.names, packAreas('marathon', 'ko').map((a) => a.name));
  assert.equal(v.names.length, 8);
  assert.equal(v.names[0], '달리기');
  // 시작할 때 여는 표(planThemes)의 영역과 같은 이름 · 같은 차례
  assert.deepEqual(v.names, planThemes('marathon', 'ko').map((t) => t.title));
  // 다른 목표는 다른 묶음
  assert.deepEqual([view(DIET).pack, view(DIET).key], ['diet', 'goal:diet']);
});

test('맞는 묶음이 없거나 목표가 비었으면 기본 영역 그대로 — 링크 없음', () => {
  for (const goal of ['', '   ', NONE]) {
    const v = view(goal);
    assert.deepEqual([v.from, v.pack, v.swap, v.key], ['default', null, null, 'default'], `'${goal}'`);
    assert.deepEqual(v.names, DEFAULTS);
  }
  // 기본 여덟 영역을 가리키는 목표(balance)도 예상한 영역이 아니다
  assert.equal(view('일과 삶 균형 잡기').from, 'default');
});

test('기본 영역으로 돌려놓으면 기본 영역 + 목표에 맞는 영역으로 가는 링크', () => {
  const v = view(MARATHON, { declined: 'marathon' });
  assert.deepEqual([v.from, v.pack, v.swap, v.key], ['default', 'marathon', 'goal', 'default']);
  assert.deepEqual(v.names, DEFAULTS);
  // 돌려놓은 것은 그 묶음뿐 — 다른 묶음에 맞는 목표는 예상한 영역을 보인다
  assert.equal(view(DIET, { declined: 'marathon' }).from, 'goal');
});

test('고른 템플릿이 늘 먼저다 — 목표가 묶음에 맞아도, 돌려놓았어도', () => {
  const tpl = templates('ko').find((x) => x.id === 'career');
  const template = { id: tpl.id, areas: tpl.areas.map((a) => a.title) };
  for (const declined of [null, 'marathon']) {
    const v = view(MARATHON, { template, declined });
    assert.deepEqual([v.from, v.swap, v.key], ['template', null, 'template:career']);
    assert.deepEqual(v.names, template.areas);
    assert.equal(v.pack, 'marathon', '목표에 맞는 묶음은 그대로 알려 준다(되돌리기의 힌트가 쓴다)');
  }
  assert.equal(view('', { template }).pack, null);
});

test('돌려놓은 선택은 목표가 다른 묶음에 맞게 바뀔 때까지 남는다', () => {
  assert.equal(keptDecline('marathon', 'marathon'), 'marathon');
  // 맞는 묶음이 없어진 것(글을 지우는 중)만으로는 잊지 않는다
  assert.equal(keptDecline('marathon', null), 'marathon');
  assert.equal(keptDecline('marathon', 'diet'), null);
  assert.equal(keptDecline(null, 'diet'), null);
  assert.equal(keptDecline(null, null), null);

  // 한 사람의 길: 마라톤 → 기본 영역으로 → 글을 지웠다가 다시 마라톤 → 감량 → 다시 마라톤
  let declined = null;
  const settle = (goal) => { declined = keptDecline(declined, predictedPack(goal)); return view(goal, { declined }); };
  assert.equal(settle(MARATHON).from, 'goal');
  declined = 'marathon';
  assert.equal(settle(MARATHON).from, 'default');
  assert.equal(settle('').swap, null);
  assert.deepEqual([settle('마라톤').from, settle('마라톤').swap], ['default', 'goal'], '같은 묶음이면 돌려놓은 그대로');
  assert.equal(settle(DIET).from, 'goal');
  assert.equal(settle(MARATHON).from, 'goal', '다른 묶음을 거치면 다시 권한다');
});

test('시작할 때의 묶음은 미리보기와 같은 규칙 — 지금 적힌 글로 바로 정한다', () => {
  for (const goal of [MARATHON, DIET, NONE, '', '토익 900점', '1억 모으기']) {
    for (const declined of [null, 'marathon', 'diet']) {
      const v = view(goal, { declined });
      assert.equal(goalPack(goal, declined), v.from === 'goal' ? v.pack : null, `'${goal}' ${declined}`);
    }
  }
  assert.equal(goalPack(MARATHON, null), 'marathon');
  assert.equal(goalPack(MARATHON, 'marathon'), null);
  assert.equal(goalPack(NONE, null), null);
});

test('영역 이름은 화면의 언어로 — 목표는 어느 언어로 적어도 맞는다', () => {
  for (const l of LANGS) {
    const v = view(MARATHON, { l });
    assert.deepEqual(v.names, packAreas('marathon', l).map((a) => a.name), l);
    assert.equal(v.key, 'goal:marathon');
  }
  assert.equal(view('Run a marathon', { l: 'en' }).names[0], 'Running');
  assert.equal(view('マラソンを完走', { l: 'ja' }).names[0], 'ランニング');
});

test('영역 이름이 하나라도 비는 묶음은 권하지 않는다', () => {
  const kept = GROUP_TEXT.ko.sleep;
  delete GROUP_TEXT.ko.sleep;
  try {
    assert.equal(predictedPack(MARATHON), null);
    assert.deepEqual([view(MARATHON).from, view(MARATHON).swap], ['default', null]);
    assert.equal(goalPack(MARATHON, null), null);
  } finally {
    GROUP_TEXT.ko.sleep = kept;
  }
});

// ── 미리보기 칸에 드는가 ─────────────────────────────────────────────────────

/** Onboarding.tsx tileLabel과 같은 맞추기(tests/a-s5와 같은 꼴) */
function tileLabel(text, tile, l, pad) {
  const spec = { sizes: [13, 12, 11, 10], lines: 3 };
  const lineRatio = 17 / 13;
  const t = text.trim();
  const inner = tile - 2 * pad;
  const kept = keepWords(t);
  const f = fitBox(kept, inner, inner, spec.sizes, spec.lines, lineRatio, PRETENDARD_GLYPHS, l);
  if (longestWord(kept, f.fs, PRETENDARD_GLYPHS, l) <= inner) return { text: kept, ...f, inner, split: false };
  const k = spec.sizes[0] / MAP_LABEL.head.sizes[0];
  const fit = mapLabel(t, 'head', inner / k + 2 * MAP_LABEL.pad, inner / k, l);
  return { text: fit.text, fs: fit.fs * k, lh: Math.round(fit.lh * k), lines: fit.lines, inner, split: true, cut: fit.cut };
}

test('예상한 영역 이름은 미리보기 칸(64 · 56)에 말줄임 없이 든다 — 자료에 적힌 이름마다', () => {
  const m = onb.match(/const PREVIEW = \{ tile: (\d+), tileShort: (\d+), gap: \d+, radius: GEO\.rField, pad: (\d+), note: \d+ \}/);
  assert.ok(m);
  const [tile, short, pad] = m.slice(1).map(Number);
  assert.ok(WRITTEN.some(([l, g]) => l === 'ko' && g === 'run'));
  for (const [l, g, name] of WRITTEN) {
    for (const size of [tile, short]) {
      const lab = tileLabel(name, size, l, pad);
      const at = `${l} ${g} '${name}' ${size}pt`;
      assert.ok(lab.lines <= 3 && lab.lh * lab.lines <= size, `${at}: ${lab.lines}줄 × ${lab.lh}`);
      assert.ok(lab.fs >= 10, `${at}: ${lab.fs}pt`);
      if (!lab.split) assert.ok(longestWord(lab.text, lab.fs, PRETENDARD_GLYPHS, l) <= lab.inner, `${at}: 어절이 칸보다 넓다`);
      else assert.equal(lab.cut, false, `${at}: 말줄임`);
    }
  }
});

// ── 화면 ─────────────────────────────────────────────────────────────────────

test('화면: 미리보기는 usePlanAreas의 영역을 따르고, 시작은 지금 적힌 글의 묶음으로 연다', () => {
  assert.match(onb, /import \{ PlanAreasLink, planAreasCaption, usePlanAreas \} from '\.\.\/components\/plan\/PlanOnboarding';/);
  assert.match(onb, /const plan = usePlanAreas\(typed, picked, doc\.themes\.map\(\(th\) => th\.title\)\);/);
  assert.match(onb, /const areas = plan\.view\.names;/);
  // 영역이 바뀌면 이름이 새로 나타난다(앱의 움직임 그대로 — 동작 줄이기는 GoalPreview가 본다)
  assert.match(onb, /revealKey=\{plan\.view\.key\}/);
  assert.match(onb, /if \(reduced\) \{ shown\.forEach\(\(v\) => v\.setValue\(1\)\); return; \}/);
  // 시작: 템플릿 → 목표에 맞는 영역(applyTemplate이 영역을 정한 표로 연다) → 기본 영역
  const start = onb.slice(onb.indexOf('const start = () => {'), onb.indexOf('// 템플릿 시트가 닫히면'));
  assert.match(start, /const pack = plan\.packFor\(typed\);/);
  assert.match(start, /if \(picked\) applyTemplate\(typed \|\| picked\.centerGoal, templateThemes\(picked\)\);\s*else if \(pack\) applyTemplate\(typed, planThemes\(pack\)\);\s*else completeOnboarding\(goal\);/);
  assert.match(onb, /import \{ planThemes \} from '\.\.\/lib\/plan';/);
});

test('화면: 적는 동안에는 바꾸지 않는다 — 타자가 멈춘 뒤, 칸을 떠날 때, 글이 한 번에 바뀔 때만', () => {
  assert.ok(GOAL_STILL_MS >= 300 && GOAL_STILL_MS <= 500, `${GOAL_STILL_MS}ms`);
  assert.match(part, /useEffect\(\(\) => \{\s*if \(typed === settled\) return;\s*const id = setTimeout\(\(\) => settle\(typed\), GOAL_STILL_MS\);\s*return \(\) => clearTimeout\(id\);\s*\}, \[typed, settled, settle\]\);/);
  assert.match(part, /setDeclined\(\(d\) => keptDecline\(d, predictedPack\(s\)\)\);/);
  // 미리보기는 멈춘 뒤의 글(settled)로, 시작은 넘겨받은 글로
  assert.match(part, /goalAreas\(\{\s*goal: settled,/);
  assert.match(part, /const packFor = useCallback\(\(text: string\) => goalPack\(text, declined\), \[declined\]\);/);
  // 칸을 떠날 때 · 예시를 누를 때 · 템플릿을 되돌릴 때는 기다리지 않는다
  assert.match(onb, /onBlur=\{\(\) => \{ setFocused\(false\); plan\.settle\(goal\); \}\}/);
  assert.match(onb, /onPress=\{\(\) => \{ tap\(\); setGoal\(s\); plan\.settle\(s\); \}\}/);
  const unpick = onb.slice(onb.indexOf('const unpick = () => {'), onb.indexOf('const areas = '));
  assert.match(unpick, /if \(unpickClears\) setGoal\(''\);\s*plan\.settle\(unpickClears \? '' : typed\);\s*setPicked\(null\);/);
});

test('화면: 미리보기 아래 한 줄 — 말 하나와 글 링크 하나(카드 · 칩 · 아이콘 없음)', () => {
  // 자리: 템플릿의 '되돌리기' 다음, 같은 줄 안
  const row = onb.slice(onb.indexOf('<GoalPreview'), onb.indexOf('</ScrollView>'));
  assert.match(row, /\{planAreasCaption\(o, plan\.view\.swap\) \?\? \(picked \? o\.templateAreas\(\{ name: picked\.name \}\) : o\.defaultCaption\)\}/);
  assert.match(row, /<PlanAreasLink M=\{M\} swap=\{plan\.view\.swap\} onPress=\{plan\.swap\} \/>/);
  assert.ok(row.indexOf('onPress={unpick}') < row.indexOf('<PlanAreasLink'));
  // 템플릿을 되돌리면 어디로 가는지 힌트가 말한다
  assert.match(row, /hint=\{!unpickClears && plan\.packFor\(typed\) \? o\.unpickHintGoal : o\.unpickHint\}/);
  // 링크: 부품 상자의 글 링크 그대로, 한 자리에서 글과 testID만 바뀐다
  assert.match(part, /import \{ TextLink \} from '\.\.\/kit';/);
  assert.match(part, /testID=\{toDefault \? TID\.onbPredictedOff : TID\.onbPredicted\}/);
  assert.match(part, /label=\{toDefault \? o\.goalAreasOff : o\.goalAreasOn\}/);
  assert.match(part, /hint=\{toDefault \? o\.goalAreasOffHint : o\.goalAreasOnHint\}/);
  assert.match(part, /icon=\{null\}\s+role="button"/);
  assert.match(part, /if \(!swap\) return null;/);
  assert.doesNotMatch(part, /borderRadius|backgroundColor|shadow|<Icon|<View|#[0-9A-Fa-f]{3,8}\b/);
  // 말: 예상한 영역을 보일 때와 돌려놓았을 때만 — 그 밖에는 화면의 말(템플릿 · 기본 안내)
  const o = msg('ko').onboarding;
  const { planAreasCaption } = captions();
  assert.equal(planAreasCaption(o, 'default'), o.goalAreasCaption);
  assert.equal(planAreasCaption(o, 'goal'), o.defaultAreas);
  assert.equal(planAreasCaption(o, null), null);
});

/** PlanOnboarding.tsx의 planAreasCaption만 떼어 돌려 본다(파일은 React Native를 불러 Node에서 그대로 읽지 못한다) */
function captions() {
  const m = part.match(/export function planAreasCaption\([^)]*\)[^{]*\{([\s\S]*?)\n\}/);
  assert.ok(m, 'planAreasCaption');
  // eslint-disable-next-line no-new-func
  return { planAreasCaption: new Function('o', 'swap', m[1]) };
}

test('화면 읽기: 영역이 바뀔 때 한 번 — 템플릿 · 목표에 맞는 영역(이름 여덟) · 기본 영역', () => {
  const say = part.slice(part.indexOf('const said = useRef(view.key);'), part.indexOf('const swap = useCallback'));
  assert.match(say, /if \(view\.key === said\.current\) return;\s*said\.current = view\.key;\s*if \(!say\) return;/);
  assert.match(say, /if \(view\.from === 'template'\) announce\(o\.templateAreas\(\{ name: picked\?\.name \?\? '' \}\)\);/);
  assert.match(say, /else if \(view\.from === 'goal'\) announce\(o\.goalAreasSay\(\{ areas: view\.names\.join\(t\.chart\.sep\) \}\)\);/);
  assert.match(say, /else announce\(o\.defaultAreas\);/);
  assert.match(say, /\}, \[view\.key\]\);/);
  // 알리는 곳은 여기 하나 — 화면이 같은 말을 또 읽지 않는다
  assert.doesNotMatch(onb, /announce\(o\./);
  // 미리보기 그림의 읽는 이름도 같은 여덟 이름
  assert.match(onb, /areas: areas\.map\(\(a\) => a\.trim\(\)\)\.filter\(Boolean\)\.join\(t\.chart\.sep\)/);
  const names = packAreas('marathon', 'ko').map((a) => a.name);
  assert.equal(msg('ko').onboarding.goalAreasSay({ areas: names.join(msg('ko').chart.sep) }), `목표에 맞는 영역: ${names.join(', ')}`);
});

// ── 말 ───────────────────────────────────────────────────────────────────────

test('말: 세 언어 — 조용한 한 줄, 링크의 읽는 이름은 보이는 글 그대로', () => {
  const ko = msg('ko').onboarding;
  assert.equal(ko.goalAreasCaption, '목표에 맞는 영역을 골랐어요');
  assert.equal(ko.goalAreasOff, '기본 영역으로');
  assert.equal(ko.goalAreasOn, '목표에 맞는 영역으로');
  assert.equal(ko.goalAreasOffHint, '여덟 영역을 기본 영역으로 바꿔요');
  assert.equal(ko.goalAreasOnHint, '여덟 영역을 목표에 맞는 영역으로 바꿔요');
  assert.equal(ko.unpickHintGoal, '목표에 맞는 영역으로 되돌려요');
  assert.equal(msg('en').onboarding.goalAreasOff, 'Use default areas');
  assert.equal(msg('ja').onboarding.goalAreasOff, '基本の分野にする');
  const KEYS = ['goalAreasCaption', 'goalAreasOff', 'goalAreasOffHint', 'goalAreasOn', 'goalAreasOnHint', 'goalAreasSay', 'unpickHintGoal'];
  for (const l of LANGS) {
    const o = msg(l).onboarding;
    // 새 말은 이름공간의 끝에, 같은 차례로
    assert.deepEqual(Object.keys(o).slice(-KEYS.length), KEYS, l);
    for (const k of KEYS) {
      const text = typeof o[k] === 'function' ? o[k]({ areas: 'x' }) : o[k];
      assert.ok(text && (l === 'ko' || text !== (typeof ko[k] === 'function' ? ko[k]({ areas: 'x' }) : ko[k])), `${l}.${k}`);
      // 그냥 목록이다 — 똑똑한 기능처럼 부르지 않는다. 느낌표도 없다
      assert.doesNotMatch(text, /AI|인공지능|자동|추천|알고리즘|스마트|自動|おすすめ|スマート|smart|automatic|recommend|[!！]/i, `${l}.${k}`);
    }
    // 한 줄에 들게 짧게(미리보기 아래 13pt 한 줄)
    assert.ok([...o.goalAreasCaption].length <= 30 && [...o.goalAreasOff].length <= 24 && [...o.goalAreasOn].length <= 24, l);
  }
  // 한국어의 '맞추다'는 쓰지 않는다(예전 동기화의 말 — tests/wording)
  for (const k of KEYS) assert.doesNotMatch(typeof ko[k] === 'function' ? ko[k]({ areas: 'x' }) : ko[k], /맞추|맞춰|맞췄|맞출|맞춘/, k);
});

// ── 흐름 ─────────────────────────────────────────────────────────────────────

test('스모크 장면 · 기기 흐름: 예시 목표의 영역을 보고, 기기 흐름은 기본 영역으로 돌려놓고 시작한다', () => {
  // 웹 스모크(x-i): 예시를 누른 뒤 목표에 맞는 영역 → 기본 영역으로 → 목표에 맞는 영역으로 → 그 영역으로 시작한 표
  const scene = src('scripts/smoke/x-i.js');
  assert.match(scene, /const pack = predictedPack\(o\.ex1\);\s*const fitted = pack \? packAreas\(pack, h\.lang\)\.map\(\(a\) => a\.name\) : null;/);
  assert.match(scene, /await seen\(o\.goalAreasCaption, [^)]*\);\s*await previewSays\(fitted, [^)]*\);/);
  assert.match(scene, /await h\.tap\(h\.TID\.onbPredictedOff\);\s*await h\.settle\(\);\s*await seen\(o\.defaultAreas, [^)]*\);\s*await previewSays\(seedTitles\(h\.lang\), [^)]*\);/);
  assert.match(scene, /await h\.tap\(h\.TID\.onbPredicted\);\s*await h\.settle\(\);\s*await previewSays\(fitted, [^)]*\);/);
  assert.match(scene, /await h\.tap\(h\.TID\.onbStart\);/);
  assert.ok(scene.indexOf('h.TID.onbStart') < scene.indexOf("fill('')"), '목표 없이 시작하는 길은 그 뒤에 그대로');
  // 기기 흐름(Maestro): 예시 → (기본 영역으로) → 시작 — 뒤의 흐름은 예전처럼 기본 여덟 영역의 표에서 돈다
  const flow = src('.maestro/common/onboard.yaml');
  assert.match(flow, /id: "onb-sample"\s+optional: true\s+#[^\n]*\n- tapOn:\s+id: "onb-predicted-off"\s+optional: true\s+- tapOn:\s+id: "onb-start"/);
  assert.match(src('docs/v2/device-tests.md'), /onboard\.yaml\s+goal → \(next\) → \(sample\) → \(default areas: onb-predicted-off\) → start/);
});

// ── 새 표(한 해 마무리) ──────────────────────────────────────────────────────

test('새 표: 빈 표에 여덟 영역을 넘기면 그 영역으로 연다 — 실천은 비우고, 영역을 정한 표로', () => {
  const NOW = new Date(2026, 11, 20, 21, 0);
  const d = { ...blankDoc(), onboarded: true, centerGoal: '건강한 한 해', chartStart: '2026-01-05', themes: sampleThemes(new Date(2026, 0, 5)) };
  const themes = planThemes('marathon', 'ko');
  const n = startNewChart(d, 'blank', NOW, { goal: MARATHON, note: '', time: 1, themes });
  assert.deepEqual(n.themes.map((t) => t.title), packAreas('marathon', 'ko').map((a) => a.name));
  assert.deepEqual(n.themes.map((t) => [t.color, t.icon]), themes.map((t) => [t.color, t.icon]));
  assert.ok(n.themes.every((t) => t.actions.length === 8 && t.actions.every((a) => a.text === '' && !a.done)));
  assert.equal(n.areasSet, true);
  assert.equal(n.centerGoal, MARATHON);
  assert.equal(n.archives.length, 1, '지금 표는 보관함에');
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(n))), n, '저장했다 읽어도 같다');
  // 넘겨받은 영역에 실천이 적혀 있어도 새 표의 칸은 비운다
  const written = themes.map((t, i) => (i === 0 ? { ...t, actions: t.actions.map((a) => ({ ...a, text: '적힌 글', done: true })) } : t));
  assert.ok(startNewChart(d, 'blank', NOW, { goal: '', note: '', time: 1, themes: written }).themes[0].actions.every((a) => a.text === '' && !a.done));
  // 넘기지 않으면(또는 여덟이 아니면) 예전 그대로 기본 영역 · 영역은 아직 정하지 않은 표
  for (const opts of [{}, { themes: undefined }, { themes: themes.slice(0, 7) }, { themes: [] }]) {
    const blank = startNewChart(d, 'blank', NOW, { goal: '', note: '', time: 1, ...opts });
    assert.deepEqual(blank.themes, scaffoldThemes());
    assert.equal(blank.areasSet, false);
  }
  // 빈 표가 아니면 넘긴 영역을 쓰지 않는다 — 고른 대로 지금 표의 영역을 잇는다
  for (const mode of ['continue', 'areas']) {
    const kept = startNewChart(d, mode, NOW, { goal: '', note: '', time: 1, themes });
    assert.deepEqual(kept.themes.map((t) => t.title), d.themes.map((t) => t.title), mode);
    assert.deepEqual(kept, startNewChart(d, mode, NOW, { goal: '', note: '', time: 1 }), mode);
  }
});

test('새 표 쪽: 빈 표를 고르면 새 목표(비우면 지금 목표)에 맞는 영역을 권한다 — 같은 훅 · 같은 글 링크', () => {
  const yc = src('src/overlays/YearClose.tsx');
  // 빈 표일 때만 목표를 넘긴다 — 다른 것을 고르면 권하지 않고, 화면 읽기로도 알리지 않는다
  assert.match(yc, /const blankGoal = \(x: NewChartMode\) => \(x === 'blank' \? goal\.trim\(\) \|\| doc\.centerGoal\.trim\(\) : ''\);/);
  assert.match(yc, /const plan = usePlanAreas\(blankGoal\(mode\), null, NO_AREAS, mode === 'blank'\);/);
  // 고르자마자 따른다(타자가 멈추기를 기다리는 것은 목표를 적을 때만)
  assert.match(yc, /onMode=\{\(x\) => \{ tap\(\); setMode\(x\); plan\.settle\(blankGoal\(x\)\); \}\}/);
  // 시작: 지금 적힌 목표의 묶음으로 — 그 여덟 영역을 넘긴다
  assert.match(yc, /const pack = plan\.packFor\(blankGoal\(mode\)\);\s*if \(!startNewChart\(mode, \{ goal, note, \.\.\.\(pack \? \{ themes: planThemes\(pack\) \} : \{\}\) \}\)\) \{/);
  // 목표 칸 아래: 여덟 이름 한 줄(돌려놓았으면 기본 영역이라는 말)과 글 링크 하나 — 상자 · 칩 없이
  const page = yc.slice(yc.indexOf('function NewPage('), yc.indexOf('function StartPage('));
  assert.match(page, /\{fit\.swap && \(\s*<View style=\{\{ marginTop: 16, alignItems: 'flex-start', gap: 8 \}\}>/);
  assert.match(page, /fit\.swap === 'default' \? m\.onboarding\.goalAreasSay\(\{ areas: fit\.names\.join\(m\.chart\.sep\) \}\) : m\.onboarding\.defaultAreas/);
  assert.match(page, /<PlanAreasLink M=\{M\} swap=\{fit\.swap\} onPress=\{onSwap\} \/>/);
  assert.ok(page.indexOf('{m.year.goalHint}</Text>') < page.indexOf('{fit.swap && ('), '목표 칸의 안내 아래');
  // 마무리 쪽의 요약도 그대로 말한다
  assert.match(yc, /fitted=\{plan\.view\.from === 'goal'\}/);
  assert.match(yc, /const t = fitted \? \{ title: m\.year\.modeBlank, sub: m\.year\.blankFitted \} : modeText\(m, mode\);/);
  assert.equal(msg('ko').year.blankFitted, '목표에 맞는 영역으로 시작해요');
  for (const l of LANGS) {
    const y = msg(l).year;
    assert.equal(Object.keys(y).pop(), 'blankFitted', l);
    assert.ok(y.blankFitted && (l === 'ko' || y.blankFitted !== msg('ko').year.blankFitted), l);
  }
  // 저장소는 영역을 그대로 넘긴다
  const store = src('src/store/MandaratContext.tsx');
  assert.match(store, /\(mode: NewChartMode, opts: \{ goal: string; note: string; themes\?: readonly Theme\[\] \}\): boolean => \{\s*const next = nextChart\(latest\.current, mode, new Date\(\), opts\);/);
});

test('묶음마다 여덟 영역이 서로 다르다 — 미리보기에 같은 이름이 둘 놓이지 않는다', () => {
  for (const p of PACKS) {
    assert.equal(new Set(p.groups).size, 8, p.id);
    for (const l of LANGS) {
      const names = packAreas(p.id, l).map((a) => a.name);
      if (names.every((n) => WRITTEN.some(([wl, , wn]) => wl === l && wn === n))) assert.equal(new Set(names).size, 8, `${l} ${p.id}: ${names.join(' · ')}`);
    }
  }
});
