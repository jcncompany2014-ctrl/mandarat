// 앱스토어 평가 요청 — 언제 묻는지(lib/reviewAsk), 어떻게 청하는지(lib/reviewPrompt), 어디서 부르는지(navigation/Root).
// 조르지 않는다: 오늘을 마감한 사람에게, 다섯 날을 마감해 본 뒤에, 한 판에 한 번, 화면을 옮겨 왔을 때만.
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const { shouldAskReview, REVIEW_MIN_CLOSED, REVIEW_WAIT } = require('../src/lib/reviewAsk');
const { STORE_KEYS } = require('../src/lib/contracts');

const ROOT = path.join(__dirname, '..');
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TODAY = '2026-10-14';
const days = (n, from = 13) => Array.from({ length: n }, (_, i) => `2026-10-${String(from - i).padStart(2, '0')}`);

test('묻는 때: 오늘을 마감했고, 마감한 날이 다섯 번 이상이고, 이 판에서 아직 묻지 않았다', () => {
  assert.equal(REVIEW_MIN_CLOSED, 5);
  const ok = { closedDays: [...days(4), TODAY], today: TODAY, askedVersion: null, version: '1.1.0' };
  assert.equal(shouldAskReview(ok), true);
  // 오늘은 아직 마감하지 않았다 — 지난 날을 아무리 많이 마감했어도 묻지 않는다
  assert.equal(shouldAskReview({ ...ok, closedDays: days(30) }), false);
  // 마감해 본 날이 모자란다
  assert.equal(shouldAskReview({ ...ok, closedDays: [...days(3), TODAY] }), false);
  assert.equal(shouldAskReview({ ...ok, closedDays: [TODAY] }), false);
  assert.equal(shouldAskReview({ ...ok, closedDays: [] }), false);
  assert.equal(shouldAskReview({ ...ok, closedDays: undefined }), false);
  // 같은 날이 여러 번 적혀 있어도 한 날이다
  assert.equal(shouldAskReview({ ...ok, closedDays: [TODAY, TODAY, TODAY, TODAY, TODAY] }), false);
  // 앞날(시계를 돌렸던 기기)은 세지 않는다
  assert.equal(shouldAskReview({ ...ok, closedDays: ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', TODAY] }), false);
});

test('한 판에 한 번: 이 판에서 물었으면 다시 묻지 않고, 다음 판에서는 다시 묻는다', () => {
  const s = { closedDays: [...days(9), TODAY], today: TODAY, version: '1.1.0' };
  assert.equal(shouldAskReview({ ...s, askedVersion: '1.1.0' }), false);
  assert.equal(shouldAskReview({ ...s, askedVersion: '1.0.0' }), true);
  assert.equal(shouldAskReview({ ...s, askedVersion: null }), true);
});

test('청하기: iPhone · iPad에서만, 쓸 수 있을 때만, 물은 판을 먼저 적고, 실패해도 앱은 그대로 간다', () => {
  const s = src('src/lib/reviewPrompt.ts');
  assert.match(s, /Platform\.OS !== 'ios'/);
  assert.match(s, /from 'expo-store-review'/);
  assert.equal(STORE_KEYS.review, 'mandarat:review:v1');
  const order = ['AsyncStorage.getItem(STORE_KEYS.review)', 'StoreReview.isAvailableAsync()', 'AsyncStorage.setItem(STORE_KEYS.review, APP_VERSION)', 'StoreReview.requestReview()'].map((x) => s.indexOf(x));
  assert.ok(order.every((n) => n > 0), '네 단계가 모두 있다');
  assert.deepEqual([...order].sort((a, b) => a - b), order, '읽기 → 쓸 수 있는지 → 적기 → 청하기');
  assert.match(s, /catch \{\s*return false;\s*\}/, '던지지 않는다');
  // 물은 판은 기기에만 — 문서 · 백업에 들어가지 않는다
  for (const f of ['src/types.ts', 'src/data/defaults.ts', 'src/lib/backup.ts']) assert.doesNotMatch(src(f), /mandarat:review|STORE_KEYS\.review/, f);
});

test('부르는 곳은 하나: 홈 · 통계로 옮겨 왔을 때만 — 켤 때나 버튼에서는 청하지 않는다', () => {
  const root = src('src/navigation/Root.tsx');
  assert.match(root, /<ReviewAsk \/>/);
  const fn = root.slice(root.indexOf('function ReviewAsk()'), root.indexOf('function Milestones()'));
  assert.match(fn, /from === screen \|\| anyOpen \|\| \(screen !== 'dashboard' && screen !== 'stats'\)/);
  assert.match(fn, /setTimeout\(\(\) => \{ void askReviewIfDue\(closed, dateKey\(\)\); \}, REVIEW_WAIT\)/);
  assert.match(fn, /return \(\) => clearTimeout\(t\)/);
  assert.ok(REVIEW_WAIT >= 500 && REVIEW_WAIT <= 2000);
  // 다른 곳에서는 부르지 않는다
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(dir, e.name)] : []));
  const users = walk(path.join(ROOT, 'src')).filter((f) => /askReviewIfDue|expo-store-review/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(ROOT, f)).sort();
  assert.deepEqual(users, ['src/lib/reviewPrompt.ts', 'src/navigation/Root.tsx']);
});

test('모듈: expo-store-review는 이 Expo 판이 정한 버전', () => {
  const pkg = JSON.parse(src('package.json'));
  const bundled = JSON.parse(src('node_modules/expo/bundledNativeModules.json'));
  assert.equal(pkg.dependencies['expo-store-review'], bundled['expo-store-review']);
});
