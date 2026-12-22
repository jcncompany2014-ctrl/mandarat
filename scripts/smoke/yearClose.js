// 한 해 마무리(V2-E) — 설정 › 한 해 › 새 표 시작하기 → 세 쪽을 넘겨 시작 → 저장된 문서에 지난 표 1장.
// 새 표 쪽에서는 빈 표를 고르고 목표를 적으면 그 목표에 맞는 여덟 영역을 권하는지 보고(맞는 묶음이 있을 때), 고르기와 목표 칸을 처음대로 돌려놓는다.
// 끝나면 예시 문서로 되돌려 다음 장면이 같은 문서로 시작하게 한다.
require('../../tests/register');
const { demoDoc } = require('./demoDoc');
const { packAreas, predictedPack } = require('../../src/lib/plan');

const KEY = 'mandarat:doc:v1';
const archives = (page) => page.evaluate((k) => {
  try { return (JSON.parse(localStorage.getItem(k) || '{}').archives || []).length; } catch { return -1; }
}, KEY);

/** 새 표 쪽 — 빈 표 + 목표에 맞는 묶음이 있는 목표(처음 화면의 첫 예시)면 여덟 영역 한 줄과 글 링크. 다 보고 처음대로 */
async function goalAreas(page, h) {
  const y = require(`../../src/i18n/${h.lang}/year`).default;
  const o = require(`../../src/i18n/${h.lang}/onboarding`).default;
  const sep = require(`../../src/i18n/${h.lang}/chart`).default.sep;
  const pack = predictedPack(o.ex1);
  if (!pack) return;
  const seen = async (text, what) => {
    if (!(await page.getByText(text, { exact: true }).last().isVisible())) throw new Error(`${what}이 없어요: '${text}'`);
  };
  const links = async () => (await h.tid(h.TID.onbPredicted).count()) + (await h.tid(h.TID.onbPredictedOff).count());
  // 고르기 줄은 라디오(이름은 제목으로 시작한다) — 쪽 아래에 깔린 화면의 것과 섞이지 않게 맨 뒤 것
  const mode = (title) => page.locator(`[role="radio"][aria-label^="${title}"]`).last();
  const field = page.locator(`input[aria-label="${y.goalLabel}"]`).last();
  await field.fill(o.ex1);
  await h.settle();
  if ((await links()) !== 0) throw new Error('빈 표를 고르지 않았는데 목표에 맞는 영역을 권해요');
  await mode(y.modeBlank).click();
  await h.settle();
  await seen(o.goalAreasSay({ areas: packAreas(pack, h.lang).map((a) => a.name).join(sep) }), '목표에 맞는 영역 줄');
  await h.shot('year-close-2-goal-areas');
  await h.tap(h.TID.onbPredictedOff);
  await h.settle();
  await seen(o.defaultAreas, '기본 영역으로 시작한다는 줄');
  if ((await h.tid(h.TID.onbPredicted).count()) !== 1) throw new Error("'목표에 맞는 영역으로' 링크가 없어요");
  // 처음대로 — 목표 칸을 비우고 '실천은 그대로'
  await field.fill('');
  await mode(y.modeContinue).click();
  await h.settle();
  if ((await links()) !== 0) throw new Error('빈 표가 아닌데 목표에 맞는 영역 링크가 남았어요');
}

module.exports = async (page, h) => {
  // 앞 장면이 설정에서 끝났으면 그대로, 아니면 홈 › 설정으로
  if ((await h.tid(h.TID.setYearClose).count()) === 0) {
    await h.tap(h.TID.tab('dashboard'));
    await h.settle();
    await h.tap(h.TID.homeSettings);
    await h.settle();
  }
  await h.tap(h.TID.setYearClose);
  await h.settle();
  await h.shot('year-close-1');
  await h.tap(h.TID.yearCloseNext);
  await h.settle();
  await h.shot('year-close-2');
  await goalAreas(page, h);
  await h.tap(h.TID.yearCloseNext);
  await h.settle();
  await h.shot('year-close-3');
  await h.tap(h.TID.yearCloseStart);
  await h.settle();
  await h.shot('year-close-done');
  const n = await archives(page);
  if (n !== 1) throw new Error(`저장된 문서의 지난 표가 ${n}장이에요(1장이어야 해요)`);

  // 예시 문서로 되돌리기 — 앱이 닫히며 저장하는 것보다 뒤에 쓰도록 같은 주소의 앱 밖 파일로 옮겨 가서 쓴다
  await page.goto(new URL('/favicon.ico', h.url).href);
  await page.evaluate(([k, d]) => localStorage.setItem(k, d), [KEY, JSON.stringify(demoDoc())]);
  await page.goto(h.url);
  await page.waitForSelector(`[data-testid="${h.TID.tab('dashboard')}"]`, { timeout: 30000 });
  await h.settle();
  const after = await archives(page);
  if (after !== 0) throw new Error(`되돌린 문서에 지난 표가 ${after}장 남았어요`);
};
