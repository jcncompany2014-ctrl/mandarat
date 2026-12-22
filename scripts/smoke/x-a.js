// X-A — 칸 편집 창(유형별 줄) · 핵심 목표 칸 · 템플릿 고르기를 언어마다 연다(잘림·넘침을 눈으로 보려고).
require('../../tests/register');

const DOC = 'mandarat:doc:v1';
const TWO = { ko: '체지방 9% 미만 • 근육량 31kg 이상', ja: '体脂肪率9%未満・筋肉量31kg以上', en: 'Body fat under 9% • muscle 31 kg or more' };

module.exports = async (page, h) => {
  const ed = require(`../../src/i18n/${h.lang}/editor`).default;
  const home = async () => {
    await page.goto(h.url);
    await page.waitForSelector(`[data-testid="${h.TID.tab('dashboard')}"]`, { timeout: 30000 });
    await h.settle();
  };
  const seen = async (text) => {
    if (!(await page.getByText(text, { exact: true }).first().isVisible())) throw new Error(`편집 창에 '${text}'이 없어요`);
  };

  // 실천 칸 — 오늘 줄 → 실천 시트 → 고치기
  await home();
  await h.tap(h.TID.tab('today'));
  await h.settle();
  await h.tap(h.TID.todayRow('1-3'));
  await h.settle();
  await h.tap(h.TID.sheetEdit);
  await h.settle();
  await seen(ed.due);
  await h.shot('xa-editor-once');

  await h.tap(h.TID.editorKind('habit'));
  await h.settle();
  await seen(ed.repeat);
  await h.shot('xa-editor-habit');
  await page.getByText(ed.byCount, { exact: true }).first().click();
  await h.settle();
  await seen(ed.perWeek({ n: 3 }));
  await h.shot('xa-editor-habit-count');

  await h.tap(h.TID.editorKind('count'));
  await h.settle();
  await page.getByLabel(ed.goal, { exact: true }).first().fill('12');
  await h.settle();
  await seen(ed.left({ n: 12, unit: '' }));
  await h.shot('xa-editor-count');

  // 목표치 — 한 칸에 둘을 적으면 목표가 둘로 읽힌다 → 저장 → 시트에서 저마다 적는다. 끝나면 처음 문서로
  const before = await page.evaluate((k) => localStorage.getItem(k), DOC);
  await h.tid(h.TID.editorText).fill(TWO[h.lang]);
  await h.tap(h.TID.editorKind('target'));
  await h.settle();
  await h.tap(h.TID.editorTarget(0));
  await h.settle();
  await h.shot('xa-editor-target');
  await h.tap(h.TID.editorTarget(0));
  await h.tap(h.TID.editorSave);
  await h.settle();
  await home();
  await h.tap(h.TID.tab('today'));
  await h.settle();
  await h.tap(h.TID.todayRow('1-3'));
  await h.settle();
  await h.tid(h.TID.sheetCheck).fill('8.5');
  await h.tap(h.TID.sheetLog);
  await h.settle();
  const log = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).themes[1].actions[3], DOC);
  if (log.targets?.length !== 2 || Object.values(log.tlog?.[log.targets[0].id] ?? {})[0] !== 8.5) throw new Error(`목표 둘을 적지 못했어요: ${JSON.stringify(log)}`);
  await h.shot('xa-sheet-target');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [DOC, before]);

  // 핵심 목표 칸 — 설정 › 핵심 목표
  await home();
  await h.tap(h.TID.homeSettings);
  await h.settle();
  await h.tap(h.TID.setGoal);
  await h.settle();
  await seen(ed.centerTitle);
  await h.shot('xa-editor-center');

  // 템플릿 고르기 — 설정 › 템플릿으로 새로 쓰기
  await home();
  await h.tap(h.TID.homeSettings);
  await h.settle();
  await h.tid(h.TID.setTemplate).scrollIntoViewIfNeeded();
  await h.tap(h.TID.setTemplate);
  await h.settle();
  await seen(ed.templateTitle);
  await h.shot('xa-template');
};
