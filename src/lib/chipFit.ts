// 영역 낱칸(담기 시트의 4 × 2)의 이름 맞추기 — 순수 계산.
// iOS는 한 줄 안에서 글자를 스스로 줄이지만(adjustsFontSizeToFit) 웹은 줄이지 못하고, 70%로 줄여도 넘치는 이름('Health checks')은
// 어디서나 말줄임표로 잘렸다. 여기서 어림한 폭으로 크기와 줄을 정해 어느 기기에서나 같은 모습으로 그린다.
import { breakUnits, PRETENDARD_GLYPHS, textWidth, type BreakUnit } from './labelFit';
import { hyphenTwo } from '../components/chart/geometry';
import { lang, type Lang } from '../i18n';

export interface ChipFit {
  /** 그릴 글 — 두 줄이면 '\n'으로 나눈 것 */
  text: string;
  fs: number;
  lh: number;
  lines: 1 | 2;
}

/** 굵은 글씨(고른 낱칸 700)와 기기 글꼴의 차이를 덮는 여유 */
const SAFETY = 1.03;
/** 이름 글씨의 자간(ROLE.area −0.14pt at 14) — 글자마다 그만큼 좁아진다 */
const TRACKING = -0.01;
/** 두 줄일 때 가장 큰 글자(pt) · 줄 높이 비 */
const TWO_MAX = 12;
const LINE_RATIO = 1.2;

const width = (s: string, fs: number, l: Lang) => textWidth(s, fs, PRETENDARD_GLYPHS, l) * SAFETY + Array.from(s).length * TRACKING * fs;
const join = (us: BreakUnit[]) => us.map((u, i) => (i > 0 && u.gap ? ` ${u.t}` : u.t)).join('');
const floor1 = (n: number) => Math.floor(n * 10) / 10;

/**
 * 이름을 낱칸의 글 자리(avail pt)에 맞춘다.
 * 1) 한 줄에 들면 그대로(base). 2) 넘치면 한 줄 안에서 base × minScale까지 줄인다.
 * 3) 그래도 넘치면 끊을 수 있는 자리(띄어쓰기 · 가나/한자 사이)에서 두 줄로 — 두 줄이 다 드는 가장 큰 크기(TWO_MAX 아래)로.
 * 4) 끊을 자리가 없는 긴 영문 낱말('Relationships')은 붙임표로 두 조각(Relation- / ships, 지도 칸과 같은 규칙).
 * 5) 그래도 안 되면 가장 작은 글씨로 — 끊을 자리가 있으면 두 줄, 없으면 한 줄. 넘치는 끝은 그리는 쪽이 말줄임표로 줄인다.
 */
export function chipFit(name: string, avail: number, base: number, lineHeight: number, minScale: number, l: Lang = lang()): ChipFit {
  const t = name.trim().replace(/\s+/g, ' ');
  const one = (fs: number): ChipFit => ({ text: t, fs, lh: fs === base ? lineHeight : Math.round(fs * (lineHeight / base)), lines: 1 });
  if (!t || !(avail > 0)) return one(base);
  const w = width(t, base, l);
  if (w <= avail) return one(base);
  const min = floor1(base * minScale);
  const shrunk = floor1((base * avail) / w);
  if (shrunk >= min) return one(shrunk);
  const units = breakUnits(t, l);
  if (units.length >= 2) {
    // 두 줄 가운데 긴 줄이 가장 짧아지는 자리
    let best: { a: string; b: string; wide: number } | null = null;
    for (let i = 1; i < units.length; i++) {
      const a = join(units.slice(0, i));
      const b = join(units.slice(i));
      const wide = Math.max(width(a, base, l), width(b, base, l));
      if (!best || wide < best.wide) best = { a, b, wide };
    }
    if (best) {
      const fs = Math.min(TWO_MAX, floor1((base * avail) / best.wide));
      if (fs >= min) return { text: `${best.a}\n${best.b}`, fs, lh: Math.round(fs * LINE_RATIO), lines: 2 };
      // 가장 작게 해도 긴 줄이 넘친다(아주 좁은 낱칸) — 그래도 끊을 자리에서 두 줄로. 한 줄('My bu…')보다 많이 보인다('My / busin…')
      return { text: `${best.a}\n${best.b}`, fs: min, lh: Math.round(min * LINE_RATIO), lines: 2 };
    }
  } else if (/^[A-Za-z\u00c0-\u024f'’-]+$/.test(t)) {
    // 자연스러운 자리가 작은 글씨에서라도 들면 그쪽을 — 큰 글씨의 어색한 자리('Mindf-ulness')보다 낫다
    for (const only of ['good', 'any'] as const) {
      for (let fs = TWO_MAX; fs >= min; fs = floor1(fs - 0.5)) {
        const two = hyphenTwo(t, avail, (s) => width(s, fs, l), only);
        if (two) return { text: two.join('\n'), fs, lh: Math.round(fs * LINE_RATIO), lines: 2 };
      }
    }
  }
  return one(min);
}
