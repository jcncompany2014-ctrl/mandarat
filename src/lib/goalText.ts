// 칸 글에서 목표를 읽는 규칙 — 세 언어가 같은 규칙을 쓰고, 말 무리만 src/i18n/<언어>/goalText.data.ts에 따로 둔다. RN 의존 없음.
// 재는 값(체지방 9% 미만 · 토익 900점 · 팔로워 1만)과 더해 가는 수(1억 모으기 · 월 1회)를 가르고, 한 칸에 적은 여러 목표를 나누고, 글에 적힌 마감을 읽는다.
// 유형을 고르는 차례와 이름은 kindSuggest.ts가 맡는다.
import type { Target, TargetOp } from '../types';
import { MAX_NUM, cleanUnit, round2 } from './amount';
import { TARGET_NAME_MAX } from './targets';

type Goal = Omit<Target, 'id'>;

/** 재는 것의 이름 — 체지방(낮을수록) · 근육량(높을수록) · 체중(어느 쪽이든) */
export interface Measure {
  re: RegExp;
  op: TargetOp;
  /** 단위를 적지 않았을 때 */
  unit?: string;
  /** 돈으로 잰다 */
  money?: boolean;
}

export type DueWord = 'h1' | 'year' | 'month' | 'next';

/** 한 언어의 말 무리 */
export interface GoalWords {
  /** 나누지 않고 지킬 곳(요일 묶음 등) — 안의 구분점을 가리고 나눈다 */
  KEEP: readonly RegExp[];
  SPLIT: RegExp;
  /** 나눈 뒤 앞에 남는 이음말 */
  JOIN: RegExp;
  BIG: readonly (readonly [string, number])[];
  MONEY: RegExp;
  moneyUnit: (won: number, level: boolean, sign?: string) => { n: number; unit: string };
  UNIT: RegExp;
  UNIT_ALIAS: Readonly<Record<string, string>>;
  LEVEL_UNIT: RegExp;
  WEIGHT_UNIT: RegExp;
  MEASURES: readonly Measure[];
  HOLD: RegExp;
  HOLD_UNIT: Readonly<Record<string, number>>;
  HOLD_SEC: string;
  REPS: RegExp;
  REP_UNIT: RegExp;
  AFTER: readonly (readonly [RegExp, TargetOp])[];
  BEFORE: readonly (readonly [RegExp, TargetOp])[];
  DOWN: RegExp;
  UP: RegExp;
  CHANGE: RegExp;
  REACH: RegExp;
  SUM: RegExp;
  NAME_HEAD: RegExp;
  NAME_TAIL: RegExp;
  AFTER_NAME: RegExp;
  /** 말로 적은 횟수 — '세 번' · '三回'. 첫 묶음이 수의 말이고, 읽기 전에 숫자로 바꾼다(영어는 규칙이 직접 읽는다) */
  COUNT_WORDS?: { re: RegExp; n: Readonly<Record<string, number>> };
  FREQ_LIMIT: RegExp;
  FREQ_LT: RegExp;
  MONTH: RegExp;
  MONTH_WORD: Readonly<Record<string, number>>;
  EVERY: readonly { re: RegExp; perWeek?: number; perYear?: number }[];
  TIMES: string;
  YEAR_TIMES: RegExp;
  QUIT: RegExp;
  DAYS: RegExp;
  DAY_UNIT: string;
  DUE: { MONTH_DAY: RegExp; MONTH_ONLY: RegExp; EN?: RegExp; WORDS: readonly (readonly [RegExp, DueWord])[] };
  /** 영어 규칙이 읽은 단위('TOEIC 900' → points)를 이 언어의 말로 — 영어는 비어 있다 */
  LATIN_UNIT: Readonly<Record<string, string>>;
  /**
   * 지금 값에서 목표 값으로 적는 말 — 화살표(70→65kg)는 언어와 상관없이 읽고, 여기에는 말을 둔다.
   * join: 두 수 사이에 오면 되는 말('에서' · 'から'). lead + goal: 앞의 수 앞에 lead가 있을 때만 두 수 사이의 goal을 읽는다('from … to' · '현재 … 목표').
   */
  FROM_TO?: { join: RegExp; lead: RegExp; goal: RegExp };
  /** 돈을 줄여 말하는 큰 수 — 억 뒤의 '5천'은 5천만, 돈 이름 뒤에 홀로 선 '5천' · '3백'은 만을 붙여 읽는다(한국어: 천 → 1e7, 백 → 1e6) */
  MONEY_SHORT?: Readonly<Record<string, number>>;
  /** 수 없이 적은 달마다의 일('매달 등산' · '매월 1일 정산') — 한 해 열두 번으로 읽는다. 수가 있는 꼴(MONTH)이 먼저다 */
  MONTH_EACH?: RegExp;
  /** 주마다 하는 양 — MONTH와 같은 꼴(첫 묶음 숫자, 둘째 말로 적은 수, 셋째 단위). 한 해 쉰두 주로 쌓을 수가 된다 */
  WEEK?: RegExp;
  /** 일정이나 시간만 적힌 조각('주 5회' · '30 min') — 조각 전체에 맞아야 한다. 이런 조각은 따로 할 일로 나눠 적기를 권하지 않는다 */
  SCHEDULE_ONLY?: RegExp;
  BP: { re: RegExp; high: string; low: string; unit: string };
}

// ── 수 읽기 ───────────────────────────────────────────────────────────────────

export interface Amount {
  n: number;
  unit: string;
  start: number;
  /** 수와 단위까지(방향의 말은 빼고) */
  end: number;
  /** 만 · 억처럼 큰 수의 말을 썼다 */
  scaled: boolean;
  /** 바로 앞의 + · - */
  sign?: '+' | '-';
  /** $ · € · £ */
  money?: string;
  /** 단위를 알아보지 못했는데 글자가 바로 붙어 있다('10권') — 재는 값으로 읽지 않는다 */
  odd: boolean;
  /** 천 · 백으로만 적은 수('5천' · '3백') — 돈이면 만을 붙여 읽는다(MONEY_SHORT가 있는 언어만) */
  short?: boolean;
}

const has = (o: object | undefined, k: string): boolean => !!o && Object.prototype.hasOwnProperty.call(o, k);

const WORD = /[A-Za-z가-힣ァ-ヶぁ-ん一-鿿]/;

export function amounts(t: string, G: GoalWords): Amount[] {
  const out: Amount[] = [];
  const num = /\d[\d,]*(?:\.\d+)?/y;
  let i = 0;
  while (i < t.length) {
    if (!/\d/.test(t[i])) { i++; continue; }
    const start = i;
    let total = 0;
    let scaled = false;
    let short: boolean | undefined;
    let last = Infinity;
    let end = i;
    for (;;) {
      num.lastIndex = i;
      const m = num.exec(t);
      if (!m) break;
      const v = Number(m[0].replace(/,/g, ''));
      let j = i + m[0].length;
      const gap = /^\s*/.exec(t.slice(j))?.[0].length ?? 0;
      const rest = t.slice(j + gap);
      const big = G.BIG.find(([w]) => (/[a-z]/.test(w)
        // 영어의 k · m은 붙여 쓴 것만, m은 돈 표시가 있을 때만(100m는 거리)
        ? new RegExp(`^${w}(?![a-z])`, 'i').test(rest) && (w.length > 1 || gap === 0) && (w !== 'm' || /[$€£]\s*$/.test(t.slice(0, start)))
        : rest.startsWith(w) && !/^만들/.test(rest)));
      if (big && big[1] < last) {
        const small = has(G.MONEY_SHORT, big[0]);
        // '1억 5천'의 5천은 5천만이다
        total += v * (small && last < Infinity && last >= 1e8 ? (G.MONEY_SHORT as Record<string, number>)[big[0]] : big[1]);
        short = small && last === Infinity ? true : small && short === true;
        scaled = true;
        last = big[1];
        j += gap + big[0].length;
        end = j;
        const more = /^\s*(?=\d)/.exec(t.slice(j));
        if (more && last > 100) {
          // '1억 5천만' — 더 작은 큰 수가 이어질 때만 한 수로 읽는다
          const ahead = /^\s*\d[\d,]*\s*(\S+)/.exec(t.slice(j));
          const nextBig = ahead ? G.BIG.find(([w]) => ahead[1].startsWith(w)) : undefined;
          if (nextBig && nextBig[1] < last) { i = j + more[0].length; continue; }
        }
      } else if (total === 0) {
        total = v;
        end = j;
      }
      break;
    }
    const gap = /^\s*/.exec(t.slice(end))?.[0].length ?? 0;
    const u = G.UNIT.exec(t.slice(end + gap));
    const pre = t.slice(0, start);
    const sign = /(?:^|[^\d~\-–])([+\-−])\s?$/.exec(pre)?.[1];
    const money = /([$€£])\s*$/.exec(pre)?.[1];
    const raw = u?.[0] ?? '';
    const unit = G.UNIT_ALIAS[raw.toLowerCase()] ?? raw;
    const stop = u ? end + gap + raw.length : end;
    out.push({
      n: total, unit, start, end: stop, scaled, ...(short ? { short } : {}),
      ...(sign ? { sign: sign === '+' ? '+' as const : '-' as const } : {}), ...(money ? { money } : {}),
      odd: !u && WORD.test(t[end] ?? '') && !G.AFTER.some(([re]) => re.test(t.slice(end))) && !G.REACH.test(t.slice(end)),
    });
    i = Math.max(stop, start + 1);
  }
  return out;
}

// ── 지금 값 → 목표 값 ─────────────────────────────────────────────────────────

const ARROW = /^\s*(?:→|->|=>|⇒|➔|➜|➡|>>)\s*$/;
const COIN = /[$€£¥₩]\s*$/;

/**
 * 잇달아 적은 두 수가 '지금 값 → 목표 값'인가 — '체중 70→65kg' · '700점에서 900점으로' · 'from 18% to 12%' · '現在70kg 目標65kg'.
 * 맞으면 지울 자리(앞의 수와 그 앞의 '현재' · 'from'부터, 뒤의 수 앞까지)를 돌려준다. 단위가 서로 다르면 다른 것이다.
 * 말로 이은 것은 단위나 돈 표시가 있을 때만 — 'from 9 to 5' 같은 시각은 아니다.
 */
function pairCut(t: string, a: Amount, b: Amount, G: GoalWords): { from: number; to: number } | undefined {
  if (a.n === b.n || a.sign || b.sign || (a.unit && b.unit && a.unit !== b.unit)) return undefined;
  const coinB = COIN.exec(t.slice(a.end, b.start))?.[0].length ?? 0;
  const between = t.slice(a.end, b.start - coinB);
  const coinA = COIN.exec(t.slice(0, a.start))?.[0].length ?? 0;
  const w = G.FROM_TO;
  const lead = w?.lead.exec(t.slice(0, a.start - coinA));
  const measured = !!(a.unit || b.unit || a.money || b.money || a.scaled || b.scaled);
  const words = !!w && measured && (w.join.test(between) || (!!lead && w.goal.test(between)));
  if (!ARROW.test(between) && !words) return undefined;
  return { from: lead ? lead.index : a.start - coinA, to: b.start - coinB };
}

/** 지금 값을 지운 글과, 그 글에서 목표 수가 시작하는 자리 · 방향. 그런 두 수가 없으면 글 그대로 */
function fromTo(t: string, G: GoalWords): { text: string; at?: number; up?: boolean } {
  const all = amounts(t, G);
  for (let i = 0; i + 1 < all.length; i++) {
    const cut = pairCut(t, all[i], all[i + 1], G);
    if (!cut) continue;
    const head = t.slice(0, cut.from);
    return { text: head + t.slice(cut.to), at: head.length + (all[i + 1].start - cut.to), up: all[i + 1].n > all[i].n };
  }
  return { text: t };
}

/** 말로 적은 횟수를 숫자로 — '술 한 달에 두 번 이하' → '술 한 달에 2번 이하'. 규칙마다 두 꼴을 따로 두지 않게 한다 */
export function digitCounts(t: string, G: GoalWords): string {
  const w = G.COUNT_WORDS;
  return w ? t.replace(w.re, (s, k: string) => (w.n[k] ? `${w.n[k]}` : s)) : t;
}

// ── 이름 · 방향 ────────────────────────────────────────────────────────────────

function strip(s: string, G: GoalWords): string {
  let out = s.trim();
  for (let k = 0; k < 4; k++) {
    const next = out.replace(G.NAME_TAIL, '').replace(G.NAME_HEAD, '').replace(/^[\s:()~\-+]+|[\s:()~\-+$€£]+$/g, '').trim();
    if (next === out) break;
    out = next;
  }
  return out;
}

const cap = (s: string) => (/^[a-z]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s);

/** 목표 이름 — 수 앞의 말, 없으면 뒤의 말. 길면 재는 것의 이름만 */
function nameOf(t: string, am: Amount, G: GoalWords, measure?: string): string {
  const before = strip(t.slice(0, am.start), G);
  if (before && (!measure || (before.length <= 12 && before.includes(measure)))) return cap(before).slice(0, TARGET_NAME_MAX);
  if (measure) return cap(measure.trim()).slice(0, TARGET_NAME_MAX);
  return cap(strip(t.slice(am.end).replace(G.AFTER_NAME, ''), G)).slice(0, TARGET_NAME_MAX);
}

function opOf(t: string, am: Amount, G: GoalWords): TargetOp | undefined {
  const after = t.slice(am.end);
  const before = t.slice(0, am.start);
  return (G.AFTER.find(([re]) => re.test(after)) ?? G.BEFORE.find(([re]) => re.test(before)))?.[1];
}

/** 이름과 함께 만든 더하는 목표 — 여러 목표로 나눌 때 쓴다 */
export function sumGoal(t: string, goal: number, unit: string, step: number, G: GoalWords): Goal {
  const am = amounts(t, G).find((a) => !a.sign || a.n > 0);
  return { name: am ? nameOf(t, am, G) || cap(strip(t, G)).slice(0, TARGET_NAME_MAX) : cap(t).slice(0, TARGET_NAME_MAX), mode: 'sum', goal, unit, ...(step !== 1 ? { step } : {}) };
}

// ── 재는 값 ───────────────────────────────────────────────────────────────────

/** 재는 값, 또는 그만큼 바꾸는 수(count) */
export type LevelRead = { goals: Goal[] } | { count: { goal: number; unit: string } } | null;

/** 한 번에 해내는 횟수로 볼 만한 수 — 이보다 크면 쌓아 가는 수다('푸쉬업 10000개') */
const MAX_REPS = 300;
/** 사람 · 자리의 재는 값과 함께 나오면 쌓는 일인 말('사용자 10명 인터뷰') */
const MEET = /인터뷰|만나|미팅|면담|상담|초대|インタビュー|会う|面談|interview|meet|talk to|call/i;
/** 재는 값의 단위가 될 수 없는 것(운동 시간 · 횟수) */
const EFFORT = /^(?:시간|분|초|회|번|잔|개|時間|秒|回|杯|個|hours?|min|sec|reps|times|drinks)$/i;
const LOWER: readonly TargetOp[] = ['le', 'lt'];

/** 'N kg대' — 그 자리(10 단위)에 드는 값 */
const BAND = /^\s*(?:대(?![가-힣])|台)/;

function levelOf(t: string, am: Amount, G: GoalWords, m?: Measure, measure?: string): Goal {
  const said = opOf(t, am, G);
  const lean: TargetOp | undefined = G.DOWN.test(t) ? 'le' : G.UP.test(t) ? 'ge' : undefined;
  let op: TargetOp = said ?? (m && m.op !== 'to' ? m.op : lean ?? m?.op ?? (G.WEIGHT_UNIT.test(am.unit) ? 'to' : 'ge'));
  let n = am.n;
  let unit = am.unit || m?.unit || '';
  if (m?.money || G.MONEY.test(am.unit) || am.money) {
    // '연봉 6000' · '연봉 5천'은 만 원으로 센다
    const bare = !am.unit && !am.money && G.BIG[0][1] === 1e8 && (am.short || (!am.scaled && n < 1e5)) ? 1e4 : 1;
    ({ n, unit } = G.moneyUnit(n * bare, true, am.money ?? am.unit));
  }
  // '50kg대' · '체지방 10%대'는 그 자리의 끝보다 아래면 된다
  if (!said && op !== 'ge' && BAND.test(t.slice(am.end))) {
    op = 'lt';
    n += n >= 10 && n % 10 === 0 ? 10 : 1;
  }
  return { name: nameOf(t, am, G, measure), mode: 'level', goal: round2(n), ...(unit ? { unit } : {}), ...(op !== 'ge' ? { op } : {}) };
}

/**
 * 재는 값 읽기 — '체지방 9% 미만' · '3대 500' · '팔로워 1만' · '혈압 120/80' · '턱걸이 10개' · '플랭크 3분'.
 * onlyNamed면 재는 것의 이름이 있을 때만(되풀이하는 말보다 먼저 볼 때).
 */
export function readLevel(t: string, G: GoalWords, onlyNamed = false): LevelRead {
  // '체중 70→65kg'은 뒤의 수가 목표다 — 앞의 수를 지우고 읽고, 방향은 두 수에서 안다
  const ft = fromTo(t, G);
  return levelRead(ft.text, G, onlyNamed, ft.at === undefined ? undefined : { at: ft.at, up: !!ft.up });
}

function levelRead(t: string, G: GoalWords, onlyNamed: boolean, aim?: { at: number; up: boolean }): LevelRead {
  /** 지금 값 뒤에 적힌 목표 수인가 — 그만큼 바꾸는 수로 읽지 않는다('체중 70→65kg 감량') */
  const aimed = (a: Amount) => !!aim && a.start === aim.at;
  /** 두 수가 알려 준 방향으로 — 방향의 말이 따로 적혀 있으면 그 말을 따른다 */
  const toward = (g: Goal, a: Amount): Goal => {
    if (!aim || !aimed(a) || opOf(t, a, G) || BAND.test(t.slice(a.end))) return g;
    const { op: _op, ...r } = g;
    return aim.up ? r : { ...r, op: 'le' };
  };
  const bp = G.BP.re.exec(t);
  if (bp) {
    const g = (name: string, v: string): Goal => ({ name, mode: 'level', goal: Number(v), op: 'le' });
    return { goals: [g(G.BP.high, bp[1]), g(G.BP.low, bp[2])] };
  }
  const all = amounts(t, G).filter((a) => a.n <= MAX_NUM * 100);
  if (all.length === 0) return null;
  for (const m of G.MEASURES) {
    const x = m.re.exec(t);
    if (!x) continue;
    const from = x.index;
    const to = from + x[0].length;
    const free = all.filter((a) => a.end <= from || a.start >= to);
    const am = free.find((a) => a.start >= to) ?? free[free.length - 1];
    if (!am || am.odd) continue;
    if (MEET.test(t)) continue;
    const money = G.MONEY.test(am.unit) || !!am.money || (am.scaled && !am.unit);
    if (m.money ? am.unit !== '' && !money : money && (G.MONEY.test(am.unit) || !!am.money)) continue;
    if (m.money && G.SUM.test(t)) continue;
    if (EFFORT.test(am.unit) && am.unit !== m.unit) continue;
    if (am.sign && !aimed(am)) return { count: { goal: am.n, unit: am.unit || m.unit || '' } };
    if (!aimed(am) && !m.money && !opOf(t, am, G) && G.CHANGE.test(t) && !G.REACH.test(t.slice(am.end)) && !G.REACH.test(t) && !(am.unit === '%' && m.op === 'ge')) {
      // 사람 · 점수를 '늘리기'는 그 수까지, 몸을 재는 값은 그만큼 바꾸기다('구독자 1000명 늘리기' ↔ '체지방 5% 감량')
      if (am.unit === '%' || G.WEIGHT_UNIT.test(am.unit) || /^(?:인치|cm|インチ|in)$/.test(am.unit)) return { count: { goal: am.n, unit: am.unit } };
    }
    return { goals: [toward(levelOf(t, am, G, m, x[0]), am)] };
  }
  if (onlyNamed) return null;

  if (G.HOLD.test(t)) {
    const i = all.findIndex((a) => G.HOLD_UNIT[a.unit]);
    if (i >= 0) {
      const a = all[i];
      const b = all[i + 1];
      // '1분 30초'는 초로 모아 한 수로
      const joined = b && G.HOLD_UNIT[b.unit] && G.HOLD_UNIT[b.unit] < G.HOLD_UNIT[a.unit];
      const goal = joined ? a.n * G.HOLD_UNIT[a.unit] + b.n * G.HOLD_UNIT[b.unit] : a.n;
      return { goals: [{ name: nameOf(t, a, G), mode: 'level', goal, unit: joined ? G.HOLD_SEC : a.unit }] };
    }
  }
  for (const am of all) {
    if (am.odd && !G.REPS.test(t)) continue;
    const op = opOf(t, am, G);
    if (am.sign && !aimed(am) && (G.LEVEL_UNIT.test(am.unit) || G.WEIGHT_UNIT.test(am.unit))) return { count: { goal: am.n, unit: am.unit } };
    if (G.REPS.test(t) && G.REP_UNIT.test(am.unit) && !G.SUM.test(t)) {
      if (am.n > MAX_REPS || am.n < 1) continue;
      return { goals: [{ ...levelOf(t, am, G), op: undefined, unit: am.unit } as Goal].map(({ op: _o, ...g }) => g as Goal) };
    }
    if (G.WEIGHT_UNIT.test(am.unit)) {
      if (!aimed(am) && !op && G.CHANGE.test(t) && !G.REACH.test(t.slice(am.end)) && !G.REACH.test(t)) return { count: { goal: am.n, unit: am.unit } };
      return { goals: [toward(levelOf(t, am, G), am)] };
    }
    if (G.LEVEL_UNIT.test(am.unit)) return { goals: [toward(levelOf(t, am, G), am)] };
    // 이름과 두 수가 있으면 단위가 없어도 재는 값이다('Push-ups 20 → 50')
    if (aimed(am) && !am.odd && nameOf(t, am, G) !== '') return { goals: [toward(levelOf(t, am, G), am)] };
    if (!op) continue;
    // 방향이 적힌 맨 수('NPS 50 이상') · 넘지 말아야 할 돈과 횟수('지각 5회 이내'). '책 24권 이상'은 쌓는 수다
    const bare = am.unit === '' && !am.odd && nameOf(t, am, G) !== '';
    const capped = LOWER.includes(op) && (G.MONEY.test(am.unit) || !!am.money || /^(?:회|번|명|回|人|times|people)$/.test(am.unit));
    if (bare || capped) return { goals: [levelOf(t, am, G)] };
  }
  return null;
}

// ── 되풀이와 한도 ──────────────────────────────────────────────────────────────

/** '술 주 1회 이하' — 그만큼 하는 습관이 아니라 넘지 않을 한도 */
export function readLimit(t: string, G: GoalWords): Goal | null {
  const m = G.FREQ_LIMIT.exec(t);
  if (!m) return null;
  const word = m[3] && /[a-z]/i.test(m[3]) ? { once: 1, twice: 2, one: 1, two: 2, three: 3, four: 4 }[m[3].toLowerCase()] : undefined;
  const goal = word ?? Number(m[1]);
  if (!Number.isFinite(goal)) return null;
  const raw = m[2]?.toLowerCase() ?? '';
  const unit = !raw || /^(?:x|×|times?)$/.test(raw) ? G.TIMES : raw;
  const name = strip(`${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`.replace(/\s+/g, ' '), G);
  return { name: cap(name).slice(0, TARGET_NAME_MAX), mode: 'level', goal, unit, op: G.FREQ_LT.test(m[0]) ? 'lt' : 'le' };
}

/** 여러 날에 한 번 · 달마다 — 앱의 일정(요일 · 주 N회)으로 옮기거나, 한 해 동안 쌓을 수로 */
export type RepeatRead = { perWeek: number } | { count: { goal: number; unit: string; step: number } } | null;

export function readRepeat(t: string, G: GoalWords): RepeatRead {
  for (const e of G.EVERY) {
    if (!e.re.test(t)) continue;
    if (e.perWeek) return { perWeek: e.perWeek };
    if (e.perYear) return { count: { goal: e.perYear, unit: G.TIMES, step: 1 } };
  }
  const y = G.YEAR_TIMES.exec(t);
  if (y && Number(y[1]) > 1) return { count: { goal: Number(y[1]), unit: G.TIMES, step: 1 } };
  // 주마다 하는 양 — 한 해 쉰두 주로 쌓을 수('주 2권' → 104권). 횟수('주 3회')는 이보다 앞에서 습관으로 읽는다
  const w = G.WEEK?.exec(t);
  if (w) {
    const n = w[1] ? Number(w[1].replace(/,/g, '')) : G.MONTH_WORD[w[2] ?? ''];
    const unit = (w[3] ?? '').replace(/\s+/g, '');
    if (n > 0 && unit && n * 52 <= MAX_NUM) {
      if (/원$|円$/.test(unit)) return { count: { goal: n * 52, unit: cleanUnit(unit), step: n } };
      return { count: { goal: n * 52, unit, step: 1 } };
    }
  }
  const m = G.MONTH.exec(t);
  // 수 없이 적은 달마다의 일은 한 해 열두 번
  if (!m) return G.MONTH_EACH?.test(t) ? { count: { goal: 12, unit: G.TIMES, step: 1 } } : null;
  const en = /month/i.test(m[0]);
  if (en) {
    const sign = m[1];
    const n = m[2] ? Number(m[2].replace(/,/g, '')) * (m[3] ? 1000 : 1) : G.MONTH_WORD[(m[4] ?? 'once').toLowerCase()] ?? 1;
    if (sign) return { count: { goal: n * 12, unit: G.moneyUnit(n, false, sign).unit, step: n } };
    const raw = (m[5] ?? '').toLowerCase();
    // '$'도 단위도 없는 'a month'는 기간이지 되풀이가 아니다
    if (!raw && m[4] && !/^(?:once|twice)$/i.test(m[4])) return null;
    if (!raw && m[2]) return null;
    const unit = !raw || /^(?:x|times?)$/.test(raw) ? G.TIMES : /s$/.test(raw) || raw === 'km' ? raw : `${raw}s`;
    return { count: { goal: n * 12, unit, step: 1 } };
  }
  // 한국어 · 일본어 — 달을 가리키는 말 뒤의 첫 수
  const n = m[1] ? Number(m[1]) : G.MONTH_WORD[m[2] ?? ''];
  const unit = (m[3] ?? '').replace(/\s+/g, '');
  if (!n || !unit) return null;
  if (/원$|円$/.test(unit)) return { count: { goal: n * 12, unit: cleanUnit(unit), step: n } };
  return { count: { goal: n * 12, unit: /^(?:번|度)$/.test(unit) ? G.TIMES : unit, step: 1 } };
}

/** 날수 채우기 — '200일 출석' */
export function readDays(t: string, G: GoalWords): number | null {
  const m = G.DAYS.exec(t);
  return m ? Number(m[1] ?? m[2]) : null;
}

/** 큰돈 모으기 — '1억 모으기' · '3천만원 갚기'(작은 단위는 kindSuggest의 COUNT_UNIT이 읽는다) */
export function readSavings(t: string, G: GoalWords): { goal: number; unit: string } | null {
  if (G.BIG[0][1] !== 1e8) return null;
  // '5천 모으기'의 5천은 5천만이다
  const am = amounts(t, G).map((a) => (a.short && !a.unit ? { ...a, n: a.n * 1e4 } : a)).find((a) => a.scaled && a.n >= 1e6 && (G.MONEY.test(a.unit) || a.unit === ''));
  if (!am || am.odd || (!G.MONEY.test(am.unit) && !G.SUM.test(t))) return null;
  const { n, unit } = G.moneyUnit(am.n, false);
  return n <= MAX_NUM ? { goal: round2(n), unit } : null;
}

// ── 한 칸의 여러 목표 ─────────────────────────────────────────────────────────

const HIDE = '\uE000';

/** 글을 목표마다 나눈다 — 구분점과 이음말로. 요일 묶음 · 분수(120/80) · 천 단위 쉼표는 지킨다. 나눌 데가 없으면 한 개짜리 */
export function splitClauses(t: string, G: GoalWords): string[] {
  const kept: string[] = [];
  const hide = (s: string) => {
    kept.push(s);
    return `${HIDE}${String.fromCharCode(0xe100 + kept.length - 1)}`;
  };
  let masked = t;
  // '현재 70kg, 목표 65kg'은 한 목표다 — 두 수 사이의 구분점에서 나누지 않게 통째로 가린다(뒤에서부터, 자리가 밀리지 않게)
  const all = amounts(t, G);
  for (let i = all.length - 2; i >= 0; i--) {
    const cut = pairCut(t, all[i], all[i + 1], G);
    if (cut) masked = masked.slice(0, cut.from) + hide(masked.slice(cut.from, all[i + 1].end)) + masked.slice(all[i + 1].end);
  }
  for (const re of [/\d\s*\/\s*\d+/g, /\d(?:,\d{3})+(?!\d)/g, ...G.KEEP]) masked = masked.replace(re, (s) => (kept.length < 200 ? hide(s) : s));
  const show = (s: string): string => {
    let out = s;
    for (let guard = 0; guard < 6 && out.includes(HIDE); guard++) out = out.replace(new RegExp(`${HIDE}([\\uE100-\\uE1FF])`, 'g'), (_, c: string) => kept[c.charCodeAt(0) - 0xe100] ?? '');
    return out;
  };
  return masked.split(G.SPLIT).map((s) => show(s).replace(G.JOIN, '').trim()).filter(Boolean);
}

/** 구분점 없이 이어 쓴 여러 목표를 수마다 나눈다 — '체지방 9% 미만 근육량 31kg 이상'. 이름이 빠진 조각이 생기면 나누지 않는다 */
export function splitAmounts(t: string, G: GoalWords): string[] {
  const all = amounts(t, G);
  if (all.length < 2) return [t];
  const out: string[] = [];
  let from = 0;
  for (let i = 0; i < all.length; i++) {
    let am = all[i];
    if (am.start < from) continue;
    const name = strip(t.slice(from, am.start).replace(G.JOIN, ''), G);
    if (!name || !WORD.test(name)) return [t];
    // '70→65kg'은 한 목표다 — 뒤의 수까지 한 조각으로
    if (i + 1 < all.length && pairCut(t, am, all[i + 1], G)) am = all[++i];
    const rest = t.slice(am.end);
    // 단위를 모르는 수('24권')는 붙은 글자까지를 단위로 본다
    const unit = am.odd ? /^[A-Za-z가-힣ァ-ヶぁ-ん一-鿿]+/.exec(rest)?.[0].length ?? 0 : 0;
    const op = G.AFTER.map(([re]) => re.exec(rest.slice(unit))).find(Boolean)?.[0].length ?? 0;
    out.push(t.slice(from, am.end + unit + op).trim().replace(G.JOIN, ''));
    from = am.end + unit + op;
  }
  const tail = t.slice(from).trim();
  if (tail && out.length > 0) out[out.length - 1] = `${out[out.length - 1]} ${tail}`;
  return out;
}

// ── 글에 적힌 마감 ─────────────────────────────────────────────────────────────

const pad = (n: number) => String(n).padStart(2, '0');
const lastDay = (y: number, m: number) => new Date(y, m, 0).getDate();
const dateOf = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(Math.min(d, lastDay(y, m)))}`;
const EN_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** 'N월까지' · '연말까지' · 'by June 30' → 날짜와, 그 말을 뺀 글. 해를 적지 않았고 이미 지난 달이면 다음 해로 본다 */
export function readDue(t: string, now: Date, G: GoalWords): { rest: string; due?: string } {
  const Y = now.getFullYear();
  const M = now.getMonth() + 1;
  const today = dateOf(Y, M, now.getDate());
  const cut = (m: RegExpExecArray, due: string | undefined) => ({
    rest: `${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').trim(),
    ...(due && due >= today ? { due } : {}),
  });
  const on = (year: number | undefined, month: number, day: number): string | undefined => {
    if (month < 1 || month > 12 || day < 1 || day > lastDay(year ?? Y, month)) return undefined;
    if (year) return dateOf(year, month, day);
    const d = dateOf(Y, month, day);
    return d >= today ? d : dateOf(Y + 1, month, day);
  };
  const num = (s?: string) => (s ? Number(s) : undefined);
  const md = G.DUE.MONTH_DAY.exec(t);
  if (md) return cut(md, on(num(md[1] ?? md[4]), Number(md[2] ?? md[5]), Number(md[3] ?? md[6])));
  const mo = G.DUE.MONTH_ONLY.exec(t);
  if (mo) {
    const month = Number(mo[2]);
    const year = num(mo[1]);
    return cut(mo, month >= 1 && month <= 12 ? on(year, month, lastDay(year ?? Y, month)) : undefined);
  }
  const en = G.DUE.EN?.exec(t);
  if (en) {
    const month = EN_MONTHS.indexOf(en[1].slice(0, 3).toLowerCase()) + 1;
    const year = num(en[3]);
    return cut(en, on(year, month, num(en[2]) ?? lastDay(year ?? Y, month)));
  }
  for (const [re, w] of G.DUE.WORDS) {
    const m = re.exec(t);
    if (!m) continue;
    if (w === 'year') return cut(m, dateOf(Y, 12, 31));
    if (w === 'month') return cut(m, dateOf(Y, M, 31));
    if (w === 'next') return cut(m, M === 12 ? dateOf(Y + 1, 1, 31) : dateOf(Y, M + 1, 31));
    return cut(m, on(undefined, 6, 30));
  }
  return { rest: t };
}
