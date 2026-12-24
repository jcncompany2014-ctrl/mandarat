// 빈 곳을 예상해 권하는 실천 — 목표 글에서 여덟 영역을, 영역 이름에서 그 영역의 빈칸에 적을 실천을 고른다.
// 룰 기반이고 기기 안에서만 돈다(서버 · AI 호출 없음). 저장본의 꼴은 그대로다 — 채운 칸은 손으로 쓴 칸과 같다.
// 권하기만 한다: 사람이 눌러야 채우고, 이미 적힌 칸은 건드리지 않고, 표에 있는 글은 다시 권하지 않는다.
// 자료는 src/data/plan(뼈대)과 src/i18n/<언어>/plan(글). React Native에 기대지 않는다(tests/plan.test.js).
import { LANGS, lang as appLang, type Lang } from '../i18n';
import { GROUPS, GROUP_ICON, GROUP_TEXT, PACKS, PACK_TEXT } from '../data/plan';
import type { DueIn, GroupId, PackId, PlanGroupShape, PlanItemShape } from '../data/plan/types';
import { PILLAR_COLORS } from '../theme/palette';
import { configCell } from './history';
import { addDays, type KindConfig } from './kinds';
import { ymd } from './routine';
import type { Action, MandaratDoc, Theme } from '../types';

// ── 글 맞추기 ────────────────────────────────────────────────────────────────

const norm = (s: string) => (s || '').normalize('NFKC').toLowerCase().trim();
/** 견줄 때의 꼴 — 띄어쓰기를 뺀 소문자('주 3회 달리기' = '주3회달리기') */
export const planKey = (s: string) => norm(s).replace(/\s+/g, '');

const TOKEN_SPLIT = /[\s·,/&+()[\]\-_:;.!?~|]+/;
const KO_PARTICLE = /^(을|를|이|가|은|는|도|과|와|의|에|로|으로|만|부터|까지|에서)$/;
/** 낱말 열쇠말('=아이') 뒤에 붙어도 되는 말 — '아이들과' · '아이에게' */
const KO_WORD_TAIL = /^(들)?(을|를|이|가|은|는|도|과|와|의|에|로|으로|만|부터|까지|에서|랑|이랑|에게|한테|하고)?$/;
const HANGUL = /[가-힯]/;
const KANJI_KATA = /[㐀-䶿一-鿿゠-ヿ]/;
const HIRAGANA = /[぀-ゟ]/;

interface Probe {
  /** 소문자로 다듬은 글 */
  text: string;
  /** 띄어쓰기를 뺀 글 */
  flat: string;
  /** 낱말들 */
  tokens: string[];
}

function probe(s: string): Probe {
  const text = norm(s);
  return { text, flat: text.replace(/\s+/g, ''), tokens: text.split(TOKEN_SPLIT).filter(Boolean) };
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const enRe = new Map<string, RegExp>();
/** 영어 열쇠말은 낱말 단위로(뒤에 s · es는 붙어도 된다) — 'work'가 'workout'에, 'rest'가 'restaurant'에 맞지 않게 */
function enWord(k: string): RegExp {
  let re = enRe.get(k);
  if (!re) {
    re = new RegExp(`(?<![a-z])${escapeRe(k)}(?:s|es)?(?![a-z])`);
    enRe.set(k, re);
  }
  return re;
}

/**
 * 한 글자 열쇠말('일' · '책' · '돈' · '本' · '心')은 낱말 하나로 떨어져 있을 때만 —
 * '일'이 '매일'에, '本'이 '日本語'에 맞지 않게.
 * 한글: 낱말이 그 글자이거나 그 글자에 조사가 붙었거나('책을'), 숫자 뒤에 붙었을 때('50권').
 * 가나 · 한자: 앞이 한자 · 가타카나가 아니고 뒤가 글의 끝 · 히라가나일 때('本を読む'), 또는 숫자 뒤('50冊').
 */
function singleHit(k: string, p: Probe): boolean {
  if (HANGUL.test(k)) {
    return p.tokens.some((t) => t === k || (t.startsWith(k) && KO_PARTICLE.test(t.slice(k.length))) || (t.endsWith(k) && /\d$/.test(t.slice(0, -k.length))));
  }
  const s = p.flat;
  for (let i = s.indexOf(k); i >= 0; i = s.indexOf(k, i + 1)) {
    const before = s[i - 1] ?? '';
    const after = s[i + k.length] ?? '';
    if (/\d/.test(before)) return true;
    if (!KANJI_KATA.test(before) && (after === '' || HIRAGANA.test(after) || !/[\p{L}\p{N}]/u.test(after))) return true;
  }
  return false;
}

/** '='로 시작하는 열쇠말은 낱말 하나로 떨어져 있을 때만 맞는다 — '=아이'가 '아이돌' · '아이디어'에, '=일주'가 '일주일'에 맞지 않게 */
function wordHit(k: string, p: Probe): boolean {
  if (HANGUL.test(k)) return p.tokens.some((t) => t === k || (t.startsWith(k) && KO_WORD_TAIL.test(t.slice(k.length))));
  return singleHit(k, p);
}

/** 여린 열쇠말('~건강')이 맞았을 때의 정도 — 한 글자 열쇠말(1)보다도 낮다 */
const WEAK_SCORE = 0.5;

/**
 * 열쇠말 하나가 글에 맞는 정도 — 맞지 않으면 0, 맞으면 열쇠말의 길이(긴 말이 이긴다).
 * '~'로 시작하는 열쇠말은 여린 말이다 — 여느 열쇠말처럼 맞지만 정도는 0.5라, 다른 열쇠말이 하나라도 맞으면 그쪽이 이긴다.
 * 어느 목표에나 꾸밈말로 붙는 말('건강한 가족' · '행복한 노후' · '영어 공부')이 길이나 차례로 좁은 말을 이기지 않게 —
 * 그 말만 있을 때는 그대로 그 묶음이다('건강 챙기기'는 운동). '~=낱말'처럼 낱말 열쇠말에도 붙일 수 있다.
 */
function keyScore(l: Lang, key: string, p: Probe): number {
  if (key.startsWith('~')) return keyScore(l, key.slice(1), p) > 0 ? WEAK_SCORE : 0;
  if (key.startsWith('=')) {
    const w = norm(key.slice(1)).replace(/\s+/g, '');
    return w && wordHit(w, p) ? [...w].length : 0;
  }
  const k = norm(key);
  if (!k) return 0;
  if (l === 'en') return enWord(k).test(p.text) ? k.replace(/\s+/g, '').length : 0;
  const flat = k.replace(/\s+/g, '');
  const len = [...flat].length;
  if (len === 1) return singleHit(flat, p) ? 1 : 0;
  return p.flat.includes(flat) ? len : 0;
}

/** 세 언어의 열쇠말 가운데 가장 잘 맞는 정도 — 일본어 화면에서 '건강'이라고 적어도 맞는다 */
function bestScore(keys: (l: Lang) => readonly string[] | undefined, p: Probe): number {
  let best = 0;
  for (const l of LANGS) for (const k of keys(l) ?? []) best = Math.max(best, keyScore(l, k, p));
  return best;
}

// ── 자료 꺼내기 ──────────────────────────────────────────────────────────────

const SHAPES: ReadonlyMap<GroupId, PlanGroupShape> = new Map(GROUPS.map((g) => [g.id, g]));

const groupText = (id: GroupId, l: Lang) => GROUP_TEXT[l]?.[id] ?? GROUP_TEXT.ko[id];

/** 무리의 영역 이름(l: 기본은 지금 언어) — 글이 아직 없으면 '' */
export function groupName(id: GroupId, l: Lang = appLang()): string {
  return groupText(id, l)?.name ?? '';
}

interface ItemText { text: string; unit?: string }

function itemText(id: GroupId, item: PlanItemShape, l: Lang): ItemText | null {
  const v = groupText(id, l)?.items[item.id];
  if (!v) return null;
  return typeof v === 'string' ? { text: v } : { text: v.text, unit: v.unit };
}

// ── 목표 → 여덟 영역 ─────────────────────────────────────────────────────────

/** 목표 글에 맞는 묶음 — 맞는 말이 없으면 null. 'balance'는 기본 여덟 영역이다 */
export function matchedPack(goal: string): PackId | null {
  const p = probe(goal);
  if (!p.flat) return null;
  let best: PackId | null = null;
  let top = 0;
  for (const pack of PACKS) {
    const s = bestScore((l) => PACK_TEXT[l][pack.id]?.keys, p);
    if (s > top) { top = s; best = pack.id; }
  }
  return best;
}

/** 목표 글의 묶음 — 맞는 말이 없으면 기본 여덟 영역 */
export function matchPack(goal: string): PackId {
  return matchedPack(goal) ?? 'balance';
}

/** 목표가 기본이 아닌 여덟 영역을 가리키는가 — 그 묶음, 아니면 null(기본 영역 그대로) */
export function predictedPack(goal: string): Exclude<PackId, 'balance'> | null {
  const id = matchedPack(goal);
  if (!id || id === 'balance') return null;
  // 글이 아직 다 없는 묶음(영역 이름이 비는 묶음)은 권하지 않는다
  return packAreas(id).every((a) => a.name) ? id : null;
}

export interface PlanArea { group: GroupId; name: string }

/** 묶음의 여덟 영역 — 지도의 자리 차례대로 */
export function packAreas(pack: PackId, l: Lang = appLang()): PlanArea[] {
  const shape = PACKS.find((x) => x.id === pack) ?? PACKS[PACKS.length - 1];
  return shape.groups.map((group) => ({ group, name: groupName(group, l) }));
}

const emptyActions = (): Action[] => Array.from({ length: 8 }, () => ({ text: '', note: '', done: false }));

/** 묶음의 여덟 영역으로 연 빈 지도 — 이름 · 색(자리마다) · 아이콘. 실천은 비워 둔다 */
export function planThemes(pack: PackId, l: Lang = appLang()): Theme[] {
  return packAreas(pack, l).map((a, i) => ({
    title: a.name, color: PILLAR_COLORS[i % PILLAR_COLORS.length], icon: GROUP_ICON[a.group], actions: emptyActions(),
  }));
}

// ── 영역 이름 → 무리 ─────────────────────────────────────────────────────────

/** 영역 이름이 맞는 무리 — 세 언어의 이름과 열쇠말로. 이름이 똑같으면 그 무리가 먼저, 다음은 긴 열쇠말. 없으면 null */
export function groupForArea(title: string): GroupId | null {
  const p = probe(title);
  if (!p.flat) return null;
  let best: GroupId | null = null;
  let top = 0;
  for (const g of GROUPS) {
    let s = bestScore((l) => GROUP_TEXT[l]?.[g.id]?.keys, p);
    for (const l of LANGS) {
      const name = GROUP_TEXT[l]?.[g.id]?.name;
      if (!name) continue;
      if (planKey(name) === p.flat) s = Math.max(s, 1000);
      else s = Math.max(s, keyScore(l, name, p));
    }
    if (s > top) { top = s; best = g.id; }
  }
  return best;
}

/** 지도의 한 영역이 맞는 무리 — 이름을 모르는 말로 바꾼 영역은 null(권하는 실천이 없다) */
export function areaGroup(doc: Pick<MandaratDoc, 'themes'>, ti: number): GroupId | null {
  const t = doc.themes[ti];
  return t ? groupForArea(t.title) : null;
}

// ── 영역 → 빈칸의 실천 ───────────────────────────────────────────────────────

const DUE_DAYS: Readonly<Record<DueIn, number>> = { week: 7, month: 30, quarter: 90, half: 180, year: 365 };
/** 영역의 자리마다 마감을 벌리는 날 수 — 표를 한 번에 채워도 첫걸음 여덟 개가 같은 날 몰리지 않고 하나씩 오늘에 나온다 */
const DUE_STEP: Readonly<Record<DueIn, number>> = { week: 1, month: 3, quarter: 5, half: 5, year: 0 };

/** 예상 실천 하나 — 글과 그 칸의 유형 설정(요일 · 주 N회 · 목표와 단위 · 마감) */
export interface PlanSuggestion {
  /** `${무리}.${실천 id}` */
  id: string;
  text: string;
  config: KindConfig;
}

/** 채울 칸 하나 */
export interface PlanCell extends PlanSuggestion {
  ti: number;
  ai: number;
}

function configFor(item: PlanItemShape, unit: string | undefined, today: Date, ti: number): KindConfig {
  if (item.kind === 'habit') {
    if (item.perWeek && !item.days?.length) return { kind: 'habit', perWeek: item.perWeek };
    return { kind: 'habit', days: [...(item.days?.length ? item.days : [0, 1, 2, 3, 4, 5, 6])] };
  }
  if (item.kind === 'count') {
    return { kind: 'count', goal: item.goal ?? 1, count: 0, ...(unit ? { unit } : {}), ...(item.step && item.step !== 1 ? { step: item.step } : {}) };
  }
  if (item.kind === 'once') return item.dueIn ? { kind: 'once', due: addDays(ymd(today), DUE_DAYS[item.dueIn] + ti * DUE_STEP[item.dueIn]) } : { kind: 'once' };
  return { kind: 'mind' };
}

/** 표에 이미 적힌 글 — 다시 권하지 않게 견줄 꼴로 */
function writtenKeys(doc: Pick<MandaratDoc, 'themes'>): Set<string> {
  const out = new Set<string>();
  for (const t of doc.themes) for (const a of t.actions) { const k = planKey(a.text); if (k) out.add(k); }
  return out;
}

/** 실천 하나의 세 언어 글 — 언어를 바꿔도 같은 실천을 두 번 권하지 않게 */
function itemKeys(id: GroupId, item: PlanItemShape): string[] {
  return LANGS.map((l) => planKey(itemText(id, item, l)?.text ?? '')).filter(Boolean);
}

function suggestions(group: GroupId, ti: number, taken: ReadonlySet<string>, l: Lang, today: Date): PlanSuggestion[] {
  const shape = SHAPES.get(group);
  if (!shape) return [];
  const out: PlanSuggestion[] = [];
  for (const item of shape.items) {
    const t = itemText(group, item, l);
    if (!t || itemKeys(group, item).some((k) => taken.has(k))) continue;
    out.push({ id: `${group}.${item.id}`, text: t.text, config: configFor(item, t.unit, today, ti) });
  }
  return out;
}

/** 영역 ti에 권할 실천 — 표에 아직 없는 것만, 권하는 차례대로. 이름을 모르는 영역은 [] */
export function planFor(doc: Pick<MandaratDoc, 'themes'>, ti: number, l: Lang = appLang(), today: Date = new Date()): PlanSuggestion[] {
  const group = areaGroup(doc, ti);
  return group ? suggestions(group, ti, writtenKeys(doc), l, today) : [];
}

function fillArea(doc: Pick<MandaratDoc, 'themes'>, ti: number, taken: Set<string>, l: Lang, today: Date): PlanCell[] {
  const t = doc.themes[ti];
  const group = areaGroup(doc, ti);
  if (!t || !group) return [];
  const empties = t.actions.map((a, ai) => (a.text.trim() ? -1 : ai)).filter((ai) => ai >= 0);
  if (empties.length === 0) return [];
  const picks = suggestions(group, ti, taken, l, today).slice(0, empties.length);
  return picks.map((s, i) => {
    taken.add(planKey(s.text));
    return { ...s, ti, ai: empties[i] };
  });
}

/** 영역 ti의 빈칸마다 하나씩 — 칸 차례대로. 권할 것이 모자라면 그만큼만 */
export function fillAreaPlan(doc: Pick<MandaratDoc, 'themes'>, ti: number, l: Lang = appLang(), today: Date = new Date()): PlanCell[] {
  return fillArea(doc, ti, writtenKeys(doc), l, today);
}

/** 표의 모든 빈칸 — 이름이 맞는 영역마다. 같은 무리의 영역이 둘이어도 같은 글을 두 번 넣지 않는다 */
export function fillChartPlan(doc: Pick<MandaratDoc, 'themes'>, l: Lang = appLang(), today: Date = new Date()): PlanCell[] {
  const taken = writtenKeys(doc);
  return doc.themes.flatMap((_, ti) => fillArea(doc, ti, taken, l, today));
}

/**
 * 채울 칸들을 적은 새 문서(저장소 fillCells) — 그 사이에 글이 적힌 칸은 건너뛴다(쓴 글을 덮지 않는다).
 * 글과 유형 설정을 함께 넣는다. 영역을 정한 것으로 본다(areasSet).
 */
export function fillPlanCells<T extends MandaratDoc>(doc: T, cells: readonly PlanCell[], day: string, time: number): T {
  let next = doc;
  for (const c of cells) {
    const a = next.themes[c.ti]?.actions[c.ai];
    if (!a || a.text.trim() || !c.text.trim()) continue;
    const themes = next.themes.map((t, ti) => (ti === c.ti ? { ...t, actions: t.actions.map((x, ai) => (ai === c.ai ? { ...x, text: c.text } : x)) } : t));
    next = configCell({ ...next, themes }, c.ti, c.ai, c.config, day, time);
  }
  return next === doc ? doc : { ...next, areasSet: true };
}
