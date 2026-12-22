// X-I — 첫 화면(시작하기)을 언어마다: 미리보기가 그 언어의 기본 영역 8개로 열리고, 예시를 누르면 목표 칸이 차고,
// 그 목표에 맞는 묶음이 있으면 미리보기가 그 여덟 영역으로 바뀌고('기본 영역으로' ↔ '목표에 맞는 영역으로'로 오간다) 그 영역으로 시작한다.
// '목표는 나중에'로 시작하면 홈으로 간다. 개발 번들(언어 줄이 있을 때)에서는 다른 언어를 고르면 기본 영역 이름이 그 언어로 바뀐다.
// 예시 문서는 지우지 않고 따로 들고 있다가 끝나면 그대로 되돌린다(다음 장면이 그대로 돈다). --width 375로도 돌린다.
require('../../tests/register');
const { seedTitles } = require('../../src/data/defaults');
const { packAreas, predictedPack } = require('../../src/lib/plan');

const DOC_KEY = 'mandarat:doc:v1';
const LANG_KEY = 'mandarat:lang:v1';

module.exports = async (page, h) => {
  const o = require(`../../src/i18n/${h.lang}/onboarding`).default;
  const origin = new URL(h.url).origin;
  // 앱이 돌지 않는 같은 출처의 파일 — 앱이 떠나며 저장한 뒤에 저장소를 고친다
  const offApp = async (fn, arg) => {
    await page.goto(`${origin}/metadata.json`);
    return page.evaluate(fn, arg);
  };
  const seen = async (text, what) => {
    if (!(await page.getByText(text, { exact: true }).first().isVisible())) throw new Error(`${what}이 없어요: '${text}'`);
  };
  // 3×3 미리보기는 그림 하나(role img) — 칸 글은 줄을 나눠 그릴 수 있어(Relation-/ships) 화면 읽기 이름으로 본다
  const previewSays = async (names, what) => {
    const preview = page.locator(`[role="img"][aria-label*="${names[0]}"]`).first();
    if (!(await preview.isVisible())) throw new Error(`${what} 미리보기가 없어요: '${names[0]}'`);
    const label = (await preview.getAttribute('aria-label')) ?? '';
    for (const n of names) if (!label.includes(n)) throw new Error(`${what}이 없어요: '${n}' (${label})`);
  };
  const saved = await offApp(([d, l]) => {
    const keep = { doc: localStorage.getItem(d), lang: localStorage.getItem(l) };
    localStorage.removeItem(d);
    return keep;
  }, [DOC_KEY, LANG_KEY]);
  try {
    await page.goto(h.url);
    await page.waitForSelector(`[data-testid="${h.TID.onbGoal}"]`, { timeout: 30000 });
    await h.settle();
    await seen(o.brand, '브랜드 줄');
    await seen(o.later, '목표는 나중에 버튼');
    await seen(o.defaultCaption, '기본 영역 안내');
    await seen(o.fromTemplate, '템플릿 링크');
    await previewSays(seedTitles(h.lang), '기본 영역');
    await h.shot('xi-onboarding');

    await h.tap(h.TID.onbSample);
    await h.settle();
    if ((await h.tid(h.TID.onbGoal).inputValue()) !== o.ex1) throw new Error(`예시가 목표 칸에 들어가지 않았어요: ${o.ex1}`);
    await seen(o.start, '시작하기 버튼');
    await previewSays([o.ex1], '가운데 칸 목표');
    // 예시 목표에 맞는 묶음이 있으면 — 미리보기가 그 여덟 영역으로, 글 링크로 기본 영역과 오간다
    const pack = predictedPack(o.ex1);
    const fitted = pack ? packAreas(pack, h.lang).map((a) => a.name) : null;
    if (fitted) {
      await seen(o.goalAreasCaption, '목표에 맞는 영역 안내');
      await previewSays(fitted, '목표에 맞는 영역');
    }
    await h.shot('xi-onboarding-example');
    if (fitted) {
      await h.tap(h.TID.onbPredictedOff);
      await h.settle();
      await seen(o.defaultAreas, '기본 영역으로 돌려놓은 안내');
      await previewSays(seedTitles(h.lang), '돌려놓은 기본 영역');
      await h.shot('xi-onboarding-default');
      await h.tap(h.TID.onbPredicted);
      await h.settle();
      await previewSays(fitted, '다시 목표에 맞는 영역');
      // 그대로 시작하면 표가 그 여덟 영역으로 열린다(지도의 이름은 줄을 나눠 그려 블록 단추의 읽는 이름으로 본다)
      await h.tap(h.TID.onbStart);
      await page.waitForSelector(`[data-testid="${h.TID.tab('dashboard')}"]`, { timeout: 30000 });
      await h.settle();
      await h.tap(h.TID.tab('grid'));
      await page.waitForSelector(`[data-testid="${h.TID.gridTable}"]`, { timeout: 10000 });
      await h.settle();
      for (const [ti, name] of fitted.entries()) {
        const label = await h.tid(h.TID.gridBlock(ti)).getAttribute('aria-label');
        if (!label || !label.startsWith(name)) throw new Error(`표에 목표에 맞는 영역 '${name}'이 없어요 (${label})`);
      }
      await h.shot('xi-grid-goal-areas');
      // 다시 첫 화면으로 — 아래는 목표 없이 기본 영역으로 시작하는 길
      await offApp((d) => localStorage.removeItem(d), DOC_KEY);
      await page.goto(h.url);
      await page.waitForSelector(`[data-testid="${h.TID.onbGoal}"]`, { timeout: 30000 });
      await h.settle();
    }

    await h.tid(h.TID.onbGoal).fill('');
    await h.settle();
    await h.tap(h.TID.onbNext);
    await page.waitForSelector(`[data-testid="${h.TID.tab('dashboard')}"]`, { timeout: 30000 });
    await h.settle();
    await h.tap(h.TID.tab('grid'));
    await h.settle();
    await seen(seedTitles(h.lang)[0], '표의 기본 영역');

    // 언어를 고르면 기본 그대로인 영역 이름만 그 언어로(언어 줄은 번역이 끝나기 전에는 개발 번들에만 있다)
    await h.tap(h.TID.tab('dashboard'));
    await h.settle();
    await h.tap(h.TID.homeSettings);
    await h.settle();
    const to = h.lang === 'en' ? 'ja' : 'en';
    if ((await page.locator(`[data-testid="${h.TID.setLang(to)}"]`).count()) > 0) {
      await h.tap(h.TID.setLang(to));
      await h.settle();
      await h.settle(); // 저장은 300ms 뒤
      const stored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}').themes?.map((t) => t.title), DOC_KEY);
      if (JSON.stringify(stored) !== JSON.stringify(seedTitles(to))) throw new Error(`언어를 바꿔도 기본 영역이 ${to}로 바뀌지 않았어요: ${JSON.stringify(stored)}`);
      await h.tap(h.TID.setLang(h.lang));
      await h.settle();
    }
  } finally {
    await offApp(([d, l, keep]) => {
      if (keep.doc == null) localStorage.removeItem(d);
      else localStorage.setItem(d, keep.doc);
      if (keep.lang == null) localStorage.removeItem(l);
      else localStorage.setItem(l, keep.lang);
    }, [DOC_KEY, LANG_KEY, saved]);
  }
};
