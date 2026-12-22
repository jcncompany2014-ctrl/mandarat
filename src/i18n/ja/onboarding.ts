// 'onboarding' namespace — the first screen (src/screens/Onboarding.tsx, X-I).
// The goal examples ex1–ex3 are concrete goals with a number (no year), and never repeat the placeholder.
import type ko from '../ko/onboarding';
import type { Like } from '../types';

export default {
  recoveredTitle: '保存した記録を読み込めませんでした',
  recoveredBody: '読み込めなかった記録は消さずに、別に保管してあります。',

  brand: 'マンダラート',
  heading: '今年かなえたい目標を\nひとつ書いてください',
  headingNote: '目標を真ん中に置いて、そのまわりに8つを書きます。',
  goalLabel: '中心の目標',
  goalPlaceholder: '例）初めてのマラソンを完走',
  exampleMark: '例）',
  ex1: '体重を5kg落とす',
  ex2: 'TOEICで800点を取る',
  ex3: '転職を成功させる',
  exampleHint: '例・入力欄に入れます',

  templateAreas: ({ name }) => `「${name}」の8分野で始めます`,
  defaultAreas: '基本の8分野で始めます',
  defaultCaption: '8つの分野は基本のもので始めます。あとで変えられます。',
  unpick: '元に戻す',
  unpickHint: '基本の分野に戻します',

  startTemplate: 'この表で始める',
  startTemplateHint: ({ name }) => `「${name}」の表で始めます`,
  start: '始める',
  startHint: 'この目標で始めます',
  later: '目標はあとで書きます',
  laterHint: '目標はあとで決めて、先に始めます',
  otherTemplate: 'ほかのテンプレートを選ぶ',
  fromTemplate: 'テンプレートで始める',

  // The eight areas that fit the goal (src/lib/planOnboarding.ts): the line under the preview, the links that swap them, the spoken line
  goalAreasCaption: '目標に合う分野を選びました',
  goalAreasOff: '基本の分野にする',
  goalAreasOffHint: '8つの分野を基本のものに変えます',
  goalAreasOn: '目標に合う分野にする',
  goalAreasOnHint: '8つの分野を目標に合うものに変えます',
  goalAreasSay: ({ areas }) => `目標に合う分野：${areas}`,
  unpickHintGoal: '目標に合う分野に戻します',
} satisfies Like<typeof ko>;
