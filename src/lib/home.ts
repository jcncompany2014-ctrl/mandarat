// 홈 — 수첩의 오늘 쪽에 쓰는 작은 계산들 (React·RN 의존 없는 순수 모듈 — 단위 테스트 대상).
// 머리 위 줄(날짜 · 주), 히어로 지도 칸 크기, 오늘 할 일에 놓을 줄, 영역 줄의 '다음' 한 줄, 처음 쓰는 사람에게 무엇을 보여 줄지.
// 디자인 A(docs/design/build-plan.md §1 Home · S1, 목업 docs/design/mockups/a/home.png).
import type { MandaratDoc, Theme } from '../types';
import { lang, msg, type Lang } from '../i18n';
import { GUIDE_FILL_TARGET } from './pick';
import { fmtDateLong } from './text';
import { chartYear } from './archive';

/**
 * 홈의 자리 수치(pt) — 목업 home.html의 값. 색은 토큰, 글자는 ROLE, 화면 여백 · 구역 사이는 GEO.
 * - 히어로: 머리 아래 18, 숫자 칸과 지도 사이 24, 히어로 아래 32, 숫자 칸 위아래 2, 이름과 숫자 사이 2.
 * - 지도: L1 칸 20, 본문 폭이 330보다 좁으면(375pt 폰) 18.
 * - 8개 영역: 두 단 사이 28, 줄 38(누르는 자리는 위아래 3씩 더해 44).
 * - 오늘 할 일: 다섯 줄까지(이번 주 중점은 셋까지 맨 위).
 */
export const HOME = {
  heroTop: 18,
  heroGap: 24,
  heroBelow: 32,
  heroPadY: 2,
  fieldGap: 2,
  mapCell: 20,
  mapCellNarrow: 18,
  narrowMeasure: 330,
  ledgerGap: 28,
  ledgerRow: 38,
  rows: 5,
  focus: 3,
  /** 표의 실천 칸 */
  cells: 64,
  /** 히어로가 숫자 칸 셋 → 지도 순서로 위아래로 쌓이는 글자 배율(더 큰 텍스트) */
  stackScale: 1.35,
} as const;

/** 히어로 지도(L1)의 칸 크기 — 본문 폭(화면 폭 − 여백 둘) 330 미만이면 18, 아니면 20 */
export function heroMapCell(measure: number): number {
  return measure < HOME.narrowMeasure ? HOME.mapCellNarrow : HOME.mapCell;
}

/** 머리 위 줄 — '10월 14일 수요일 · 42주' (ja '10月14日 水曜日・第42週', en 'Wednesday, October 14 · Week 42'). 주는 calendarWeek */
export function homeEyebrow(d: Date, l: Lang = lang()): string {
  return msg(l).home.eyebrow({ day: fmtDateLong(d, l), w: calendarWeek(d).week });
}

/**
 * 홈 '오늘 할 일'에 놓을 줄 — 이번 주 중점이 먼저(셋까지), 그다음 남은 일, 끝에 오늘 한 일 하나. 모두 max(5)줄까지.
 * - pinned: 중점 칸 키 순서대로. 오늘 목록에 있으면 그 줄(row), 오늘 할 일이 아니면 null(체크 칸 없는 줄, '이번 주').
 * - shown: 중점이 아닌 오늘 줄 — 남은 일(이 화면에서 체크한 줄 kept는 제자리에 남는다), 자리가 둘 이상 남으면 끝에 이미 한 줄 하나.
 */
export function homeList<R extends { key: string; done: boolean }>(
  rows: readonly R[],
  focus: readonly string[],
  kept: ReadonlySet<string> = new Set(),
  max: number = HOME.rows,
): { pinned: { key: string; row: R | null }[]; shown: R[] } {
  const byKey = new Map(rows.map((r) => [r.key, r] as const));
  const pinned = [...new Set(focus)].slice(0, Math.min(HOME.focus, max)).map((key) => ({ key, row: byKey.get(key) ?? null }));
  const pin = new Set(pinned.map((p) => p.key));
  const rest = rows.filter((r) => !pin.has(r.key));
  const room = Math.max(0, max - pinned.length);
  const open = rest.filter((r) => !r.done || kept.has(r.key));
  const doneOne = rest.find((r) => r.done && !kept.has(r.key));
  const reserve = doneOne && room >= 2 ? 1 : 0;
  const shown = open.slice(0, Math.max(0, room - reserve));
  if (doneOne && shown.length < room) shown.push(doneOne);
  return { pinned, shown };
}

/**
 * 그 날짜의 해와, 그해 안에서 센 주 번호 — 머리의 '2026 · 42주'와 '올해 78일 남음'이 늘 같은 해를 말하게.
 * 규칙: 주는 월요일에 시작하고, 1월 1일이 든 주가 1주다. 1월 1일이 금요일이면 1~3일이 1주, 4일(월)부터 2주.
 * 12월 31일은 그해의 마지막 주(53주, 일요일에 시작한 윤년만 54주)이고 다음 날이 다시 1주다.
 * ISO 8601 주(첫 목요일이 든 주가 1주)는 쓰지 않는다 — 해가 바뀌는 며칠이 앞뒤 해의 주로 넘어가
 * 2027년 1월 1일이 '2026 · 53주', 2029년 12월 31일이 '2030 · 1주'로 적힌다.
 */
export function calendarWeek(d: Date): { year: number; week: number } {
  const year = d.getFullYear();
  const jan1 = new Date(year, 0, 1);
  const lead = (jan1.getDay() + 6) % 7; // 1월 1일 앞에 빈 요일 수 — 월 0 … 일 6
  const nth = Math.round((new Date(year, d.getMonth(), d.getDate()).getTime() - jan1.getTime()) / 86400000); // 1월 1일 = 0
  return { year, week: Math.floor((nth + lead) / 7) + 1 };
}

/** 그해(year, 기본은 그 날짜의 해) 12월 31일까지 남은 날 — 오늘은 뺀다(12월 31일이면 0). 다음 해 끝까지도 센다 */
export function daysLeftInYear(d: Date, year: number = d.getFullYear()): number {
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const end = new Date(year, 11, 31);
  return Math.round((end.getTime() - today.getTime()) / 86400000);
}

/** 머리 오른쪽 두 줄 — '2026 · 42주' / '올해 78일 남음'. 해 · 주 · 남은 날 모두 그 날짜의 달력 해 */
export function headerMeta(d: Date, l: Lang = lang()): { week: string; left: string } {
  const w = calendarWeek(d);
  const f = msg(l).fmt;
  return { week: f.weekNo({ y: w.year, w: w.week }), left: f.daysLeftYear({ n: daysLeftInYear(d) }) };
}

/**
 * 히어로 '남은 날' — 지금 표의 해(archive.chartYear)가 끝날 때까지 남은 날, 그 칸의 이름(label)과 읽는 말(say).
 * 표의 해가 올해면 '남은 날' · '올해 78일 남음'. 다음 해의 표(12월 15일부터 시작한 표)는 그해 12월 31일까지 세고
 * 이름과 읽는 말에 그해를 적는다('2027년 남은 날' · '2027년 367일 남음') — 만다라트 탭의 '2027 만다라트'와 같은 해.
 */
export function heroLeft(
  doc: Pick<MandaratDoc, 'chartStart' | 'dayLog' | 'archives'>,
  now: Date,
  l: Lang = lang(),
): { n: number; label: string; say: string } {
  const m = msg(l);
  const y = chartYear(doc, now);
  const n = daysLeftInYear(now, y);
  if (y === now.getFullYear()) return { n, label: m.home.heroLeft, say: m.fmt.daysLeftYear({ n }) };
  return { n, label: m.home.heroLeftIn({ y }), say: m.home.leftSayIn({ y, n }) };
}

/**
 * 영역 줄의 한 줄 — 무엇이 다음인지.
 * 8칸 다 달성 → '8칸 모두 달성했어요' · 적어 두고 아직 달성하지 않은 첫 칸 → '다음 · {글}' · 그 밖 → '빈 칸 n개'
 */
export function areaLine(th: Pick<Theme, 'actions'>, l: Lang = lang()): string {
  const t = msg(l).home;
  const done = th.actions.filter((a) => a.done).length;
  if (done >= 8) return t.areaAllDone;
  const next = th.actions.find((a) => a.text.trim() && !a.done);
  if (next) return t.areaNext({ text: next.text.trim() });
  const blank = th.actions.filter((a) => !a.text.trim()).length;
  return t.areaBlank({ n: blank });
}

/**
 * '실천 칸 채우기 · 40/64' 한 줄을 보일지 — 시작하기의 채우기 단계(8칸)를 마친 뒤부터 64칸을 다 쓸 때까지.
 * 그 전에는 시작하기의 그 단계가 같은 일을 한다.
 */
export function showsFillLine(filled: number): boolean {
  return filled >= GUIDE_FILL_TARGET && filled < HOME.cells;
}

/**
 * 시작 가이드가 남아 있는 동안 아래 구역을 보일지 — 빈 '0칸'·빈 주·0/8 줄 여덟 개를 늘어놓지 않는다.
 * 가이드를 다 끝내면 모두 보인다.
 */
export function homeGate(o: { guideActive: boolean; todayTotal: number; weekTotal: number; filled: number }): {
  today: boolean; week: boolean; areas: boolean;
} {
  if (!o.guideActive) return { today: true, week: true, areas: true };
  return { today: o.todayTotal > 0, week: o.weekTotal > 0, areas: o.filled >= GUIDE_FILL_TARGET };
}
