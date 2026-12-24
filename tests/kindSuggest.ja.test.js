// 日本語のマスの文から行動の種類を読む規則（src/lib/kindSuggest.ts の日本語、src/i18n/ja/kindSuggest.data.ts）。
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const { suggestKind, textLang } = require('../src/lib/kindSuggest');

const pick = (text) => {
  const s = suggestKind(text, 'ja');
  if (!s) return null;
  if (s.kind === 'habit') return s.perWeek ? `habit:週${s.perWeek}` : `habit:${s.days.join('')}`;
  if (s.kind === 'count') return `count:${s.goal}${s.unit}`;
  return s.kind;
};

test('文字で規則を選ぶ — かな・漢字は日本語', () => {
  assert.equal(textLang('週3回ジム'), 'ja');
  assert.equal(textLang('ヨガ'), 'ja');
  assert.equal(textLang('주 3회 운동'), 'ko');
  assert.equal(textLang('漢字와 한글'), 'ko', 'ハングルがあれば韓国語');
  assert.equal(textLang('3x a week'), 'en');
});

test('週N回 → 週N回の習慣（時間・数より先）', () => {
  assert.equal(pick('週3回ジム'), 'habit:週3');
  assert.equal(pick('週に2回ヨガ'), 'habit:週2');
  assert.equal(pick('週3回 30分ランニング'), 'habit:週3');
  assert.equal(pick('週２〜３回 筋トレ'), 'habit:週2', '全角数字と範囲は少ない方');
  assert.equal(pick('週1回 家計簿をつける'), 'habit:週1');
  assert.equal(pick('1週間に2回 英会話'), 'habit:週2');
  assert.equal(pick('週三回 水泳'), 'habit:週3');
  assert.equal(pick('週4日 自炊'), 'habit:週4');
  assert.equal(pick('週7回 散歩'), 'habit:0123456');
});

test('曜日 → その曜日の習慣', () => {
  assert.equal(pick('月水金 ジム'), 'habit:135');
  assert.equal(pick('月水金にジム'), 'habit:135');
  assert.equal(pick('月・水・金 ランニング'), 'habit:135');
  assert.equal(pick('火木に英会話'), 'habit:24');
  assert.equal(pick('毎週日曜日に週のふりかえり'), 'habit:0');
  assert.equal(pick('土曜は大掃除'), 'habit:6');
  assert.equal(pick('平日の朝に読書'), 'habit:12345');
  assert.equal(pick('週末に山登り'), 'habit:06');
  assert.equal(pick('土日にサイクリング'), 'habit:06');
});

test('曜日に見えても曜日でない語は通さない', () => {
  assert.notEqual(pick('水木しげるを読む'), 'habit:34');
  assert.equal(pick('今日の目標を決める'), null);
  // 月単位は1年で積み上げる数として読む
  assert.equal(pick('月1回 新しいことに挑戦'), 'count:12回');
  assert.equal(pick('毎月5万円 積み立て'), 'count:60万円');
  assert.equal(pick('月に1冊 本を読む'), 'count:12冊');
});

test('毎日の行動 → 毎日の習慣', () => {
  for (const t of ['毎朝ストレッチ', '毎日日記を書く', '1日2リットル水を飲む', '11時に寝る', '1万歩歩く', 'ストレッチ10分', '瞑想10分',
    '感謝日記', '寝る前にスマホを見ない', '朝6時起床', '勉強2時間', '寝る前に本を10ページ', '昼休みに15分散歩', '一日一善', '早起き']) {
    assert.equal(pick(t), 'habit:0123456', t);
  }
});

test('数 + 単位 → 積み上げ、1なら一度きり', () => {
  assert.equal(pick('7冊読む'), 'count:7冊');
  assert.equal(pick('本を12冊読む'), 'count:12冊');
  assert.equal(pick('新しい街を3か所'), 'count:3か所');
  assert.equal(pick('料理を10種類覚える'), 'count:10種類');
  assert.equal(pick('100万円貯める'), 'count:100万円');
  assert.equal(pick('ボランティア20時間'), 'count:20時間');
  assert.equal(pick('5kg痩せる'), 'count:5kg');
  assert.equal(pick('10キロ痩せる'), 'count:10kg');
  assert.equal(pick('献血10回'), 'count:10回');
  assert.equal(pick('新しい友達を5人'), 'count:5人');
  assert.equal(pick('映画を100本観る'), 'count:100本');
  assert.equal(pick('合計100km走る'), 'count:100km');
  assert.equal(pick('１２冊読破'), 'count:12冊', '全角数字');
  assert.equal(pick('人前で発表1回'), 'once');
  assert.equal(pick('新しい資格を1つ'), 'once');
  assert.equal(pick('5km走る'), null, '短い距離は分からない');
  assert.equal(pick('3か月で資格取得'), 'once', '3か月は単位ではない');
});

test('態度・考え方 → 心がけ', () => {
  for (const t of ['感謝を伝える', '傾聴を意識する', '前向きに考える', 'あいさつをしっかり', '審判への態度', '怒らない', '笑顔で過ごす', '人と比べない']) {
    assert.equal(pick(t), 'mind', t);
  }
});

test('終わりのあること → 一度きり', () => {
  for (const t of ['資格取得', '健康診断の検診', '履歴書を更新', 'メンターを探す', 'ライブに行く', 'フルマラソン完走', '非常用の資金を貯めて購入', '初日の出を見る']) {
    assert.equal(pick(t), 'once', t);
  }
});

test('分からなければ選ばない', () => {
  for (const t of ['サイドプロジェクト', '英会話', 'ボランティア活動', '甘いものを控える', '小さな一歩を決める']) {
    assert.equal(pick(t), null, t);
  }
});

test('「回」を書かない週N → 週N回の習慣', () => {
  for (const [t, n] of [['ジム週2', 2], ['週2でジム', 2], ['ジム 週3', 3], ['週3', 3], ['週三でヨガ', 3], ['週イチで掃除', 1], ['週5出社', 5], ['ジム 3回/週', 3], ['週2〜3でジム', 2]]) {
    assert.equal(pick(t), `habit:週${n}`, t);
  }
  assert.equal(pick('週10回ストレッチ'), 'habit:0123456', '7回以上は毎日');
  assert.equal(pick('週2、3回ジム'), 'habit:週2', 'およその数は少ない方');
  assert.equal(pick('週2,3回ジム'), 'habit:週2');
  assert.equal(pick('週2・3回ジム'), 'habit:週2');
  assert.equal(pick('今週3回ジム'), 'count:3回', '今週は1週間あたりではない');
  assert.equal(pick('週末に2冊読む'), 'habit:06');
});

test('週ごとの量 → 1年の積み上げ（1つなら週1回の習慣）', () => {
  assert.equal(pick('週2冊読む'), 'count:104冊');
  assert.equal(pick('週に本を2冊読む'), 'count:104冊');
  assert.equal(pick('週に30km走る'), 'count:1560km');
  assert.equal(pick('週10時間勉強する'), 'count:520時間');
  assert.equal(pick('毎週2本動画を出す'), 'count:104本');
  assert.equal(pick('週1万円貯金'), 'count:52万円', 'お金は1でも積み上げ');
  assert.equal(pick('週1冊読む'), 'habit:週1');
  assert.equal(pick('週に1本映画を観る'), 'habit:週1');
  assert.equal(pick('毎週1冊読む'), 'habit:週1');
  assert.equal(pick('1週間で3冊読む'), 'count:3冊', '「1週間で」は期間');
  assert.equal(pick('月に2、3冊読む'), 'count:24冊');
  assert.equal(pick('月2〜3冊読む'), 'count:24冊', '範囲は少ない方');
  assert.equal(pick('月1〜2回映画'), 'count:12回');
  assert.equal(pick('月1で美容院'), 'count:12回');
  assert.equal(pick('月イチで映画'), 'count:12回');
  assert.equal(pick('貯金 5万円/月'), 'count:60万円');
  assert.equal(pick('月5万貯金'), 'count:60万円');
  assert.equal(pick('貯金50万'), 'count:50万円');
  assert.equal(pick('100万貯める'), 'count:100万円');
});

test('変える分の語（マイナス・減・アップ・ダウン・あと） → その分の積み上げ', () => {
  assert.equal(pick('マイナス5kg'), pick('体重を5kg減らす'));
  assert.equal(pick('体重5kg減'), 'count:5kg');
  assert.equal(pick('あと3キロ'), 'count:3kg');
  assert.equal(pick('体重3kgアップ'), pick('体重を3kg増やす'));
  assert.equal(pick('五キロ痩せる'), 'count:5kg');
  assert.equal(pick('年収100万円アップ'), 'count:100万円');
  assert.equal(pick('年収100万アップ'), 'count:100万円');
  assert.equal(pick('TOEIC 100点アップ'), 'count:100点');
  assert.equal(pick('TOEICを100点上げる'), 'count:100点');
  assert.equal(pick('体脂肪率3%ダウン'), 'count:3%');
  assert.equal(pick('コスト10%削減'), 'count:10%');
  assert.equal(pick('TOEICを800点に上げる'), 'target', '「に」があれば届く水準');
  assert.equal(pick('偏差値10アップ'), null, '単位がなければ選ばない');
  assert.equal(pick('あと3キロ走る'), null, '走る文のキロは距離');
  assert.equal(pick('100キロ走る'), 'count:100km');
});

test('上限 → 目標値（画面の時間は毎日の習慣）', () => {
  for (const t of ['残業を月20時間以内にする', '外食は月1万円まで', '漫画は月5冊まで', 'お酒は週2日まで', 'お酒を週2回に減らす', '飲み会は月2回以内', 'テレビは週3時間まで']) {
    assert.equal(pick(t), 'target', t);
  }
  for (const t of ['スマホは2時間まで', 'ゲームは1時間以内', 'SNSは30分以内にする']) {
    assert.equal(pick(t), 'habit:0123456', t);
  }
  assert.equal(pick('ゲームを2時間以内にクリア'), 'once', '文の途中の「以内に」は記録');
  assert.equal(pick('コーヒーは3杯まで'), null, '上限は積み上げではない');
  assert.equal(pick('月20日までに提出'), null, '日付の締め切り');
});

test('数える単位 — 周・語・問・記事・年分・品・社・座・泊・話・字・軒', () => {
  assert.equal(pick('問題集を3周する'), 'count:3周');
  assert.equal(pick('英単語2000語覚える'), 'count:2000語');
  assert.equal(pick('過去問を1,000問解く'), 'count:1000問');
  assert.equal(pick('ブログを50記事書く'), 'count:50記事');
  assert.equal(pick('過去問10年分解く'), 'count:10年分');
  assert.equal(pick('新しい野菜料理を12品つくる'), 'count:12品');
  assert.equal(pick('20社に応募する'), 'count:20社');
  assert.equal(pick('日本百名山を10座登る'), 'count:10座');
  assert.equal(pick('テントで5泊する'), 'count:5泊');
  assert.equal(pick('アニメを100話見る'), 'count:100話');
  assert.equal(pick('400字書く'), 'count:400字');
  assert.equal(pick('3軒はしご'), 'count:3軒');
  assert.equal(pick('2000字のレポートを10本'), 'count:10本', '「2000字の」は長さ');
});

test('漢数字 — 二字以上も数える単位の前で読む', () => {
  assert.equal(pick('本を十二冊読む'), 'count:12冊');
  assert.equal(pick('映画を二十本観る'), 'count:20本');
  assert.equal(pick('一万歩歩く'), 'habit:0123456');
  for (const t of ['一枚岩になる', '世界一周', '千本ノック']) assert.equal(pick(t), null, t);
});

test('心がけの語 — 優しく・大切に・〜すぎない・守る・信じる', () => {
  for (const t of ['自分に優しくする', '家族を大切にする', '完璧を求めすぎない', '一喜一憂しない', '約束を守る', '自分を信じる', '自分を責めない', '無理をしない', '1人1人を大切に']) {
    assert.equal(pick(t), 'mind', t);
  }
  for (const t of ['初心者講座を受ける', '大切にしている本を読む']) assert.equal(pick(t), null, t);
});

test('1日あたりの回数・起きる時刻 → 毎日の習慣', () => {
  for (const t of ['1日に3回歯を磨く', '日に3回うがい', '5時起き', '朝5時起き', '6時に起きて勉強', '読書 30分/日']) {
    assert.equal(pick(t), 'habit:0123456', t);
  }
});

test('曜日の範囲 → 間の曜日もすべて', () => {
  assert.equal(pick('月曜から金曜まで早起き'), 'habit:12345');
  assert.equal(pick('月〜金は弁当'), 'habit:12345');
  assert.equal(pick('火〜土 営業'), 'habit:23456');
  assert.equal(pick('金〜月は外食しない'), 'habit:0156', '週末をまたぐ');
  assert.equal(pick('土〜日で旅行'), 'once', '「で」が続けば期間');
  assert.equal(pick('火から水を飲む'), null);
});

test('連れ立つ人数・暮らし方は積み上げではない', () => {
  assert.equal(pick('1人暮らしを始める'), 'once');
  assert.equal(pick('家族4人でハワイ旅行'), 'once');
  assert.equal(pick('相談できるメンターを1人探す'), 'once');
  assert.equal(pick('友達5人と会う'), 'count:5人');
});

test('提案の名前はアプリの言語で付く（msg().kinds）', () => {
  assert.equal(suggestKind('週3回ジム', 'ja').label, '週3回の習慣');
  assert.equal(suggestKind('月水金 ジム', 'ja').label, '月・水・金の習慣');
  assert.equal(suggestKind('毎朝ストレッチ', 'ja').label, '毎日の習慣');
  assert.equal(suggestKind('7冊読む', 'ja').label, '7冊の積み上げ');
  assert.equal(suggestKind('100万円貯める', 'ja').label, '100万円の積み上げ');
  assert.equal(suggestKind('資格取得', 'ja').label, '一度きりの行動');
  assert.equal(suggestKind('感謝を伝える', 'ja').label, '心がけ');
  // 日本語の文でも、韓国語の画面なら韓国語の名前
  assert.equal(suggestKind('週3回ジム', 'ko').label, '주 3회 습관');
  assert.equal(suggestKind('7冊読む', 'en').label, 'a count to 7冊');
  // 韓国語の文を日本語の画面で
  assert.equal(suggestKind('책 12권 읽기', 'ja').label, '12권の積み上げ');
});
