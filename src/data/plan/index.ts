// 예상 실천 자료의 모음 — 갈래별 뼈대와 세 언어의 글을 한곳에서 꺼낸다(src/lib/plan.ts가 쓴다).
// 갈래의 차례가 곧 겨룰 때의 차례다(같은 길이의 열쇠말이 둘 맞으면 앞의 무리).
import type { IconName } from '../../types';
import type { Lang } from '../../i18n';
import type { GroupId, PackId, PlanGroupShape, PlanGroupText, PlanPackText } from './types';
import { GROUPS as BODY } from './groups/body';
import { GROUPS as MIND } from './groups/mind';
import { GROUPS as WORK } from './groups/work';
import { GROUPS as LEARN } from './groups/learn';
import { GROUPS as MONEY } from './groups/money';
import { GROUPS as PEOPLE } from './groups/people';
import { GROUPS as LIFE } from './groups/life';
import { TEXT as KO_BODY } from '../../i18n/ko/plan/body.data';
import { TEXT as KO_MIND } from '../../i18n/ko/plan/mind.data';
import { TEXT as KO_WORK } from '../../i18n/ko/plan/work.data';
import { TEXT as KO_LEARN } from '../../i18n/ko/plan/learn.data';
import { TEXT as KO_MONEY } from '../../i18n/ko/plan/money.data';
import { TEXT as KO_PEOPLE } from '../../i18n/ko/plan/people.data';
import { TEXT as KO_LIFE } from '../../i18n/ko/plan/life.data';
import { PACK_TEXT as KO_PACKS } from '../../i18n/ko/plan/packs.data';
import { TEXT as JA_BODY } from '../../i18n/ja/plan/body.data';
import { TEXT as JA_MIND } from '../../i18n/ja/plan/mind.data';
import { TEXT as JA_WORK } from '../../i18n/ja/plan/work.data';
import { TEXT as JA_LEARN } from '../../i18n/ja/plan/learn.data';
import { TEXT as JA_MONEY } from '../../i18n/ja/plan/money.data';
import { TEXT as JA_PEOPLE } from '../../i18n/ja/plan/people.data';
import { TEXT as JA_LIFE } from '../../i18n/ja/plan/life.data';
import { PACK_TEXT as JA_PACKS } from '../../i18n/ja/plan/packs.data';
import { TEXT as EN_BODY } from '../../i18n/en/plan/body.data';
import { TEXT as EN_MIND } from '../../i18n/en/plan/mind.data';
import { TEXT as EN_WORK } from '../../i18n/en/plan/work.data';
import { TEXT as EN_LEARN } from '../../i18n/en/plan/learn.data';
import { TEXT as EN_MONEY } from '../../i18n/en/plan/money.data';
import { TEXT as EN_PEOPLE } from '../../i18n/en/plan/people.data';
import { TEXT as EN_LIFE } from '../../i18n/en/plan/life.data';
import { PACK_TEXT as EN_PACKS } from '../../i18n/en/plan/packs.data';

export { PACKS } from './packs';
export type * from './types';

/** 모든 무리의 뼈대 — 갈래 차례대로 */
export const GROUPS: readonly PlanGroupShape[] = [...BODY, ...MIND, ...WORK, ...LEARN, ...MONEY, ...PEOPLE, ...LIFE];

type GroupTexts = Readonly<Partial<Record<GroupId, PlanGroupText>>>;

/** 언어마다 무리의 글 */
export const GROUP_TEXT: Readonly<Record<Lang, GroupTexts>> = {
  ko: { ...KO_BODY, ...KO_MIND, ...KO_WORK, ...KO_LEARN, ...KO_MONEY, ...KO_PEOPLE, ...KO_LIFE },
  ja: { ...JA_BODY, ...JA_MIND, ...JA_WORK, ...JA_LEARN, ...JA_MONEY, ...JA_PEOPLE, ...JA_LIFE },
  en: { ...EN_BODY, ...EN_MIND, ...EN_WORK, ...EN_LEARN, ...EN_MONEY, ...EN_PEOPLE, ...EN_LIFE },
};

/** 언어마다 묶음의 열쇠말 */
export const PACK_TEXT: Readonly<Record<Lang, Readonly<Record<PackId, PlanPackText>>>> = { ko: KO_PACKS, ja: JA_PACKS, en: EN_PACKS };

/** 무리마다 영역 아이콘 — 묶음의 영역으로 지도를 열 때 쓴다 */
export const GROUP_ICON: Readonly<Record<GroupId, IconName>> = {
  health: 'heart', run: 'flame', strength: 'target', diet: 'heart', sleep: 'lotus', checkup: 'check', stretch: 'repeat', rest: 'lotus', quit: 'target',
  mind: 'lotus', journal: 'pencil', routine: 'repeat',
  career: 'briefcase', expertise: 'target', results: 'chart', network: 'people', portfolio: 'palette', side: 'pencil', jobhunt: 'briefcase', lead: 'people',
  study: 'book', reading: 'book', course: 'calendar', language: 'people', writing: 'pencil', exam: 'target', review: 'repeat', practice: 'repeat', stage: 'flame',
  money: 'coin', saving: 'coin', budget: 'coin', invest: 'chart', income: 'coin',
  people: 'people', family: 'home', friends: 'people', partner: 'heart', parenting: 'heart', community: 'people', volunteer: 'heart', meet: 'heart',
  hobby: 'palette', adventure: 'compass', travel: 'compass', home: 'home', digital: 'bell', create: 'palette', content: 'pencil', audience: 'people', departure: 'compass',
};
