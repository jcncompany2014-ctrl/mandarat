// 칸 글에서 실천 유형을 알아본다 — 규칙 기반(AI 호출 없음), 단위 테스트로 고정.
// "주 3회 운동" → 주 3회 습관, "책 12권 읽기" → 12권 쌓기, "감사 표현하기" → 마음가짐 …
// 글의 글자로 규칙을 고른다: 한글이 있으면 한국어, 가나·한자가 있으면 일본어, 그 밖은 영어.
// 재는 값 · 여러 목표 · 달마다 · 마감은 goalText.ts가 읽고, 여기서는 읽는 차례와 유형을 정한다.
// 규칙의 말 무리는 src/i18n/<언어>/{kindSuggest,goalText}.data.ts에 있다. 이름(label)은 글의 언어가 아니라 앱 언어(msg().kinds)로 붙는다.
// 확실하지 않으면 아무것도 고르지 않는다(null) — 사람이 고르면 된다.
import type { Action, MandaratDoc, Target } from '../types';
import type { KindConfig } from './kinds';
import { configOf, parseNum } from './kinds';
import { computeTodayItems, kindOf, normalizeDays, ymd } from './routine';
import { configCell } from './history';
import { MAX_NUM, round2 } from './amount';
import { digitCounts, readDays, readDue, readLevel, readLimit, readRepeat, readSavings, splitAmounts, splitClauses, sumGoal, type GoalWords } from './goalText';
import { MAX_TARGETS, TARGET_NAME_MAX, cleanTargets, firstTargetId, randomTargetId, targetGoalText } from './targets';
import { lang as appLang, msg, type Lang } from '../i18n';
import * as KO from '../i18n/ko/kindSuggest.data';
import * as JA from '../i18n/ja/kindSuggest.data';
import * as EN from '../i18n/en/kindSuggest.data';
import { GOAL as KO_GOAL } from '../i18n/ko/goalText.data';
import { GOAL as JA_GOAL } from '../i18n/ja/goalText.data';
import { GOAL as EN_GOAL } from '../i18n/en/goalText.data';

export interface KindSuggestion extends KindConfig {
  /** '주 3회 습관' · '매일 습관' · '12권 쌓기' · '한 번 하는 일' · '마음가짐' — 'X 같아요'·josa(X, '으로/로') 문장에 그대로 들어간다 */
  label: string;
  /** 한 칸에 습관과 다른 일이 함께 적혔다 — 빈칸에 하나씩 나눠 적을 수 있는 조각들(둘 이상) */
  split?: KindPart[];
}

/** 나눠 적을 조각 하나 — 글과 그 글의 유형 */
export interface KindPart {
  text: string;
  cfg: KindConfig;
}

/** 이름이 붙기 전의 제안 — 언어별 규칙이 돌려준다 */
type Guess = Omit<KindSuggestion, 'label'>;
type Goal = Omit<Target, 'id'>;

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const HANGUL = /[ᄀ-ᇿ㄰-㆏가-힯]/;
const KANA_KANJI = /[぀-ヿ㐀-䶿一-鿿豈-﫿]/;

const habitDays = (days: number[]): Guess => ({ kind: 'habit', days: normalizeDays(days) });
const perWeek = (n: number): Guess => (n >= 7 ? habitDays(EVERY_DAY) : { kind: 'habit', perWeek: n });
const counted = (n: number, unit: string): Guess => ({ kind: 'count', goal: n, unit, step: 1, count: 0 });
const numbered = (goals: readonly Goal[]): Target[] => goals.map((g, i) => ({ id: `t${i + 1}`, ...g }));
const targets = (goals: readonly Goal[]): Guess => ({ kind: 'target', targets: numbered(goals) });
const own = <T>(o: Readonly<Record<string, T>>, k: string): T | undefined => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);

/** 걸린 시간을 재는 목표를 알아보는 말 무리 — 세 언어의 자료(kindSuggest.data)가 같은 이름으로 갖는다 */
interface TimedRules {
  DURATION: RegExp;
  TIME_LIMIT: RegExp;
  RECORD: RegExp;
  RACE: RegExp;
  ROUTINE: RegExp;
  SUB_TIME: RegExp;
}

/**
 * 걸린 시간을 재는 목표인가 — '하프 마라톤 2시간 안에 완주' · '10km 55분 안에' · '풀코스 4시간 30분'.
 * 시간 길이에 한도('안에' · '이내' · '까지')가 붙었거나, 시간 길이가 기록의 말 · 경기 · 거리와 함께 나올 때다.
 * 한 번 해내면 끝나는 일이라, 짧은 시간('공부 2시간' · '10분')을 날마다 하는 일로 읽는 규칙보다 먼저 본다.
 * 잠드는 시각 · 연습 같은 말(ROUTINE)이 있으면 날마다 하는 일로 남긴다. 반복하는 말(매일 · 주 N회 · 요일)은 이보다 앞에서 읽는다.
 */
function timedResult(t: string, r: TimedRules): boolean {
  if (r.SUB_TIME.test(t)) return true;
  if (r.ROUTINE.test(t)) return false;
  return r.TIME_LIMIT.test(t) || (r.DURATION.test(t) && (r.RECORD.test(t) || r.RACE.test(t)));
}

/** 글의 글자 → 규칙의 언어 */
export function textLang(text: string): Lang {
  if (HANGUL.test(text)) return 'ko';
  if (KANA_KANJI.test(text)) return 'ja';
  return 'en';
}

function targetLabel(list: readonly Target[], l: Lang): string {
  const k = msg(l).kinds;
  return list.length === 1 ? k.suggestTarget({ goal: targetGoalText(list[0], l) }) : k.suggestTargets({ n: list.length });
}

/** 제안에 앱 언어의 이름을 붙인다 */
function named(p: Guess, l: Lang): KindSuggestion {
  const k = msg(l).kinds;
  const label =
    p.kind === 'habit' ? (p.perWeek ? k.suggestPerWeek({ n: p.perWeek }) : k.suggestDays({ dows: p.days ?? EVERY_DAY }))
      : p.kind === 'count' ? k.suggestCount({ n: p.goal ?? 0, unit: p.unit ?? '' })
        : p.kind === 'target' ? targetLabel(p.targets ?? [], l)
        : p.kind === 'once' ? k.suggestOnce
          : k.suggestMind;
  return { ...p, label };
}

/**
 * 칸 글 → 유형 제안. 이름은 l(기본: 지금 앱 언어)로 붙는다.
 * 규칙의 언어는 글의 글자로 고른다(textLang) — 일본어 화면에서 한국어로 적어도 한국어 규칙이 읽는다.
 * 글에 마감이 적혀 있으면(6월까지) 그 말을 빼고 읽고, 한 번 하는 일에는 마감도 함께 권한다(now: 지난 달을 다음 해로 볼 기준).
 */
export function suggestKind(text: string, l: Lang = appLang(), now: Date = new Date()): KindSuggestion | null {
  const t = text.replace(/\s+/g, ' ').trim();
  if (!t) return null;
  const tl = textLang(t);
  const [G, one]: [GoalWords, (s: string) => Guess | null] = tl === 'ko' ? [KO_GOAL, suggestKo] : tl === 'ja' ? [JA_GOAL, suggestJa] : [EN_GOAL, suggestEn];
  const src = tl === 'ja' ? t.normalize('NFKC') : tl === 'ko' ? t.replace(KO.KILO, (_s, d: string) => `${d}${!KO.KILO_KG.test(t) && KO.KILO_KM.test(t) ? 'km' : 'kg'}`) : t;
  const { rest, due } = readDue(src, now, G);
  let p = readAll(rest || src, G, one);
  // 마감이 적힌 일은 끝이 있다 — 다른 유형으로 읽히지 않으면 한 번
  if (due && (!p || p.kind === 'once')) p = { kind: 'once', due };
  return p ? named(tl === 'en' && l !== 'en' ? localUnits(p, (l === 'ko' ? KO_GOAL : JA_GOAL).LATIN_UNIT) : p, l) : null;
}

/** 한글도 가나도 없는 글('TOEIC 900')은 영어 규칙이 읽는다 — 붙여 준 단위는 앱의 말로 */
function localUnits(p: Guess, words: Readonly<Record<string, string>>): Guess {
  const of = (u: string) => own(words, u) ?? u;
  return {
    ...p,
    ...(p.unit ? { unit: of(p.unit) } : {}),
    ...(p.targets ? { targets: p.targets.map((t) => (t.unit ? { ...t, unit: of(t.unit) } : t)) } : {}),
  };
}

/** 이름 · 아주 짧은 글로만 적은 목표로 볼 수 있는가('오픽 AL' · 'JLPT N2') — 숫자 목표 옆에서만 쓴다 */
const SHORT_GOAL = /^(?=.{2,14}$)(?=.*[A-Za-z0-9]).*$/;

/**
 * 글 전체를 읽는다 — 구분점 · 이음말로 나뉜 목표가 저마다 읽히면 한 칸에 여러 목표로 담는다.
 * - 재는 값 · 더하는 수가 하나라도 있고 나머지도 목표로 읽히면(한 번 하는 일, 짧은 이름) 목표치 칸.
 * - 습관이 섞여 있으면 한 칸으로 합칠 수 없다(체크는 하나다) — 글 전체를 읽은 유형에 나눠 적을 조각을 붙인다.
 * - 한 조각이라도 무엇인지 모르면 나누지 않는다('가족, 친구와 여행 2번').
 */
function readAll(t: string, G: GoalWords, one: (s: string) => Guess | null): Guess | null {
  const whole = () => one(t);
  let parts = splitClauses(t, G);
  if (parts.length < 2) {
    parts = splitAmounts(t, G);
    // 구분점이 없을 때는 모두 수로 읽힐 때만 — '10km 55분' 같은 한 목표를 쪼개지 않게
    if (parts.length < 2 || !parts.every((x) => isNumeric(one(x)))) return whole();
  }
  if (parts.length > MAX_TARGETS + 2) return whole();
  const reads = parts.map((text) => ({ text, g: one(text) }));
  const habits = reads.filter((r) => r.g?.kind === 'habit').length;
  const numeric = reads.filter((r) => isNumeric(r.g)).length;
  if (habits > 0) {
    const read = whole();
    if (!reads.every((r) => r.g && r.g.kind !== 'mind')) return read;
    // 일정이나 시간만 적힌 조각은 따로 할 일이 아니다('기타 연습 20분, 주 5회') — 할 일이 둘 이상일 때만 나눠 적기를 권한다
    const only = G.SCHEDULE_ONLY;
    if (only && reads.filter((r) => !only.test(r.text.trim())).length < 2) return read;
    // 통째로는 못 읽어도('필사 매일 1쪽, 독후감 월 2편') 조각을 다 알면 습관으로 두고 나눠 적기를 권한다
    const w = read ?? (reads.find((r) => r.g?.kind === 'habit')?.g as Guess);
    const split = reads.map((r) => ({ text: r.text, cfg: withSuggestion({ kind: 'once' }, { ...(r.g as Guess), label: '' }) }));
    return { ...w, split };
  }
  const goals = reads.flatMap((r): (Goal | null)[] => {
    const g = r.g;
    if (g?.kind === 'target') return (g.targets ?? []).map(({ id: _id, ...x }) => x);
    if (g?.kind === 'count') return [sumGoal(r.text, g.goal ?? 1, g.unit ?? '', g.step ?? 1, G)];
    if (g?.kind === 'once' || (!g && numeric > 0 && SHORT_GOAL.test(r.text))) return [{ name: r.text.slice(0, TARGET_NAME_MAX), mode: 'check', goal: 1 }];
    return [null];
  });
  if (goals.length < 2 || goals.length > MAX_TARGETS || goals.some((g) => g === null)) return whole();
  return targets(goals as Goal[]);
}

const isNumeric = (g: Guess | null): boolean => g?.kind === 'target' || g?.kind === 'count';
/** 한 번에 해내는 횟수로 볼 만한 수(goalText의 MAX_REPS와 같다) */
const MAX_REPS = 300;

/** 되풀이하는 말보다 먼저 — 넘지 않을 한도('술 주 1회 이하') */
function limitGuess(t: string, G: GoalWords): Guess | null {
  const g = readLimit(t, G);
  return g ? targets([g]) : null;
}

/** 요일 · 날마다의 말이 없을 때 — 이름 있는 재는 값('월 매출 1000만원')과 달마다 · 격주 */
function measuredOrMonthly(t: string, G: GoalWords): Guess | null {
  const lv = readLevel(t, G, true);
  if (lv) return 'goals' in lv ? targets(lv.goals) : counted(lv.count.goal, lv.count.unit);
  const rp = readRepeat(t, G);
  if (!rp) return null;
  if ('perWeek' in rp) return perWeek(rp.perWeek);
  return { ...counted(rp.count.goal, rp.count.unit), step: rp.count.step };
}

/** 이름이 없어도 재는 값인 것('65kg 만들기' · '턱걸이 10개'), 날수 채우기, 끊는 일, 큰돈 모으기 */
function measuredLoose(t: string, G: GoalWords, ends: boolean): Guess | null {
  const read = readLevel(t, G);
  // 이름 없는 비율에 끝이 있는 말이 붙으면 한 번 하는 일이다('Set up automatic savings of 10%')
  const lv = ends && read && 'goals' in read && read.goals[0].unit === '%' ? null : read;
  if (lv) return 'goals' in lv ? targets(lv.goals) : counted(lv.count.goal, lv.count.unit);
  const days = readDays(t, G);
  if (days !== null) return counted(days, G.DAY_UNIT);
  if (G.QUIT.test(t)) return habitDays(EVERY_DAY);
  const won = readSavings(t, G);
  return won ? counted(won.goal, won.unit) : null;
}

// ── 한국어 ────────────────────────────────────────────────────────────────────

/** '일요일' · '월·수·금' · '화/목요일' · '월수금'(세 글자 이상) — 요일로 읽히는 부분만 */
function weekdaysKo(t: string): number[] {
  const found = new Set<number>();
  for (const m of t.matchAll(KO.DOW_NAME)) found.add(KO.DOW[m[1]]);
  for (const m of t.matchAll(KO.DOW_LIST)) {
    for (const ch of m[1].replace(KO.DOW_LIST_SEP, '')) found.add(KO.DOW[ch]);
  }
  // 붙여 쓴 요일: 세 글자 이상, 또는 뒤에 요일·마다가 붙은 두 글자 — '가족 화목' 같은 말은 건너뛴다
  for (const m of t.matchAll(KO.DOW_RUN)) {
    const letters = m[1];
    if (new Set(letters).size !== letters.length) continue; // '일일' 같은 말
    if (letters.length < 3 && !m[2]) continue;
    for (const ch of letters) found.add(KO.DOW[ch]);
  }
  for (const m of t.matchAll(KO.DOW_PAIR)) if (m[1][0] !== m[1][1]) for (const ch of m[1]) found.add(KO.DOW[ch]);
  // 월~금 — 앞 요일에서 뒤 요일까지 차례로
  for (const m of t.matchAll(KO.DOW_RANGE)) {
    const to = KO.DOW[m[2]];
    for (let d = KO.DOW[m[1]], k = 0; k < 7; d = (d + 1) % 7, k++) {
      found.add(d);
      if (d === to) break;
    }
  }
  return [...found];
}

function suggestKo(text: string): Guess | null {
  const t = digitCounts(text, KO_GOAL);
  // 1) 주 N회
  const limit = limitGuess(t, KO_GOAL);
  if (limit) return limit;
  const pw = t.match(KO.PER_WEEK);
  if (pw) {
    const n = Number(pw[1]);
    if (n >= 1) return perWeek(n);
  }
  const wd = weekdaysKo(t);
  if (wd.length === 0 && ![KO.WEEKDAYS, KO.WEEKENDS, KO.DAILY_WORDS].some((re) => re.test(t))) {
    const m = measuredOrMonthly(t, KO_GOAL);
    if (m) return m;
  }
  if (KO.MONTHLY.test(t)) return null;

  // 2) 요일 — 평일·주말·요일 이름
  if (KO.WEEKDAYS.test(t)) return habitDays([1, 2, 3, 4, 5]);
  if (KO.WEEKENDS.test(t)) return habitDays([0, 6]);
  if (wd.length > 0) return habitDays(wd);

  // 3) 날마다
  if (KO.DAILY_WORDS.test(t)) return habitDays(EVERY_DAY);
  // 걸린 시간을 재는 목표는 한 번 — 아래의 짧은 시간 · 분 규칙이 날마다 하는 일로 읽기 전에
  if (!KO.WEEKLY.test(t) && timedResult(t, KO)) return { kind: 'once' };
  if (!KO.WEEKLY.test(t)) {
    const m = measuredLoose(t, KO_GOAL, KO.ONCE.test(t));
    if (m) return m;
  }
  const hours = t.match(KO.HOURS);
  if (hours && Number(hours[1]) < 10) return habitDays(EVERY_DAY);
  if (KO.DAILY_HINTS.some((re) => re.test(t))) return habitDays(EVERY_DAY);
  if (KO.WEEKLY.test(t)) return perWeek(1);

  // 4) 숫자 + 단위 → 쌓기 (1이면 한 번)
  const cm = t.match(KO.COUNT_UNIT);
  if (cm) {
    const n = parseNum(cm[1]);
    const raw = cm[2].replace(/\s+/g, '').toLowerCase();
    const unit = KO.MONEY_SPACE.get(raw) ?? KO.UNIT_ALIAS.get(raw) ?? raw;
    if (n !== undefined && n > 0) {
      if (n === 1 && KO.SINGLE_UNITS.has(unit)) return { kind: 'once' };
      // 닿을 수준은 쌓는 수가 아니다 — 몸무게 · 드는 무게(덜고 더하는 말이 없을 때), 한 번에 해내는 운동 횟수
      if (unit === 'kg' && (!KO.KG_CHANGE.test(t) || KO.KG_TARGET.test(t))) return { kind: 'once' };
      // 한 번에 해낼 수 없는 큰 수는 쌓아 가는 수다('팔굽혀펴기 1,000개')
      if (KO.REP_UNITS.has(unit) && KO.REPS.test(t) && n <= MAX_REPS) return { kind: 'once' };
      if (unit === 'km' && n < KO.SHORT_KM) return null;
      return counted(n, unit);
    }
  }

  // 5) 마음가짐 — 태도와 생각
  if (KO.MIND.test(t)) return { kind: 'mind' };
  // 6) 끝이 있는 일 · 닿을 수준('토익 900점' · '체지방 15%')
  if (KO.ONCE.test(t) || KO.LEVEL.test(t)) return { kind: 'once' };
  return null;
}

// ── 日本語 ────────────────────────────────────────────────────────────────────

/** '日曜' · '月・水・金' · '火/木' · '月水金'（3字以上）· '火木に' · '月〜金' · '月曜から金曜まで'（間の曜日も） */
function weekdaysJa(t: string): number[] {
  const found = new Set<number>();
  for (const m of t.matchAll(JA.DOW_RANGE)) {
    // 月〜金、土〜日、金〜月（週末をまたぐ）
    for (let d = JA.DOW[m[1]]; ; d = (d + 1) % 7) {
      found.add(d);
      if (d === JA.DOW[m[2]]) break;
    }
  }
  for (const m of t.matchAll(JA.DOW_NAME)) found.add(JA.DOW[m[1]]);
  for (const m of t.matchAll(JA.DOW_LIST)) {
    for (const ch of m[1].replace(JA.DOW_LIST_SEP, '')) found.add(JA.DOW[ch]);
  }
  for (const m of t.matchAll(JA.DOW_RUN)) {
    const letters = m[1];
    if (new Set(letters).size !== letters.length) continue;
    if (letters.length < 3 && !m[2]) continue;
    for (const ch of letters) found.add(JA.DOW[ch]);
  }
  return [...found];
}

/**
 * 読む前に形をそろえる — 書き方が違うだけの文を、規則が知っている形にする（JA.TIDY）。
 * '3回/週' → '週3回' · '月2〜3冊' → '月2冊' · '週2でジム' → '週2回でジム' · '体重5kg減' → '体重-5kg' · '貯金50万' → '貯金50万円' · '3キロ走る' → '3km走る'
 */
function tidyJa(text: string): string {
  let t = digitCounts(text.normalize('NFKC'), JA_GOAL);
  if (JA.MONEY_TALK.test(t)) t = t.replace(JA.BARE_MAN, '$1万円');
  if (JA.KILO_KM.test(t) && !JA.KILO_KG.test(t)) t = t.replace(JA.KILO, '$1km');
  for (const [re, to] of JA.TIDY) t = t.replace(re, to);
  return t;
}

/** 符号の付いた金額（'年収+100万円'）は円のまま積み上げになる — 万円にそろえる */
function inMan(g: Guess): Guess {
  if (g.kind !== 'count' || g.unit !== '円' || (g.step ?? 1) !== 1 || (g.goal ?? 0) < 1e4) return g;
  const { n, unit } = JA_GOAL.moneyUnit(g.goal ?? 0, false);
  return { ...g, goal: n, unit };
}

function suggestJa(text: string): Guess | null {
  const t = tidyJa(text);
  // 1) 週N回
  const limit = limitGuess(t, JA_GOAL);
  if (limit) return limit;
  const pw = t.match(JA.PER_WEEK);
  if (pw) {
    const n = own(JA.KANJI_NUM, pw[1]) ?? Number(pw[1]);
    if (n >= 1) return perWeek(n);
  }
  const wd = weekdaysJa(t);
  if (wd.length === 0 && ![JA.WEEKDAYS, JA.WEEKENDS, JA.DAILY_WORDS].some((re) => re.test(t))) {
    const m = measuredOrMonthly(t, JA_GOAL);
    // 週に1つ（週1冊 · 週1本）は1年で52の積み上げではなく週1回の習慣 — お金（週1万円）は積み上げのまま
    if (m?.kind === 'count' && m.goal === 52 && !/円$/.test(m.unit ?? '') && JA_GOAL.WEEK?.test(t)) return perWeek(1);
    if (m) return inMan(m);
  }
  if (JA.MONTHLY.test(t)) return null;

  // 2) 曜日
  if (JA.WEEKDAYS.test(t)) return habitDays([1, 2, 3, 4, 5]);
  if (JA.WEEKENDS.test(t)) return habitDays([0, 6]);
  if (wd.length > 0) return habitDays(wd);

  // 3) 毎日
  if (JA.DAILY_WORDS.test(t) || JA.SCREEN_LIMIT.test(t)) return habitDays(EVERY_DAY);
  // かかった時間を測る目標は一度きり — 下の短い時間・分の規則が毎日の行動と読む前に
  if (!JA.WEEKLY.test(t) && timedResult(t, JA)) return { kind: 'once' };
  if (!JA.WEEKLY.test(t)) {
    const m = measuredLoose(t, JA_GOAL, JA.ONCE.test(t));
    if (m) return inMan(m);
  }
  const hours = t.match(JA.HOURS);
  if (hours && Number(hours[1]) < 10) return habitDays(EVERY_DAY);
  if (JA.DAILY_HINTS.some((re) => re.test(t))) return habitDays(EVERY_DAY);
  if (JA.WEEKLY.test(t)) return perWeek(1);

  // 4) 数 + 単位 → 積み上げ（1なら一度きり）
  const cm = t.match(JA.COUNT_UNIT);
  if (cm) {
    const n = parseNum(cm[1]);
    let unit = cm[2].toLowerCase();
    if (unit === 'キロメートル') unit = 'km';
    else if (unit === 'キログラム') unit = 'kg';
    else if (unit === 'キロ') unit = JA.KG_CONTEXT.test(t) ? 'kg' : JA.KM_CONTEXT.test(t) ? 'km' : unit;
    if (n !== undefined && n > 0) {
      // 上限（「3冊以内」「コーヒーは3杯まで」）は積み上げる数ではない
      const after = t.slice((cm.index ?? 0) + cm[0].length);
      if (JA.COUNT_CAP.test(after) || (unit === '杯' && JA.CUP_CAP.test(after))) return null;
      if (n === 1 && JA.SINGLE_UNITS.has(unit)) return { kind: 'once' };
      // 届く水準は積み上げる数ではない — 体重・持ち上げる重さ（減らす・増やす語がないとき）、一度にこなす運動の回数
      if (unit === 'kg' && (!JA.KG_CHANGE.test(t) || JA.KG_TARGET.test(t))) return { kind: 'once' };
      if (JA.REP_UNITS.has(unit) && JA.REPS.test(t)) return { kind: 'once' };
      if (unit === 'km' && n < JA.SHORT_KM) return null;
      return counted(n, unit);
    }
  }

  // 5) 心がけ
  if (JA.MIND.test(t)) return { kind: 'mind' };
  // 6) 終わりのあること・届く水準（「TOEIC 900点」「体脂肪率15%」）
  if (JA.ONCE.test(t) || JA.LEVEL.test(t)) return { kind: 'once' };
  return null;
}

// ── English ──────────────────────────────────────────────────────────────────

/** A spelled-out or written number: '12' · '1,000' · 'twelve' · 'twenty-four' · 'a hundred' · 'two dozen' — 뒤에 붙은 큰 수의 말(k · million)을 곱한다 */
function numberEn(s: string, scale?: string): number | undefined {
  const times = scale ? own(EN.SCALE, scale) ?? 1 : 1;
  const digits = parseNum(s);
  if (digits !== undefined) return round2(digits * times);
  let n = 0;
  for (const w of s.split(/[\s-]+/)) {
    const v = own(EN.NUM_WORDS, w);
    const by = own(EN.NUM_TIMES, w);
    if (v !== undefined) n += v;
    else if (by !== undefined) n = (n || 1) * by;
    else if (!/^an?$/.test(w)) return undefined;
  }
  return n > 0 ? n * times : undefined;
}

/**
 * 주마다 하는 양 — 횟수('3x a week' · '5 nights a week')는 이보다 앞에서 습관으로 읽는다.
 * - 돈('save $50 a week')은 한 해 쉰두 주 동안 쌓을 수 — 달마다 모으는 돈처럼 한 번에 그만큼씩 더한다.
 * - 둘 이상의 양('read 2 books a week' · '150 minutes of cardio a week')도 한 해에 쌓을 수.
 * - 기간이 적혀 있으면 그 기간만큼만 센다('save $50 a week for 10 weeks' → 500).
 * - 하나('a book a week' · 'one paper a week')는 주 1회 습관.
 * 넘지 않을 한도('at most 2 takeaways a week')는 여기서 읽지 않는다(undefined — 다음 규칙으로).
 * 주마다 바꾸는 몸무게('lose 1 lb a week')는 끝을 알 수 없어 고르지 않는다(null).
 */
function weeklyEn(t: string): Guess | null | undefined {
  if (EN.CAP.test(t)) return undefined;
  const span = t.match(EN.WEEK_SPAN);
  const spanN = span ? (/^an?$/.test(span[1]) ? 1 : numberEn(span[1])) : undefined;
  const weeks = span && spanN !== undefined && spanN > 0 ? Math.round(spanN * (own(EN.SPAN_WEEKS, span[2]) ?? 52)) : 52;
  const yearly = (n: number, unit: string, step: number): Guess | null => (n * weeks <= MAX_NUM ? { ...counted(round2(n * weeks), unit), step } : null);
  const cash = t.match(EN.WEEK_MONEY);
  if (cash) {
    const n = numberEn(cash[2], cash[3]);
    return n !== undefined && n > 0 ? yearly(n, own(EN.MONEY_UNIT, cash[1]) ?? cash[1], n) : null;
  }
  const m = t.match(EN.WEEK_AMOUNT);
  if (!m) return undefined;
  const n = /^an?$/.test(m[1]) ? 1 : numberEn(m[1], m[2]);
  const words = m[3].split(' ');
  // '150 minutes of cardio' — 세는 말은 수 바로 뒤의 낱말이다. 그 밖에는 주마다의 말 바로 앞 낱말('2 blog posts')
  const of = words.indexOf('of');
  if (of > 1 || (of < 0 && words.length > 3)) return undefined;
  const word = of === 1 ? words[0] : words[words.length - 1];
  if (n === undefined || n <= 0 || of === 0) return undefined;
  if (EN.WEEK_WEIGHT.test(word) && !(/^pounds?$/.test(word) && EN.SAVING.test(t))) return null;
  if (n < 1) return undefined;
  if (EN.WEEK_CASH.test(word) || /^pounds?$/.test(word)) return yearly(n, word === 'pounds' || word === 'pound' ? 'pounds' : own(EN.UNIT_ALIAS, word) ?? word, n);
  if (n === 1) return perWeek(1);
  // 둘 이상이면 여럿을 가리키는 말이어야 한다 — '30 minute walk a week'의 'walk'는 세는 말이 아니다
  if (!/[a-rt-z]s$/.test(word) && !EN.WEEK_MEASURE.test(word)) return undefined;
  return yearly(n, own(EN.UNIT_ALIAS, word) ?? word, 1);
}

/**
 * 닫힌 단위 목록에 없는 세는 말 — 'solve 200 LeetCode problems' → 200 problems, 'finish 3 online courses' → 3 courses.
 * 둘 이상이고 여럿을 가리키는 낱말일 때만. 기간 · 하루치 양 · 차례를 가리키는 수('top 3')는 건너뛴다.
 * 날마다 쓰는 글자 수일 수 있는 것('write 500 words')은 고르지 않는다(null). 읽을 것이 없으면 undefined.
 */
function countNounEn(c: string): Guess | null | undefined {
  if (EN.CONSUME.test(c) || EN.RITUAL.test(c) || EN.COUNT_CAP.test(c)) return undefined;
  for (const m of c.matchAll(EN.COUNT_NOUN)) {
    const n = numberEn(m[1], m[2]);
    const unit = m[4].split(/\s+/).pop() ?? '';
    if (n === undefined || n < 2 || n > MAX_NUM || EN.NOT_COUNTED.has(unit) || (n <= EN.ONE_SITTING_MAX && EN.SMALL_NOT_COUNTED.has(unit))) continue;
    if (EN.LABEL_BEFORE.test(c.slice(0, m.index)) || (n <= EN.ONE_SITTING_MAX && EN.ONE_SITTING.test(c))) continue;
    // '2027 goals'의 수는 해다
    if (/^20[23]\d$/.test(m[1])) continue;
    if (unit === 'words' && n < 1000 && /\bwrit(?:e|ing)\b/.test(c)) return null;
    if (unit === 'steps' && n < EN.DAILY_STEPS_MAX) return habitDays(EVERY_DAY);
    const kind = EN.NOUN_KIND.exec(m[3])?.[1];
    return counted(n, kind ? `${kind} ${unit}` : unit);
  }
  return undefined;
}

/** Day names: 'Sunday' · 'Mon/Wed/Fri' · 'Mon-Fri' · 'MWF' */
function weekdaysEn(t: string, original: string): number[] {
  const found = new Set<number>();
  const range = t.match(EN.DAY_RANGE);
  if (range) {
    const a = own(EN.DAY_SHORT, range[1].slice(0, 3));
    const b = own(EN.DAY_SHORT, range[2].slice(0, 3));
    if (a !== undefined && b !== undefined) {
      // Mon-Fri, Sat-Sun, Fri-Mon (wrapping through the weekend)
      for (let d = a; ; d = (d + 1) % 7) {
        found.add(d);
        if (d === b) break;
      }
      return [...found];
    }
  }
  // 'by Friday' · 'next Tuesday'는 그날 하루다 — 되풀이하는 요일로 읽지 않는다
  const repeating = t.replace(EN.DAY_ONCE_ALL, ' ');
  for (const [re, d] of EN.DAY_FULL) if (re.test(repeating)) found.add(d);
  for (const m of t.matchAll(EN.DAY_SHORT_LIST)) {
    for (const w of m[0].matchAll(EN.DAY_SHORT_WORD)) {
      const d = own(EN.DAY_SHORT, w[0]);
      if (d !== undefined) found.add(d);
    }
  }
  for (const [re, days] of EN.DAY_LETTERS) if (re.test(original)) for (const d of days) found.add(d);
  return [...found];
}

/**
 * 영어 글 다듬기 — 재는 것의 이름에 붙여 쓴 수를 띄우고('TOEIC800' → 'TOEIC 800' · 'BMI22' → 'BMI 22'),
 * 스톤을 한 수로 풀어 쓴다('12st' → '12 stone' · '10 stone 7' → '10.5 stone'). 서수('1st' · '21st')와 이름이 아닌 것('MP3')은 그대로 둔다.
 */
function spacedEn(text: string): string {
  return text
    .replace(/\b[A-Za-z]{2,}(?=\d)/g, (w) => (EN_GOAL.MEASURES.some((m) => m.re.test(w)) ? `${w} ` : w))
    .replace(/\b(\d+(?:\.\d+)?)st\b/gi, (s, n: string) => (/(?:^|[^1])1$/.test(n) ? s : `${n} stone`))
    .replace(/\b(\d+) ?stone (\d{1,2})(?: ?(?:lbs?|pounds?))?(?![\w%.])/gi, (s, st: string, lb: string) => (Number(lb) < 14 ? `${round2(Number(st) + Number(lb) / 14)} stone` : s));
}

/**
 * 영어 목표 이름 다듬기 — 동사만 남은 이름과 빈 이름을 재는 것의 이름으로.
 * 몸무게('Get down to 150 lbs' · 'Weigh 70kg')는 'Weight', 사람 수('Get 10,000 followers')는 그 단위('Followers' · 'Instagram followers').
 */
function tidyEn(p: Guess | null): Guess | null {
  if (!p?.targets) return p;
  const name = (x: Target): string => {
    const unit = x.unit ?? '';
    if (x.mode !== 'level') return x.name;
    const left = EN.NAME_VERB.test(x.name) ? '' : x.name;
    if (left === 'Weigh' || (left === '' && EN.WEIGHT_UNITS.has(unit))) return 'Weight';
    if (!EN.PEOPLE_UNITS.has(unit) || left.toLowerCase().includes(unit)) return left;
    const full = left ? `${left} ${unit}` : `${unit[0].toUpperCase()}${unit.slice(1)}`;
    return full.length <= TARGET_NAME_MAX ? full : left;
  };
  return { ...p, targets: p.targets.map((x) => ({ ...x, name: name(x) })) };
}

function suggestEn(text: string): Guess | null {
  return tidyEn(readEn(spacedEn(text)));
}

function readEn(original: string): Guess | null {
  const t = original.toLowerCase();
  // 1) N times a week
  const limit = limitGuess(original, EN_GOAL);
  if (limit) return limit;
  const pw = t.match(EN.PER_WEEK);
  if (pw) {
    const n = pw[1] !== undefined ? numberEn(pw[1]) : own(EN.TIMES_WORDS, pw[2]);
    if (n !== undefined && n >= 1) return perWeek(n);
  }
  const wd = weekdaysEn(t, original);
  if (wd.length === 0 && ![EN.WEEKDAYS, EN.WEEKENDS, EN.DAILY_WORDS].some((re) => re.test(t))) {
    const m = measuredOrMonthly(original, EN_GOAL);
    if (m) return m;
    // 주마다 하는 양 — 이름 있는 재는 값('spend $100 a week on groceries')과 격주('every other week') 다음에 읽는다
    const wk = weeklyEn(t);
    if (wk !== undefined) return wk;
  }
  if (EN.MONTHLY.test(t)) return null;

  // 2) Days of the week
  if (EN.WEEKDAYS.test(t)) return habitDays([1, 2, 3, 4, 5]);
  if (EN.WEEKENDS.test(t)) return habitDays([0, 6]);
  if (wd.length > 0) return habitDays(wd);

  // 3) Every day
  if (EN.DAILY_WORDS.test(t)) return habitDays(EVERY_DAY);
  // A goal measured by the time it takes is one-time — before the short-duration rules below read it as daily
  if (!EN.WEEKLY.test(t) && timedResult(t, EN)) return { kind: 'once' };
  if (!EN.WEEKLY.test(t)) {
    const m = measuredLoose(original, EN_GOAL, EN.ONCE.test(t));
    if (m) return m;
  }
  const hours = t.match(EN.HOURS);
  if (hours && Number(hours[1]) < 10) return habitDays(EVERY_DAY);
  if (EN.DAILY_HINTS.some((re) => re.test(t))) return habitDays(EVERY_DAY);
  if (EN.WEEKLY.test(t)) return perWeek(1);

  // 4) A number and a unit → count (1 → one-time)
  const money = t.match(EN.MONEY);
  if (money) {
    const n = numberEn(money[2], money[3]);
    if (n !== undefined && n > 0) return counted(n, own(EN.MONEY_UNIT, money[1]) ?? money[1]);
  }
  const bare = t.match(EN.SAVE_BARE);
  if (bare) {
    const n = numberEn(bare[1], bare[2]);
    if (n !== undefined && (bare[2] || n >= 1000) && n <= MAX_NUM) return counted(n, '');
  }
  // 대회 이름에 붙은 거리('10K race')는 세는 수가 아니다 — 지우고 센다('three 10K races' → 3 races)
  const c = t.replace(EN.RACE_DISTANCE, '');
  // 넘지 않을 한도('work no more than 40 hours a week')는 쌓는 수가 아니다
  const cm = EN.COUNT_CAP.test(c) ? null : c.match(EN.COUNT_UNIT);
  if (cm) {
    const n = numberEn(cm[1], cm[2]);
    const unit = own(EN.UNIT_ALIAS, cm[3]) ?? cm[3];
    const spelled = !/\d/.test(cm[1]);
    if (n !== undefined && n > 0) {
      if (n === 1 && EN.SINGLE_UNITS.has(unit)) return { kind: 'once' };
      // A level to reach is not a count: body weight or a lifted weight, unless a word for losing or gaining is there
      if (EN.WEIGHT_UNITS.has(unit) && (!EN.WEIGHT_CHANGE.test(t) || EN.WEIGHT_TARGET.test(t))) return { kind: 'once' };
      const short = own(EN.SHORT_DISTANCE, unit);
      if (short !== undefined && n < short) return null;
      // 말로 적은 수도 숫자와 같게 읽는다 — 짧은 시간은 날마다('study two hours')
      if (spelled && unit === 'hours' && n < 10) return habitDays(EVERY_DAY);
      return counted(n, unit);
    }
  }
  const noun = countNounEn(c);
  if (noun !== undefined) return noun;

  // 5) Mindset — attitudes and thoughts
  if (EN.MIND.test(t)) return { kind: 'mind' };
  // 6) Things that end, and levels to reach ('body fat 15%', '10 pull-ups')
  if (EN.ONCE.test(t) || EN.LEVEL.test(t) || EN.REPS.test(t)) return { kind: 'once' };
  // 요일로 적은 마감('by Friday') · 그날 하루('next Tuesday')는 한 번 하는 일이다
  if (EN.DAY_ONCE.test(t)) return { kind: 'once' };
  return null;
}

// ── 제안을 칸에 입히기 ─────────────────────────────────────────────────────────

/** 저장된 칸에서 이름표를 고를 때 보는 것 — 정해 둔 목표와 적은 기록 */
type SavedGoals = Pick<Action, 'targets' | 'tlog'>;

/**
 * 새로 읽은 목표에 이름표를 — 같은 목표로 보이면 예전 이름표를 이어받아 적은 기록이 남는다. prev: 지금 편집 중인 목표들, saved: 저장된 칸.
 * 1) 이름 · 방법 · 단위가 같은 목표.
 * 2) 남은 것 가운데 방법 · 단위 · 목표 수가 같은 것이 양쪽에 하나씩이면 같은 목표다.
 * 3) 그러고도 남은 것 가운데 방법 · 단위가 같은 것이 양쪽에 하나씩이면 같은 목표다(이름만 고친 것 — '체중' → '몸무게').
 * 하는 목표(수도 단위도 없다)는 1)로만 잇는다 — 2) · 3)으로 이으면 해낸 표시가 그 자리에 새로 적은 다른 목표로 옮겨 간다.
 * 짝이 없는 새 목표는 이 칸이 쓴 적 없는 이름표를 쓴다 — 이번 편집에서 뺀 목표와 적은 기록이 남은 이름표도 다시 쓰지 않는다.
 * 목표가 없던 칸이 처음 읽는 목표는 방법 · 단위 · 이름에서 정해지는 이름표(두 기기가 같은 글을 읽으면 같다), 목표가 있던 칸에 더하는 목표는 무작위(random).
 * 짝이 없는 예전 목표에 적은 기록이 있으면 조용히 지우지 않고 뒤에 그대로 둔다(빼려면 목표 줄에서 직접 뺀다).
 * 그렇게 두면 네 개를 넘을 때는 null — 바꾸지 않는다(권하지 않는다).
 */
export function matchTargets(
  prev: readonly Target[] | undefined,
  next: readonly Target[] | undefined,
  saved?: SavedGoals | null,
  random: () => number = Math.random,
): Target[] | null | undefined {
  const old = cleanTargets(prev) ?? [];
  const fresh = cleanTargets(next) ?? [];
  const pair = new Map<number, Target>();
  const taken = new Set<string>();
  const tie = (i: number, o: Target) => {
    pair.set(i, o);
    taken.add(o.id);
  };
  fresh.forEach((t, i) => {
    const same = old.find((o) => !taken.has(o.id) && o.mode === t.mode && o.name === t.name && (o.unit ?? '') === (t.unit ?? ''));
    if (same) tie(i, same);
  });
  for (const byGoal of [true, false]) {
    const groups = new Map<string, { olds: Target[]; news: number[] }>();
    const group = (t: Target) => {
      const k = JSON.stringify([t.mode, t.unit ?? '', byGoal ? t.goal : 0]);
      const g = groups.get(k) ?? { olds: [], news: [] };
      groups.set(k, g);
      return g;
    };
    for (const o of old) if (!taken.has(o.id) && o.mode !== 'check') group(o).olds.push(o);
    fresh.forEach((t, i) => {
      if (!pair.has(i) && t.mode !== 'check') group(t).news.push(i);
    });
    for (const g of groups.values()) if (g.olds.length === 1 && g.news.length === 1) tie(g.news[0], g.olds[0]);
  }
  const out: Target[] = [];
  const known = [...old, ...(saved?.targets ?? [])];
  const first = known.length === 0 && Object.keys(saved?.tlog ?? {}).length === 0;
  fresh.forEach((t, i) => {
    const same = pair.get(i);
    const id = same ? same.id : first ? firstTargetId(t, out) : randomTargetId([...known, ...out], saved?.tlog, random);
    out.push({ ...t, id, ...(same?.base ? { base: same.base } : {}) });
  });
  // 적은 기록이 있는 목표 — 저장된 칸에서 같은 방법이던 것만(방법을 바꾼 목표의 기록은 뜻이 달라 저장할 때 지워진다)
  const logged = (o: Target) => {
    const was = saved?.targets?.find((x) => x.id === o.id);
    if (!was || was.mode !== o.mode) return false;
    return Object.keys((saved?.tlog && own(saved.tlog, o.id)) || {}).length > 0 || (was.base ?? 0) > 0;
  };
  const kept = old.filter((o) => !taken.has(o.id) && logged(o));
  if (out.length + kept.length > MAX_TARGETS) return null;
  const all = [...out, ...kept];
  return all.length > 0 ? all : undefined;
}

/**
 * 글에서 알아본 유형을 지금 설정 위에 얹는다(다른 유형의 값은 그대로 둔다) — 편집 창의 저장과 권하는 글 한 번 누르기가 같은 규칙을 쓴다.
 * saved: 저장된 칸 — 목표의 이름표를 고를 때 본다(matchTargets). 적은 기록을 지우지 않고는 얹을 수 없으면 설정을 그대로 돌려준다.
 */
export function withSuggestion(c: KindConfig, s: KindSuggestion, saved?: SavedGoals | null, random: () => number = Math.random): KindConfig {
  if (s.kind === 'habit') return { ...c, kind: 'habit', days: s.days ?? [], perWeek: s.perWeek ?? c.perWeek };
  if (s.kind === 'count') return { ...c, kind: 'count', goal: s.goal, unit: s.unit, ...(s.step !== undefined && s.step !== 1 ? { step: s.step } : {}) };
  if (s.kind === 'target') {
    const list = matchTargets(c.targets, s.targets, saved, random);
    return list === null ? c : { ...c, kind: 'target', targets: list };
  }
  if (s.kind === 'once' && s.due) return { ...c, kind: 'once', due: s.due };
  return { ...c, kind: s.kind };
}

/**
 * 잘못 읽힌 칸 — '체지방 9% 미만 • 근육량 31kg 이상'이 '31kg 쌓기'로 적혀 있으면 목표치로 바꾸는 설정. 저장된 것을 저절로 바꾸지는 않는다(시트의 한 줄이 권한다).
 * - 쌓기: 정한 수가 글에서 읽은 목표 중 하나와 같을 때만(사용자가 따로 정한 수는 뜻이 있다). 더하는 목표 하나로 읽히는 글은 지금이 맞다.
 * - 한 번 · 유형 없는 칸: 아직 달성하지 않았고 마감을 정해 두지 않았을 때만.
 */
export function retargetFor(a: Action, l: Lang = appLang(), now: Date = new Date()): { cfg: KindConfig; targets: Target[] } | null {
  const text = a.text.trim();
  const kind = kindOf(a);
  if (!text || (kind !== 'count' && kind !== 'once')) return null;
  if (kind === 'once' && (a.done || a.due)) return null;
  const s = suggestKind(text, l, now);
  if (s?.kind !== 'target' || !s.targets) return null;
  if (kind === 'count') {
    if (s.targets.length === 1 && s.targets[0].mode !== 'level') return null;
    if (!s.targets.some((t) => t.mode !== 'check' && t.goal === a.goal)) return null;
  }
  const cfg = withSuggestion(configOf(a), s, a);
  return cfg.kind === 'target' && cfg.targets ? { cfg, targets: cfg.targets } : null;
}

/**
 * 권하는 글을 눌러 빈 칸에 바로 적을 때(만다라트 처음 화면) — 편집 창이 새 칸을 저장할 때와 같은 규칙으로 유형 · 일정을 함께 정한다.
 * 글만 적으면 모든 칸이 '한 번'으로 남아 '주 3회 30분 유산소'도 '오늘'에 담기지 않는다.
 * - cfg: 칸에 입힐 설정. 글에서 유형을 알아보지 못했거나 마감 없이 한 번 하는 일이면 null(새 칸은 이미 '한 번'이다).
 * - line: 확인 한 줄 — '주 3회 습관으로 담았어요 · ‘오늘’에 보여요'(chart.pickedAs). cfg가 null이면 ''.
 *   '오늘'에 보인다는 말은 그 칸이 정말 오늘 목록에 담길 때만 붙인다(주말 습관을 수요일에 적으면 붙이지 않는다).
 */
export function pickedConfig(
  doc: Pick<MandaratDoc, 'themes' | 'dayLog' | 'todayKeys'>,
  ti: number,
  ai: number,
  text: string,
  now: Date,
  l: Lang = appLang(),
): { cfg: KindConfig | null; line: string } {
  const a = doc.themes[ti]?.actions[ai];
  const s = a ? suggestKind(text, l, now) : null;
  if (!a || !s || (s.kind === 'once' && !s.due)) return { cfg: null, line: '' };
  const cfg = withSuggestion(configOf(a), s, a);
  const written = { ...doc, themes: doc.themes.map((th, i) => (i === ti ? { ...th, actions: th.actions.map((x, j) => (j === ai ? { ...x, text } : x)) } : th)) };
  const next = configCell(written, ti, ai, cfg, ymd(now), now.getTime());
  const today = computeTodayItems(next, now).some((it) => it.ti === ti && it.ai === ai);
  return { cfg, line: msg(l).chart.pickedAs({ label: s.label, today }) };
}
