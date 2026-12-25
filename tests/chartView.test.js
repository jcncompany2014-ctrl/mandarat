// 글 지도 — 만다라트 탭에서 81칸에 적은 글을 한눈에(지도 아래 '글자로 보기').
// 보기는 기기마다 기억한다(lib/chartView) · 지도는 L3(틈을 좁히고 화면 여백을 8까지 넘긴다) · 실천 글은 9 · 8 · 7pt 4줄까지.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');

// AsyncStorage는 Node에서 읽을 수 없다 — 메모리 저장소로 바꿔 끼운다
const mem = new Map();
let failWrite = false;
const fakeStorage = {
  getItem: async (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: async (k, v) => { if (failWrite) throw new Error('disk full'); mem.set(k, v); },
};
const origLoad = Module._load;
Module._load = function load(request, ...rest) {
  if (request === '@react-native-async-storage/async-storage') return { __esModule: true, default: fakeStorage };
  return origLoad.call(this, request, ...rest);
};

const V = require('../src/lib/chartView');
const { STORE_KEYS } = require('../src/lib/contracts');
const G = require('../src/components/chart/geometry');
const { textWidth, PRETENDARD_GLYPHS } = require('../src/lib/labelFit');

const ROOT = path.join(__dirname, '..');
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('보기: 색 지도가 기본, 저장된 글은 아는 값만 읽는다', () => {
  assert.equal(V.DEFAULT_CHART_VIEW, 'colour');
  assert.equal(V.parseChartView('colour'), 'colour');
  assert.equal(V.parseChartView('text'), 'text');
  for (const bad of [null, undefined, '', 'TEXT', 'L3', 1, {}, 'color']) assert.equal(V.parseChartView(bad), null, String(bad));
  assert.equal(V.otherChartView('colour'), 'text');
  assert.equal(V.otherChartView('text'), 'colour');
});

test('보기: 기기에 적어 두고 다음에 그대로 읽는다 — 문서 · 백업과 따로', async () => {
  assert.equal(STORE_KEYS.chartView, 'mandarat:chartView:v1');
  mem.clear();
  V.resetChartView();
  assert.equal(await V.readChartView(), 'colour', '적은 적이 없으면 색 지도');
  await V.writeChartView('text');
  assert.equal(mem.get(STORE_KEYS.chartView), 'text');
  // 앱을 다시 켠 것처럼
  V.resetChartView();
  assert.equal(await V.readChartView(), 'text');
  // 모르는 값이 적혀 있으면 색 지도
  mem.set(STORE_KEYS.chartView, 'grid');
  V.resetChartView();
  assert.equal(await V.readChartView(), 'colour');
  // 문서 · 백업 · 동기화에는 들어가지 않는다
  for (const f of ['src/types.ts', 'src/data/defaults.ts', 'src/lib/syncProject.ts', 'src/lib/backup.ts']) {
    if (fs.existsSync(path.join(ROOT, f))) assert.doesNotMatch(src(f), /chartView/, f);
  }
});

test('보기: 읽는 사이에 고르면 고른 것이 이긴다 · 적지 못해도 이번 실행에서는 고른 대로', async () => {
  mem.clear();
  mem.set(STORE_KEYS.chartView, 'colour');
  V.resetChartView();
  const reading = V.readChartView();
  await V.writeChartView('text');
  assert.equal(await reading, 'text');
  assert.equal(await V.readChartView(), 'text');
  failWrite = true;
  try {
    await V.writeChartView('colour');
    assert.equal(await V.readChartView(), 'colour');
  } finally {
    failWrite = false;
  }
});

test('글 지도의 자리(L3): 틈을 좁혀 칸이 넓다 — 393pt 폰에서 칸 38pt, 칸과 틈이 폭을 빈틈없이 채운다', () => {
  assert.deepEqual(G.MAP_L3, { base: 374, blockGap: 7, cellGap: 2.5, radius: 5, margin: 8, max: 640 });
  for (const [win, ratio] of [[320, 2], [375, 2], [375, 3], [393, 3], [402, 3], [440, 3]]) {
    const width = win - 2 * G.MAP_L3.margin;
    const g = G.mapGeometry({ level: 'L3', width, ratio });
    const l2 = G.mapGeometry({ level: 'L2', width: win - 48, ratio });
    assert.equal(g.level, 'L3');
    assert.equal(g.cells.length, 9);
    // 칸 + 틈 = 바깥 폭
    const sum = g.cells.reduce((s, c) => s + c, 0) + 6 * g.cellGap + 2 * g.blockGap;
    assert.ok(Math.abs(sum - g.size) < 0.01, `${win}: ${sum} ≠ ${g.size}`);
    assert.ok(Math.abs(g.pos[8] + g.cells[8] - g.size) < 0.01, `${win}: 마지막 칸이 끝에 닿는다`);
    // 색 지도보다 칸이 넓다(같은 화면에서)
    assert.ok(g.nominal > l2.nominal + 3, `${win}: ${g.nominal} vs ${l2.nominal}`);
    // 기기 픽셀에 맞는다
    for (const c of g.cells) assert.ok(Math.abs(c * ratio - Math.round(c * ratio)) < 1e-6, `${win}: 칸 ${c}`);
    // 블록 아홉의 누르는 자리가 지도를 덮는다
    assert.equal(g.blocks.length, 9);
    assert.ok(Math.abs(g.blocks[8].x + g.blocks[8].w - g.size) < 0.01);
  }
  const g = G.mapGeometry({ level: 'L3', width: 377, ratio: 3 });
  assert.ok(g.nominal > 38 && g.nominal < 39.5, String(g.nominal));
});

test('글 지도의 글자 배율: 칸 42pt 아래는 그대로, 넓으면 칸에 비례해 1.4배까지(0.05 단위)', () => {
  for (const n of [0, 30, 36.5, 38.7, 41.9, NaN]) assert.equal(G.mapTextScale(n), 1, String(n));
  assert.equal(G.mapTextScale(43.6), 1.15);
  assert.equal(G.mapTextScale(47.5), 1.25);
  assert.equal(G.mapTextScale(61), 1.4);
  assert.equal(G.mapTextScale(120), 1.4);
  let prev = 1;
  for (let n = 30; n <= 80; n += 0.5) {
    const k = G.mapTextScale(n);
    assert.ok(k >= prev, `${n}: 줄어들지 않는다`);
    assert.ok(Math.abs(k * 20 - Math.round(k * 20)) < 1e-9, `${n}: 0.05 단위`);
    prev = k;
  }
});

test('실천 글 맞추기(cell): 9 · 8 · 7pt, 4줄까지 — 짧은 글은 9pt, 긴 글은 줄여서 다 담고, 넘치면 말줄임표', () => {
  assert.deepEqual(G.MAP_LABEL.cell, { sizes: [9, 8, 7], maxLines: 4, tracking: -0.03 });
  const c = G.mapGeometry({ level: 'L3', width: 377, ratio: 3 }).cells[0];
  const w = c - 2 * G.MAP_LABEL.pad;
  const fits = (lab, l) => {
    for (const line of lab.text.split('\n')) {
      assert.ok(textWidth(line.replace(/\u00a0/g, ' '), lab.fs, PRETENDARD_GLYPHS, l) <= w + 0.01, `'${line}' ${lab.fs}pt가 칸을 넘는다`);
    }
    assert.ok(lab.lines <= 4 && lab.lines * lab.lh <= c + 0.01, `${lab.lines}줄 × ${lab.lh}`);
  };
  // 짧은 글 — 가장 큰 9pt
  for (const [t, l] of [['주 3회 운동', 'ko'], ['물 2L', 'ko'], ['이력서 갱신', 'ko'], ['週3回の運動', 'ja'], ['Water 2 L', 'en']]) {
    const lab = G.mapLabel(t, 'cell', c, c, l);
    assert.equal(lab.fs, 9, t);
    assert.equal(lab.cut, false, t);
    assert.equal(lab.text.replace(/[\n\u00a0 -]/g, ''), t.replace(/[ -]/g, ''), `${t}: 글자를 잃지 않는다`);
    fits(lab, l);
  }
  // 긴 글 — 줄여서 다 담는다
  for (const [t, l] of [['체지방 9% 미만 • 근육량 31kg 이상', 'ko'], ['포트폴리오 사이트 새로 만들기', 'ko'], ['体脂肪率9%未満・筋肉量31kg以上', 'ja'], ['Rebuild my portfolio site', 'en']]) {
    const lab = G.mapLabel(t, 'cell', c, c, l);
    assert.equal(lab.cut, false, t);
    assert.ok(lab.fs >= 7 && lab.fs <= 9, `${t}: ${lab.fs}`);
    assert.equal(lab.text.replace(/[\n\u00a0 -]/g, ''), t.replace(/[ -]/g, ''), `${t}: 글자를 잃지 않는다`);
    fits(lab, l);
  }
  // 칸에 다 들지 않는 글 — 가장 작은 크기로 4줄, 끝은 말줄임표
  for (const [t, l] of [['매일 아침 여섯 시에 일어나서 삼십 분 동안 한강을 따라 달리고 스트레칭까지 하기', 'ko'], ['Wake at 6 and run for 30 minutes every morning before work', 'en']]) {
    const lab = G.mapLabel(t, 'cell', c, c, l);
    assert.equal(lab.cut, true, t);
    assert.equal(lab.fs, 7, t);
    assert.ok(lab.text.endsWith('…'), t);
    fits(lab, l);
  }
  // 빈 글
  assert.equal(G.mapLabel('   ', 'cell', c, c, 'ko').lines, 0);
  // 넓은 칸(아이패드)에서는 줄은 그대로 나누고 글자만 키운다
  const big = G.mapGeometry({ level: 'L3', width: 578, ratio: 2 }).cells[0];
  const k = G.mapTextScale(big);
  assert.equal(k, 1.4);
  const lab = G.scaleMapLabel('주 3회 운동', 'cell', big, big, k, 'ko');
  assert.ok(Math.abs(lab.fs - 9 * 1.4) < 1e-9);
});

test('ColourMap: 글 지도(L3)는 81칸의 글을 모두 — 실천 글은 먹, 글이 바뀌면 다시 그리고, 대비 증가에서는 달성한 글에 가운뎃줄', () => {
  const map = src('src/components/chart/ColourMap.tsx');
  assert.match(map, /const L3 = level === 'L3';/);
  assert.match(map, /if \(!L2 && !L3\) return \[\];/);
  // 실천 칸까지(빈 표는 이름만)
  assert.match(map, /\.filter\(\(c\) => \(L3 && !blank \? true : c\.kind !== 'action'\) && c\.text\.trim\(\)\)/);
  assert.match(map, /const kind: MapTextKind = c\.kind === 'core' \? 'core' : c\.kind === 'action' \? 'cell' : 'head';/);
  // mapKey는 상태만 본다 — 글 지도는 실천 글도 비교 값에 넣는다
  assert.match(map, /const words = L3 \? themes\.map\(\(t\) => t\.actions\.map\(\(a\) => a\.text\)\.join\('\\u0001'\)\)\.join\('\\n'\) : '';/);
  assert.match(map, /\[key, names, words, goal, todayKeys\]/);
  assert.match(map, /const wide = L3 \? mapTextScale\(fit\.nominal\) : 1;/);
  assert.match(map, /color=\{t\.kind === 'core' \? P\.onCore : t\.kind === 'cell' \? P\.ink : P\.onDye\}/);
  assert.match(map, /strike=\{more && t\.kind === 'cell' && t\.c\.state === 'done' && !tokens\}/);
  assert.match(map, /const LABEL_ROLE = \{ core: ROLE\.mapCore, head: ROLE\.mapHead, cell: ROLE\.mapCell \} as const;/);
  // 펜 체크는 색 지도만(글 위에 겹치지 않게)
  assert.match(map, /more && L2 && !tokens && !blank/);
  // 블록 단추 · 화면 읽기는 색 지도와 같다(블록 아홉)
  assert.match(map, /blockLabels\?\.map/);
});

test('만다라트 탭: 지도 아래 오른쪽의 글 단추로 보기를 바꾼다 — 처음 화면에는 없고, 글 지도는 화면 여백을 8까지 넘긴다', () => {
  const f = src('src/screens/FullGrid.tsx');
  assert.match(f, /const text = view === 'text';/);
  assert.match(f, /const measure = text \? Math\.max\(0, winW - MAP_L3\.margin \* 2\) : body;/);
  assert.match(f, /const mapW = Math\.floor\(Math\.min\(fitW, text \? MAP_L3\.max : MAP_MAX\)\);/);
  assert.match(f, /const mapLeft = PixelRatio\.roundToNearestPixel\(\(body - mapW\) \/ 2\);/);
  assert.match(f, /label=\{text \? m\.chart\.viewColour : m\.chart\.viewText\}/);
  assert.match(f, /onPress=\{\(\) => onView\(text \? 'colour' : 'text'\)\}/);
  assert.match(f, /testID=\{TID\.gridView\}/);
  assert.match(f, /role="button"/);
  const g = src('src/screens/GridScreen.tsx');
  assert.match(g, /const view = useChartView\(\);/);
  assert.match(g, /void writeChartView\(v\);/);
  assert.match(g, /announce\(v === 'text' \? m\.chart\.viewTextSay : m\.chart\.viewColourSay\);/);
  assert.match(g, /view=\{start \? 'colour' : view\}\s+onView=\{start \? undefined : pickView\}/);
  // 앱이 뜨자마자 읽어 둔다 — 탭이 열릴 때 색 지도였다가 바뀌지 않게
  assert.match(g, /\nvoid readChartView\(\);\n/);
  assert.equal(require('../src/lib/testIds').TID.gridView, 'grid-view');
});

test('말: 세 언어 모두 두 보기의 이름과 읽는 말이 있고 서로 다르다', () => {
  for (const l of ['ko', 'ja', 'en']) {
    const m = require(`../src/i18n/${l}/chart`).default;
    for (const k of ['viewText', 'viewColour', 'viewTextSay', 'viewColourSay']) {
      assert.equal(typeof m[k], 'string', `${l}.${k}`);
      assert.ok(m[k].trim().length > 0, `${l}.${k}`);
    }
    assert.notEqual(m.viewText, m.viewColour, l);
    assert.notEqual(m.viewTextSay, m.viewColourSay, l);
  }
  assert.equal(require('../src/i18n/ko/chart').default.viewText, '글자로 보기');
});
