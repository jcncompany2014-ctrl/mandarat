// 정규식이 기기의 엔진(Hermes)에서도 받아들여지는가.
// 문장 읽기의 낱말 목록은 new RegExp(...)로 짜여, 앱을 빌드할 때는 확인되지 않고 기기에서 처음 만들어진다 —
// 노드(V8)에서는 되지만 Hermes가 받지 않는 문법이 섞이면 시험은 모두 통과하고 앱만 그 자리에서 멈춘다.
// 여기서 읽는 길이 만드는 정규식을 모두 모아, 앱을 빌드할 때 쓰는 Hermes 컴파일러(node_modules/hermes-compiler)로 문법을 확인한다.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const DIR = { darwin: 'osx-bin', linux: 'linux64-bin', win32: 'win64-bin' }[process.platform];
const HERMESC = DIR
  ? path.join(__dirname, '..', 'node_modules', 'hermes-compiler', 'hermesc', DIR, process.platform === 'win32' ? 'hermesc.exe' : 'hermesc')
  : '';

// 모듈을 부르기 전에 — new RegExp(...) · RegExp(...)로 만드는 정규식을 모두 적어 둔다
const seen = new Set();
const Native = RegExp;
const note = (r) => { seen.add(`/${r.source}/${r.flags}`); return r; };
global.RegExp = new Proxy(Native, {
  construct: (t, args) => note(new t(...args)),
  apply: (t, _this, args) => note(t(...args)),
});
require('./register');

/** 내보낸 값 속의 정규식(리터럴 포함)도 함께 */
function walk(v, depth = 0, done = new Set()) {
  if (!v || depth > 6 || done.has(v)) return;
  if (v instanceof Native) { note(v); return; }
  if (typeof v !== 'object' && typeof v !== 'function') return;
  done.add(v);
  if (v instanceof Map) { for (const [a, b] of v) { walk(a, depth + 1, done); walk(b, depth + 1, done); } return; }
  if (v instanceof Set || Array.isArray(v)) { for (const x of v) walk(x, depth + 1, done); return; }
  for (const k of Object.keys(v)) walk(v[k], depth + 1, done);
}

const SAMPLES = {
  ko: ['주 3회 헬스', '매일 물 2L 마시기', '체중 70kg 이하 · 체지방 15% 미만', '책 24권 읽기', '월 50만원 저축', '월수금 러닝', '10km 50분 안에 완주', '토익 900점', '올해 10kg 감량', '감사한 마음 갖기', '6월까지 자격증 따기', '주 3회 헬스 + 하루 1만보', '72kg에서 65kg까지', '야식 주 1회 이하'],
  ja: ['週3回ジム', '毎日水を2L飲む', '体重を5kg減らす', '本を24冊読む', '月5万円貯金', '月・水・金にランニング', 'TOEIC 800点', 'ジム週2', '残業を月20時間以内にする', '感謝の気持ちを持つ', '6月までに資格を取る', '月〜金は弁当', '年収100万円アップ', '3回/週'],
  en: ['Gym 3 times a week', 'Drink 2L of water every day', 'Weigh under 70 kg', 'Read 24 books', 'Save $500 a month', 'Run on Mon, Wed and Fri', 'TOEFL 100', 'Lose 10 lb by June', 'Be kind to myself', 'Get certified by June', 'Run 5K in under 25 minutes', 'From 180 lb to 165 lb', 'Gym 3x a week + 10,000 steps a day', 'No more than 2 drinks a week'],
};

test('문장 읽기 · 권하기가 만드는 정규식은 모두 Hermes 문법에 맞는다', { skip: !HERMESC || !fs.existsSync(HERMESC) ? 'Hermes 컴파일러가 없다(node_modules/hermes-compiler)' : false }, () => {
  for (const l of ['ko', 'ja', 'en']) {
    for (const f of ['goalText.data', 'kindSuggest.data', 'examples.data']) walk(require(`../src/i18n/${l}/${f}`));
  }
  for (const f of ['goalText', 'kindSuggest', 'plan', 'coach', 'labelFit', 'targets', 'splitCells']) walk(require(`../src/lib/${f}`));
  const { suggestKind } = require('../src/lib/kindSuggest');
  const { analyzeAction } = require('../src/lib/coach');
  const { matchPack, groupForArea } = require('../src/lib/plan');
  const now = new Date(2026, 9, 14);
  // 읽는 길을 실제로 지나 함수 안에서 만드는 정규식도 모은다(앱 언어 셋 × 글의 언어 셋)
  for (const l of ['ko', 'ja', 'en']) {
    for (const texts of Object.values(SAMPLES)) {
      for (const t of texts) {
        suggestKind(t, l, now);
        analyzeAction(t);
        matchPack(t);
        groupForArea(t);
      }
    }
  }
  assert.ok(seen.size > 200, `모은 정규식이 너무 적다(${seen.size}) — 모으는 길이 끊겼다`);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hermes-regex-'));
  try {
    const src = path.join(dir, 'all.js');
    const list = [...seen];
    fs.writeFileSync(src, `${list.map((lit, i) => `var r${i} = ${lit};`).join('\n')}\n`);
    const r = spawnSync(HERMESC, ['-emit-binary', '-out', path.join(dir, 'all.hbc'), src], { encoding: 'utf8' });
    const errors = `${r.stderr ?? ''}${r.stdout ?? ''}`.split('\n').filter((line) => /error:/.test(line));
    assert.equal(r.status, 0, `Hermes가 받지 않는 정규식이 있다:\n${errors.slice(0, 10).join('\n')}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
