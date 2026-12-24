// 영역 낱칸의 이름 맞추기 — 한 줄 → 한 줄 안에서 줄이기 → 두 줄. 기기가 글자를 줄이지 못해도(웹) 같은 모습
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chipFit } = require('../src/lib/chipFit');
const { AREA, DYE } = require('../src/components/kit/metrics');
const { ROLE } = require('../src/theme/type');

// 393pt 화면의 담기 시트: 묶음 폭 329 → 낱칸의 글 자리
const avail = (rowW) => (rowW - AREA.gap * (AREA.cols - 1)) / AREA.cols - 2 * AREA.padX - DYE.size - DYE.gap;
const fit = (name, l, rowW = 329) => chipFit(name, avail(rowW), ROLE.area.fontSize, ROLE.area.lineHeight, AREA.minScale, l);

test('짧은 이름은 그대로 한 줄 14pt', () => {
  for (const [name, l] of [['건강', 'ko'], ['자기계발', 'ko'], ['Sleep', 'en'], ['Running', 'en'], ['睡眠', 'ja'], ['筋トレ', 'ja']]) {
    assert.deepEqual(fit(name, l), { text: name, fs: 14, lh: 18, lines: 1 }, name);
  }
});

test('조금 넘치는 이름은 한 줄 안에서 줄인다 — 70% 아래로는 가지 않는다', () => {
  const f = fit('Flexibility', 'en');
  assert.equal(f.lines, 1);
  assert.equal(f.text, 'Flexibility');
  assert.ok(f.fs < 14 && f.fs >= 14 * AREA.minScale, String(f.fs));
});

test('70%로도 넘치는 이름은 끊을 수 있는 자리에서 두 줄로 — 띄어쓰기 · 가나 사이', () => {
  const h = fit('Health checks', 'en');
  assert.deepEqual([h.text, h.lines], ['Health\nchecks', 2]);
  assert.ok(h.fs <= 12 && h.fs >= 14 * AREA.minScale);
  assert.ok(h.lh * 2 <= AREA.h, '두 줄이 낱칸 높이에 든다');
  const c = fit('Creative work', 'en');
  assert.deepEqual([c.text, c.lines], ['Creative\nwork', 2]);
  const j = fit('ウェイトトレーニング', 'ja');
  assert.equal(j.lines, 2);
  assert.equal(j.text.replace('\n', ''), 'ウェイトトレーニング');
  // 작은 가나 · 장음은 줄 머리에 오지 않는다
  assert.doesNotMatch(j.text, /\n[ーァィゥェォッャュョ]/);
});

test('띄어쓰기 없는 긴 영문 낱말은 붙임표로 두 조각 — 지도 칸과 같은 자리', () => {
  const r = fit('Relationships', 'en');
  assert.deepEqual([r.text, r.lines], ['Relation-\nships', 2]);
  const m = fit('Mindfulness', 'en');
  assert.equal(m.lines, 2);
  assert.match(m.text, /^[A-Za-z]+-\n[a-z]+$/);
  assert.equal(m.text.replace('-\n', ''), 'Mindfulness');
});

test('두 조각으로도 안 드는 낱말은 가장 작은 한 줄로 둔다(끝은 그리는 쪽이 줄인다)', () => {
  const f = fit('Pneumonoultramicroscopicsilicovolcanoconiosis', 'en');
  assert.deepEqual([f.lines, f.fs], [1, Math.floor(14 * AREA.minScale * 10) / 10]);
});

test('폭을 재기 전(0)에는 손대지 않는다 · 앱이 주는 영어 · 일본어 영역 이름은 모두 잘리지 않는다', () => {
  assert.deepEqual(chipFit('Health checks', 0, 14, 18, 0.7, 'en'), { text: 'Health checks', fs: 14, lh: 18, lines: 1 });
  const { textWidth, PRETENDARD_GLYPHS } = require('../src/lib/labelFit');
  const cut = [];
  for (const l of ['en', 'ja', 'ko']) {
    const dir = path.join(__dirname, '..', 'src/i18n', l, 'plan');
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.data.ts') || f.startsWith('packs')) continue;
      const mod = require(path.join(dir, f));
      for (const v of Object.values(mod)) for (const g of Object.values(v ?? {})) {
        if (!g || typeof g !== 'object' || typeof g.name !== 'string') continue;
        const r = fit(g.name, l);
        const widest = Math.max(...r.text.split('\n').map((s) => textWidth(s, r.fs, PRETENDARD_GLYPHS, l)));
        if (widest > avail(329)) cut.push(`${l}:${g.name}`);
      }
    }
  }
  assert.deepEqual(cut, []);
});

test('영역 고르기는 이 계산으로 그린다', () => {
  const s = fs.readFileSync(path.join(__dirname, '..', 'src/components/kit/AreaPicker.tsx'), 'utf8');
  assert.match(s, /const fit = chipFit\(name, avail, role\.fontSize \?\? AREA\.fs, role\.lineHeight \?\? AREA\.lh, AREA\.minScale, l\);/);
  assert.match(s, /numberOfLines=\{fit\.lines\}/);
  assert.equal(ROLE.area.fontSize, AREA.fs);
  assert.equal(ROLE.area.lineHeight, AREA.lh);
});

test('아주 좁은 낱칸: 자연스러운 자리가 작은 글씨에서라도 들면 그 자리에서 끊는다', () => {
  // 폭 40에서 'Mindf-/ulness'(11.5pt)가 아니라 'Mind-/fulness'
  const f = chipFit('Mindfulness', 40, 14, 18, 0.7, 'en');
  assert.equal(f.text, 'Mind-\nfulness');
  assert.equal(f.lines, 2);
});

test('아주 좁은 낱칸: 가장 작게 해도 넘치면 끊을 자리에서 두 줄(한 줄 말줄임보다 많이 보인다)', () => {
  const f = chipFit('My business', 34, 14, 18, 0.7, 'en');
  assert.equal(f.text, 'My\nbusiness');
  assert.equal(f.lines, 2);
  assert.equal(f.fs, 9.7);
  // 끊을 자리가 없는 이름은 가장 작은 한 줄 그대로
  const one = chipFit('체력', 4, 14, 18, 0.7, 'ko');
  assert.equal(one.lines, 1);
});

test('영문 낱말은 뜻 조각 앞에서 먼저 끊고, 소리 낼 수 없는 조각을 남기지 않는다', () => {
  const { hyphenTwo } = require('../src/components/chart/geometry');
  const count = (s) => s.length;
  // 뜻 조각(-ing · -ship · -ness) 앞 — Mee-ting · Frien-dships · Min-dfulness로 끊겼다
  for (const [word, w, head, tail] of [
    ['Meeting', 6, 'Meet-', 'ing'], ['Friendships', 8, 'Friend-', 'ships'], ['Mindfulness', 9, 'Mindful-', 'ness'],
    ['Investing', 8, 'Invest-', 'ing'], ['Leadership', 8, 'Leader-', 'ship'], ['Business', 6, 'Busi-', 'ness'],
    // 붙이며 겹친 자음은 사이에서(run-ning), 본디 겹자음은 뜻 조각 앞에서(spell-ing)
    ['Running', 6, 'Run-', 'ning'], ['Shopping', 6, 'Shop-', 'ping'], ['Spelling', 7, 'Spell-', 'ing'],
    // 뒤 조각이 영어 음절로 시작해야 한다 — Par-tner가 아니라 Part-ner
    ['Partner', 6, 'Part-', 'ner'], ['Network', 6, 'Net-', 'work'],
  ]) {
    assert.deepEqual(hyphenTwo(word, w, count, 'good'), [head, tail], word);
  }
  // 한 음절 낱말에는 자연스러운 자리가 없다 — St-rength · Frien-ds · Grow-th를 자연스럽다고 하지 않는다
  for (const [word, w] of [['Strength', 7], ['Friends', 6], ['Growth', 5], ['Spring', 5], ['Thoughts', 7]]) {
    assert.equal(hyphenTwo(word, w, count, 'good'), null, word);
  }
});

test('영어 기본 영역 이름은 지도 칸에서 소리 낼 수 없는 조각으로 끊기지 않는다', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { mapGeometry, mapLabel, mapLabelBox } = require('../src/components/chart/geometry');
  const dir = path.join(__dirname, '..', 'src', 'i18n', 'en', 'plan');
  const names = new Set();
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.data.ts') || f.startsWith('packs')) continue;
    for (const v of Object.values(require(path.join(dir, f)))) {
      for (const g of Object.values(v ?? {})) if (g && typeof g === 'object' && typeof g.name === 'string') names.add(g.name);
    }
  }
  assert.ok(names.size > 40, `영역 이름을 찾지 못했다(${names.size})`);
  const bad = [];
  // 아이폰 폭 393 · 430의 지도(양옆 24씩) — 375 폭은 'Friends' 하나가 한 줄에 들지 않아 따로 본다
  for (const width of [345, 382]) {
    const box = mapLabelBox(mapGeometry({ width, ratio: 1 }));
    for (const n of names) {
      const lab = mapLabel(n, 'head', box.w, box.h, 'en');
      for (const line of lab.text.split('\n')) {
        const piece = line.replace(/-$/, '');
        for (const word of piece.split(' ')) if (/^[A-Za-z]+$/.test(word) && !/[aeiouy]/i.test(word)) bad.push(`${n} → ${lab.text.replace(/\n/g, '|')} @${width}`);
      }
      assert.equal(lab.cut, false, `${n} @${width}`);
    }
  }
  assert.deepEqual(bad, []);
});
