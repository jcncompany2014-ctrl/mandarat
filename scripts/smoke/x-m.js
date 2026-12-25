// X-M — 글 지도: 만다라트 탭의 지도 아래 '글자로 보기'가 81칸에 적은 글을 모두 보여 주는지 언어마다 본다.
// 색 지도 → 글 지도(지도가 화면 여백을 8까지 넘겨 넓어지고, 실천 글이 지도 안에 보인다) → 블록을 누르면 영역이 크게 →
// 다시 열어도 고른 보기 그대로 → 색 지도와 원래 표로 되돌린다(다음 장면이 처음 모습으로 돌게).
// 쓴 칸이 8칸 전인 처음 화면에는 이 단추가 없다(볼 글이 아직 없다).
const { demoDoc } = require('./demoDoc');

const MARGIN = 8;

module.exports = async (page, h) => {
  const c = require(`../../src/i18n/${h.lang}/chart`).default;
  const table = () => h.tid(h.TID.gridTable).boundingBox();
  const linkText = async () => (await h.tid(h.TID.gridView).innerText()).trim();
  const openGrid = async () => {
    await h.tap(h.TID.tab('grid'));
    await h.settle();
  };
  // 예시 표의 실천 하나 — 색 지도에는 없고 글 지도에는 있어야 하는 글
  const sample = demoDoc().themes[0].actions.find((a) => a.text.trim()).text.trim();
  const inMap = async () => (await h.tid(h.TID.gridTable).innerText()).replace(/\s+/g, '').includes(sample.replace(/\s+/g, ''));

  const fresh = async () => {
    await page.goto(h.url);
    await page.waitForSelector(`[data-testid="${h.TID.tab('dashboard')}"]`, { timeout: 30000 });
    await h.settle();
  };
  // 앞 장면이 표를 바꿔 두었을 수 있다(새 표 · 처음 화면) — 예시 표로 열고, 끝나면 원래 것으로 되돌린다.
  // 앱이 닫히며 저장하는 것보다 뒤에 쓰도록, 같은 주소의 앱 밖 파일로 옮겨 가서 쓴다(yearClose 장면과 같다)
  const KEY = 'mandarat:doc:v1';
  const offApp = async (fn, arg) => {
    await page.goto(new URL('/favicon.ico', h.url).href);
    return page.evaluate(fn, arg);
  };
  const seed = async (doc) => {
    await offApp(([k, d]) => { if (d == null) localStorage.removeItem(k); else localStorage.setItem(k, d); }, [KEY, doc]);
    await fresh();
  };
  const before = await offApp((k) => localStorage.getItem(k), KEY);
  await seed(JSON.stringify(demoDoc()));
  await openGrid();
  try {
    if ((await linkText()) !== c.viewText) throw new Error(`색 지도에서는 '${c.viewText}'여야 해요 (${await linkText()})`);
    if (await inMap()) throw new Error('색 지도에 실천 글이 보여요');
    const colour = await table();

    await h.tap(h.TID.gridView);
    await h.settle();
    if ((await linkText()) !== c.viewColour) throw new Error(`글 지도에서는 '${c.viewColour}'여야 해요 (${await linkText()})`);
    if (!(await inMap())) throw new Error(`글 지도에 '${sample}'이 없어요`);
    const text = await table();
    if (!(text.width > colour.width + 8)) throw new Error(`글 지도가 넓어지지 않았어요 (${colour.width} → ${text.width})`);
    if (Math.abs(text.x - MARGIN) > 1 || Math.abs(text.x + text.width - (h.width - MARGIN)) > 1.5) {
      throw new Error(`글 지도가 화면 여백 ${MARGIN}에 서지 않아요 (${text.x}, ${text.x + text.width} / ${h.width})`);
    }
    if (Math.abs(text.width - text.height) > 1) throw new Error(`글 지도가 정사각형이 아니에요 (${text.width} × ${text.height})`);
    await h.shot('xm-chart-text');

    // 블록을 누르면 글 지도에서도 그 영역이 크게, 돌아오면 글 지도 그대로
    await h.tap(h.TID.gridBlock(0));
    await h.settle();
    await h.tid(h.TID.detailBack).waitFor({ state: 'visible', timeout: 10000 });
    await h.tap(h.TID.detailBack);
    await h.settle();
    if ((await linkText()) !== c.viewColour) throw new Error('영역에서 돌아오니 색 지도로 바뀌었어요');

    // 다시 열어도 고른 보기 그대로
    await fresh();
    await openGrid();
    if ((await linkText()) !== c.viewColour) throw new Error('다시 여니 글 지도가 기억되지 않았어요');
    if (!(await inMap())) throw new Error('다시 여니 글 지도의 글이 없어요');

    // 처음 화면(쓴 칸 8칸 전) — 글 지도를 골라 둔 기기여도 단추가 없고 색 지도로 그린다
    const blank = demoDoc();
    blank.themes.forEach((t) => t.actions.forEach((a) => { a.text = ''; a.done = false; }));
    await seed(JSON.stringify(blank));
    await openGrid();
    if ((await h.tid(h.TID.gridView).count()) > 0) throw new Error('처음 화면에 보기 바꾸기가 있어요');
    const first = await table();
    if (Math.abs(first.width - colour.width) > 1) throw new Error(`처음 화면의 지도가 색 지도 폭이 아니에요 (${first.width})`);
    await h.shot('xm-first');
    await seed(JSON.stringify(demoDoc()));
    await openGrid();
  } finally {
    // 색 지도로 되돌리고 홈으로
    if ((await h.tid(h.TID.gridView).count()) > 0 && (await linkText()) === c.viewColour) {
      await h.tap(h.TID.gridView);
      await h.settle();
    }
    await seed(before);
  }
};
