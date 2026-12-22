// 予想する行動の文(ja) — mind。骨組みは src/data/plan/groups/mind.ts。
import type { MindId, PlanGroupText } from '../../../data/plan/types';

export const TEXT: Record<MindId, PlanGroupText> = {
  mind: {
    name: '心',
    keys: ['心', '心を整える', 'マインドフルネス', '瞑想', 'メンタル', 'こころ', '心の健康', '気持ち', '感情', 'ストレス', '精神', '感謝'],
    items: {
      meditate: '毎日10分瞑想する',
      spot: '瞑想する場所と時間を決める',
      thanks: { text: '感謝したことを300個書く', unit: '個' },
      walk: '土曜にスマホなしで30分散歩',
      book: '心についての本を1冊読む',
      name: '気持ちに名前をつけてみる',
      breaths: '3回呼吸してから答える',
      quiet: 'ひとりで静かに1日過ごす',
      breathing: '週3回5分の深呼吸',
      lifts: '気分が上がることを10個書く',
    },
  },
  journal: {
    name: 'ふりかえり',
    keys: ['ふりかえり', '振り返り', 'ふり返り', '日記', '記録', '内省', 'ジャーナル', '日誌', '手帳', '感謝日記'],
    items: {
      lines: '毎日3行の日記を書く',
      notebook: '日記を書くノートかアプリを選ぶ',
      months: { text: '月のふりかえりを12回する', unit: '回' },
      weekly: '日曜の夜に週のふりかえり',
      reread: '3か月分の日記を読み返す',
      honest: 'うまく書くより正直に書く',
      resume: '抜けた日があってもまた書く',
      scenes: '今年の10の場面を選ぶ',
      wins: '週3回できたことを1つ書く',
      letter: '1年後の自分に手紙を書く',
    },
  },
  routine: {
    name: '習慣',
    keys: ['習慣', 'ルーティン', 'ルーチン', '活力', 'エネルギー', '朝活', '早起き', '生活リズム', '日課', '時間管理', '段取り'],
    items: {
      top3: '平日の朝にやることを3つ書く',
      morning: '朝のルーティンを3つ決める',
      days: { text: '朝の習慣を守れた日を200日', unit: '日' },
      desk: '金曜に机を10分片づける',
      evening: '夜の締めくくりの習慣を決める',
      curtains: '起きたらまずカーテンを開ける',
      stack: '新しい習慣は今の習慣につなげる',
      sixtysix: '新しい習慣を1つ66日続ける',
      daylight: '週3回、昼に10分日光を浴びる',
      timetable: '自分の1日の時間割を描く',
    },
  },
};
