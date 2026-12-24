#!/usr/bin/env node
// 링크 미리보기 그림 public/og.png(1200×630) — 흰 종이에 앱 이름과, 앱에서 그대로 찍은 예시 표(스토어 사진과 같은 한국어 예시).
// 쓰는 법: node tools/store-shots/og.js [--web <내보낸 웹 폴더>]   (기본은 shoot.js가 쓰는 tools/store-shots/.web — 없으면 먼저
//          `npx expo export --platform web --output-dir tools/store-shots/.web`)
// 글은 스토어의 이름 · 부제(store.config.json)에서 가져온다. 머리말의 주소와 크기는 tests/webHead.test.js가 지킨다.
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'public', 'og.png');
const at = process.argv.indexOf('--web');
const WEB = path.resolve(at > 0 ? process.argv[at + 1] : path.join(__dirname, '.web'));
const { zonedEpoch, CLOCK } = require('./shoot');
const { TID } = require(path.join(ROOT, 'src', 'lib', 'testIds'));
const { LIGHT } = require(path.join(ROOT, 'src', 'theme', 'tokens'));
const { fixture } = require('./fixtures/ko');
const info = JSON.parse(fs.readFileSync(path.join(ROOT, 'store.config.json'), 'utf8')).apple.info.ko;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.otf': 'font/otf', '.ttf': 'font/ttf' };
function serve(dir) {
  const server = http.createServer((req, res) => {
    let f = path.join(dir, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dir, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/** 앱의 81칸 표를 그대로 찍는다 */
async function chartPng(browser) {
  const server = await serve(WEB);
  const context = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, timezoneId: 'Asia/Seoul', colorScheme: 'light', reducedMotion: 'reduce' });
  await context.addInitScript(([d]) => {
    if (sessionStorage.getItem('og:seeded')) return;
    localStorage.setItem('mandarat:doc:v1', d);
    localStorage.setItem('mandarat:lang:v1', 'ko');
    localStorage.setItem('mandarat:look:v1', 'light');
    sessionStorage.setItem('og:seeded', '1');
  }, [JSON.stringify(fixture())]);
  const page = await context.newPage();
  await page.clock.install({ time: zonedEpoch(CLOCK, 'Asia/Seoul') });
  await page.goto(`http://127.0.0.1:${server.address().port}/?lang=ko`);
  await page.waitForTimeout(400);
  await page.clock.runFor(1500);
  await page.locator(`[data-testid="${TID.tab('grid')}"]`).click();
  await page.clock.runFor(2000);
  await page.waitForTimeout(400);
  const png = await page.locator(`[data-testid="${TID.gridTable}"]`).first().screenshot();
  await context.close();
  server.close();
  return png;
}

function compose(chart) {
  // 글꼴은 글 안에 싣는다 — setContent로 연 쪽에서는 file:// 글꼴을 읽지 못해 시스템 글꼴로 바뀐다
  const font = (w) => 'data:font/otf;base64,' + fs.readFileSync(path.join(ROOT, 'node_modules', 'pretendard', 'dist', 'public', 'static', `Pretendard-${w}.otf`)).toString('base64');
  const name = info.title.split(':')[0].trim();
  const [first, ...rest] = name.split(' ');
  // 부제는 뜻이 끊기는 곳(…적는 / 한 해…)에서 줄을 바꾼다
  const sub = info.subtitle.replace('적는 ', '적는<br>');
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><style>
@font-face{font-family:P;src:url("${font('Bold')}");font-weight:700}
@font-face{font-family:P;src:url("${font('Medium')}");font-weight:500}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1200px;height:630px;background:${LIGHT.paper};font-family:P,sans-serif;color:${LIGHT.ink};display:flex;align-items:center;justify-content:space-between;padding:0 84px 0 92px}
.t{font-weight:700;font-size:68px;line-height:1.18;letter-spacing:-0.02em;word-break:keep-all}
.s{font-weight:500;font-size:30px;line-height:1.45;color:${LIGHT.ink2};margin-top:26px;letter-spacing:-0.01em;word-break:keep-all}
.n{font-weight:500;font-size:22px;color:${LIGHT.ink3};margin-top:44px}
img{width:462px;height:462px;display:block}
</style></head><body>
<div><div class="t">${first}<br>${rest.join(' ')}</div><div class="s">${sub}</div><div class="n">목표 하나 · 영역 여덟 · 실천 64</div></div>
<img src="data:image/png;base64,${chart.toString('base64')}" alt="">
</body></html>`;
}

async function main() {
  if (!fs.existsSync(path.join(WEB, 'index.html'))) {
    console.error(`내보낸 웹 빌드가 없어요: ${WEB}\n먼저: npx expo export --platform web --output-dir tools/store-shots/.web`);
    process.exit(2);
  }
  const { chromium } = require('playwright');
  const browser = await chromium.launch().catch(() => chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }));
  try {
    const chart = await chartPng(browser);
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    await page.setContent(compose(chart), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: OUT });
    console.log(`og: ${path.relative(ROOT, OUT)} ${Math.round(fs.statSync(OUT).size / 1024)}KB`);
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
