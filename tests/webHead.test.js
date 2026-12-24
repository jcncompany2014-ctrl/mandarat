// 웹 첫 화면의 머리말 — 검색 결과에 나오는 설명과, 링크를 붙였을 때 뜨는 미리보기(그림 · 제목 · 설명).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
const head = html.slice(0, html.indexOf('</head>'));
const meta = (key) => {
  const m = new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)" />`).exec(head);
  return m ? m[1] : null;
};
const store = JSON.parse(fs.readFileSync(path.join(ROOT, 'store.config.json'), 'utf8')).apple.info.ko;

test('설명과 미리보기 제목 · 설명이 있고, 스토어의 이름 · 부제와 같다', () => {
  assert.ok(meta('description') && meta('description').length >= 40 && meta('description').length <= 160);
  assert.equal(meta('og:title'), store.title);
  assert.equal(meta('og:description'), store.subtitle);
  assert.ok(store.promoText.startsWith(meta('description')), '설명은 스토어 홍보 글의 첫머리와 같다');
  assert.equal(meta('og:type'), 'website');
  assert.equal(meta('twitter:card'), 'summary_large_image');
  for (const k of ['description', 'og:title', 'og:description', 'og:site_name', 'og:image:alt']) {
    assert.doesNotMatch(meta(k), /[!！]|완료|데이터를|탭하|\p{Extended_Pictographic}/u, k);
  }
});

test('미리보기 그림은 절대 주소이고, 그 파일이 1200×630 PNG로 있다', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'appInfo.ts'), 'utf8');
  const origin = /SUPPORT_URL = '(https:\/\/[^/']+)\//.exec(src)[1];
  assert.equal(meta('og:url'), `${origin}/`);
  assert.equal(meta('og:image'), `${origin}/og.png`);
  const png = fs.readFileSync(path.join(ROOT, 'public', 'og.png'));
  assert.equal(png.subarray(1, 4).toString('latin1'), 'PNG');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.equal(meta('og:image:width'), '1200');
  assert.equal(meta('og:image:height'), '630');
  assert.ok(png.length < 300 * 1024, '미리보기 그림은 가볍게');
});

test('머리말의 속성 이름은 HTML 그대로다', () => {
  assert.doesNotMatch(head, /httpEquiv/);
  assert.match(head, /<meta http-equiv="X-UA-Compatible" content="IE=edge" \/>/);
});
