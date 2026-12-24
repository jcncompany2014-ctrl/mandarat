// 거쳐 온 화면 — 설정에서 지난 표 보관함으로 건너갔다가 뒤로 가면 홈이 아니라 설정으로 돌아간다
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { viaOnGo } = require('../src/lib/navTrail');

const deep = (s) => s === 'detail' || s === 'settings' || s === 'year';

/** ui.tsx의 go · back과 같은 순서로 걷는 작은 흉내 — 규칙(viaOnGo)은 진짜 것을 쓴다 */
function walker(start = 'dashboard') {
  const st = { screen: start, ti: 0, from: null, via: null };
  const go = (s, ti = 0) => {
    if (deep(s) && !deep(st.screen)) st.from = st.screen;
    st.via = viaOnGo(st.screen, st.ti, s, st.via, deep);
    st.screen = s;
    st.ti = ti;
  };
  const back = () => {
    if (!deep(st.screen)) return;
    if (st.via) return go(st.via.screen, st.via.ti);
    go(st.from ?? 'dashboard');
  };
  return { st, go, back };
}

test('설정 → 지난 표 보관함 → 뒤로: 설정으로, 한 번 더 뒤로: 홈으로', () => {
  const w = walker('dashboard');
  w.go('settings');
  assert.equal(w.st.via, null);
  w.go('year');
  assert.deepEqual(w.st.via, { screen: 'settings', ti: 0 });
  w.back();
  assert.deepEqual([w.st.screen, w.st.via], ['settings', null]);
  w.back();
  assert.deepEqual([w.st.screen, w.st.via], ['dashboard', null]);
});

test('탭에서 바로 연 화면은 그대로 그 탭으로 돌아간다', () => {
  const w = walker('stats');
  w.go('year');
  assert.equal(w.st.via, null);
  w.back();
  assert.equal(w.st.screen, 'stats');
});

test('영역에서 영역으로 넘길 때는 거쳐 온 화면을 만들지 않는다 · 탭을 누르면 잊는다', () => {
  const w = walker('grid');
  w.go('detail', 2);
  w.go('detail', 3);
  assert.equal(w.st.via, null);
  w.back();
  assert.equal(w.st.screen, 'grid');
  const v = walker('dashboard');
  v.go('settings');
  v.go('year');
  v.go('today');
  assert.equal(v.st.via, null);
  v.go('settings');
  v.back();
  assert.equal(v.st.screen, 'today');
});

test('거쳐 온 화면이 영역이면 보던 영역으로 돌아간다', () => {
  const w = walker('grid');
  w.go('detail', 5);
  w.go('year');
  w.back();
  assert.deepEqual([w.st.screen, w.st.ti], ['detail', 5]);
  w.back();
  assert.equal(w.st.screen, 'grid');
});

test('ui.tsx는 같은 규칙으로 걷고, 뒤로 가기 글은 거쳐 온 설정의 이름을 쓴다', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const ui = read('src/navigation/ui.tsx');
  assert.match(ui, /const nextVia = viaOnGo\(cur, tiRef\.current, s, viaRef\.current, isDeep\);/);
  assert.match(ui, /if \(stop\) return go\(stop\.screen, stop\.ti\);/);
  assert.match(read('src/components/common.tsx'), /ui\?\.via === 'settings' \? m\.settings\.screenTitle/);
});
