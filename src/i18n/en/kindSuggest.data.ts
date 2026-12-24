// English patterns for reading an action kind from a square's text — used by the English rules in src/lib/kindSuggest.ts
// (data, not messages). The text is lowercased first, except where a pattern says otherwise. Pinned by tests/kindSuggest.en.test.js.

/** 말로 적은 수 — 하나부터 열아홉, 그리고 십 단위. 'twenty-four'는 십 단위에 낱수를 더해 읽는다 */
export const NUM_WORDS: Readonly<Record<string, number>> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
/** 앞의 수에 곱하는 말 — 'a hundred' · 'three hundred' · 'two dozen' · 'five thousand' */
export const NUM_TIMES: Readonly<Record<string, number>> = { hundred: 100, thousand: 1000, dozen: 12 };
/** once / twice / thrice → 1 / 2 / 3 */
export const TIMES_WORDS: Readonly<Record<string, number>> = { once: 1, twice: 2, thrice: 3 };

const ONES = 'one|two|three|four|five|six|seven|eight|nine';
const SMALL = `(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](?:${ONES}))?|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|${ONES}`;
/** 말로 적은 수의 꼴 — 'twelve' · 'twenty-four' · 'a hundred' · 'two dozen' (규칙 안에 넣어 쓴다) */
const NUM_WORD = `(?:(?:an?|${SMALL}) )?(?:hundred|thousand|dozen)|${SMALL}`;
/** 수 뒤에 붙는 큰 수의 말 — '$10k' · '$1.2M' · '$1 million' · '20 grand' */
const SCALE_WORD = 'k|mm|mil|million|m|thousand|grand';
export const SCALE: Readonly<Record<string, number>> = { k: 1e3, thousand: 1e3, grand: 1e3, m: 1e6, mm: 1e6, mil: 1e6, million: 1e6 };

/**
 * 세는 말이 될 수 없는 낱말 — 이음말 · 자리말 · 어림말('a few times'). 수와 세는 말 사이에 오면 그 수는 세는 수가 아니다.
 */
const STOP = "and|or|but|plus|to|in|on|at|for|with|by|from|into|per|a|an|the|this|that|these|those|my|our|your|his|her|their|its|is|are|was|be|not|no|than|then|as|if|when|while|before|after|during|every|each|all|some|any|few|couple|several|many|about|around|over|under|up|down|out|off|through|without|within|across|i|we|it|me|us";

const N = '(\\d+|one|two|three|four|five|six|seven)';
/** 주에 몇 번인지 세는 때 · 운동 · 수업 — '5 nights' · '2 no-spend days' · '3 gym sessions' · '2 yoga classes' · 'one long run'. 꾸미는 말이 둘까지 앞에 온다('of'는 아니다: '3 hours of classes') */
const SESSION = "(?:(?!of\\b)[a-z][a-z'-]*\\s+){0,2}(?:days?|nights?|mornings?|evenings?|afternoons?|sessions?|workouts?|runs?|rides?|swims?|walks?|hikes?|classes|class|lessons?|practices?)";
/**
 * 3x a week · 3 times a week · 3x/week · 3 days per week · 3-4 times a week (the lower one) · 3 times weekly ·
 * twice a week · once a week · 5 nights a week · 2 mornings a week · 3 workouts a week
 */
export const PER_WEEK = new RegExp(
  `\\b(?:${N}(?:\\s*[-–~]\\s*\\d+)?\\s*(?:x|×|times?|${SESSION})|(once|twice|thrice))\\s*(?:a|per|each|every|\\/|in a)?\\s*(?:week|weekly|wk)\\b`,
);

/** 주마다 — 'a week' · 'per week' · 'each week' · 'every week' · '/week' · 'weekly'. 'in a week' · 'for a week'는 기간이다 */
const PER_WK = '(?:(?<!\\b(?:in|within|for|once|twice) )(?:a|per|each|every) (?:week|wk)|\\/ ?(?:week|wk)|weekly)\\b';
/** 주마다 모으는 돈 — '$50 a week' · '£50/week' · '$200 into savings every week' */
export const WEEK_MONEY = new RegExp(`([$€£]) ?(\\d[\\d,]*(?:\\.\\d+)?) ?(?:(${SCALE_WORD})\\b)?(?: (?!(?:and|or|plus|but)\\b)[a-z']+){0,4}? ?${PER_WK}`);
/**
 * 주마다 하는 양 — 수(숫자 · 말 · a/an), 세는 말까지의 낱말들(넷까지), 주마다의 말.
 * 'read 2 books a week' · 'one paper a week' · '150 minutes of cardio a week' · '20-30 miles a week'(낮은 쪽). 세는 말을 고르는 일은 kindSuggest.ts의 weeklyEn이 한다.
 */
export const WEEK_AMOUNT = new RegExp(
  `(?<![\\w$€£.,:/-])(\\d[\\d,]*(?:\\.\\d+)?|${NUM_WORD}|an?)(?: ?(?:[-–~]|to) ?\\d[\\d,.]*)? ?(k\\b)? ((?:(?!(?:${STOP})\\b)[a-z][a-z'-]* ){0,3}?(?!(?:${STOP})\\b)[a-z][a-z'-]*) ?${PER_WK}`,
);
/** 주마다 하는 일의 기간 — 'for 10 weeks' · 'for 3 months' · 'for a year'. 없으면 한 해(쉰두 주)로 센다 */
export const WEEK_SPAN = new RegExp(`\\bfor (?:the )?(?:next |first )?(\\d+|${NUM_WORD}|an?) (week|month|year)s?\\b`);
/** 기간 한 단위가 몇 주인지 */
export const SPAN_WEEKS: Readonly<Record<string, number>> = { week: 1, month: 52 / 12, year: 52 };
/** 넘지 않을 한도의 말 — 이 말이 있으면 주마다의 양을 쌓는 수로 읽지 않는다('at most 2 takeaways a week') */
export const CAP = /\b(?:max(?:imum)?|at most|no more than|not more than|up to|only|just|less than|fewer than|under|below|within|limit(?:ed)?|cut (?:down|back))\b/;
/** 주마다 바꾸는 몸무게('lose 1 lb a week')는 끝을 알 수 없다 — 고르지 않는다 */
export const WEEK_WEIGHT = /^(?:lbs?|pounds?|kgs?|kilos?|kilograms?|stones?)$/;
/** 모으는 말 — 'pounds'가 돈인지 몸무게인지 가른다('save 50 pounds a week' ↔ 'lose 2 pounds a week') */
export const SAVING = /\bsav(?:e|ing)\b|\binvest\b|\bearn\b|\bdonate\b|\bput away\b|\bset aside\b|\bpay (?:off|down|back)\b/;
/** 말로 적은 돈 단위 */
export const WEEK_CASH = /^(?:dollars?|euros?|bucks)$/;
/** s로 끝나지 않아도 여럿을 세는 단위 */
export const WEEK_MEASURE = /^(?:km|mi|min|people|kanji)$/;
/** Monthly is not handled yet, so nothing is picked ('save $500 a month', 'one book a month'); 'in a month' is a deadline */
export const MONTHLY = /\bmonthly\b|(?<!\b(?:in|within)\s)\b(?:a|per|each|every)\s+month\b|\/\s*month\b/;
export const WEEKDAYS = /\bweekdays?\b|\bwork\s?days?\b/;
export const WEEKENDS = /\bweekends?\b/;
export const WEEKLY = /\bweekly\b|\bevery week\b|\bonce a week\b/;

/** Full day names count anywhere: 'Sunday review', 'every Tuesday' */
export const DAY_FULL: readonly [RegExp, number][] = [
  [/\bsundays?\b/, 0], [/\bmondays?\b/, 1], [/\btuesdays?\b/, 2], [/\bwednesdays?\b/, 3],
  [/\bthursdays?\b/, 4], [/\bfridays?\b/, 5], [/\bsaturdays?\b/, 6],
];
/**
 * 요일로 적은 날 하루 — 'by Friday' · 'next Tuesday' · 'this Saturday'. 되풀이하는 요일이 아니라 그날까지 · 그날 하는 일이다.
 * DAY_ONCE_ALL은 요일을 읽기 전에 이런 말을 모두 지울 때 쓴다.
 */
export const DAY_ONCE = /\b(?:by|before|until|till|due|next|this|coming)\s+(?:(?:next|this|the)\s+)?(?:sun|mon|tues|wednes|thurs|fri|satur)day\b/;
export const DAY_ONCE_ALL = new RegExp(DAY_ONCE.source, 'g');
/** Short names, only in a list of two or more ('Mon/Wed/Fri', 'tue & thu', 'mon, wed and fri') — 'sun' and 'sat' alone are words */
export const DAY_SHORT: Readonly<Record<string, number>> = {
  sun: 0, mon: 1, tue: 2, tues: 2, wed: 3, thu: 4, thur: 4, thurs: 4, fri: 5, sat: 6,
};
const SHORT = '(?:sun|mon|tues?|wed|thu(?:rs?)?|fri|sat)';
export const DAY_SHORT_LIST = new RegExp(`\\b${SHORT}\\.?(?:\\s*(?:\\/|,|&|\\+|and)\\s*${SHORT}\\.?)+\\b`, 'g');
/** A range of days: 'Mon-Fri', 'Monday to Friday', 'tue through thu' — every day from the first to the last */
const ANY_DAY = '(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)';
export const DAY_RANGE = new RegExp(`\\b${ANY_DAY}\\.?\\s*(?:-|–|to|through|thru)\\s*${ANY_DAY}\\b`);
export const DAY_SHORT_WORD = new RegExp(`\\b${SHORT}\\b`, 'g');
/** Letter shorthand, matched on the original case: MWF · M/W/F · TTh · T/Th · TuTh */
export const DAY_LETTERS: readonly [RegExp, number[]][] = [
  [/\bM\s*\/?\s*W\s*\/?\s*F\b/, [1, 3, 5]],
  [/\bTu?\s*\/?\s*Th\b/, [2, 4]],
];

/** Words that read as every day */
export const DAILY_WORDS = /\bevery\s?day\b|\bdaily\b|\beach day\b|\b(?:a|per) day\b(?!\s+(?:off|trip))|\b(?:every|each) (?:morning|evening|night)\b|\bnightly\b|\bin the (?:morning|evening)\b|\bbefore (?:bed|bedtime|sleep|sleeping|work)\b|\bat bedtime\b|\bafter (?:waking|waking up|breakfast|lunch|dinner|meals?|work)\b|\bon (?:my|the) commute\b|\bmornings\b|\bevenings\b|\bday by day\b/;
/** 'study 2 hours' is daily; 'volunteer 20 hours' is a count */
export const HOURS = /(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)\b/;
/** Durations, clock times, steps, water, journaling — usually daily */
export const DAILY_HINTS: readonly RegExp[] = [
  /\b\d+\s*(?:min|mins|minutes?)\b/, // meditate 10 minutes
  /\b(?:wake up|get up|up|bed|sleep|lights out)\s+(?:by|at|before)\s+\d/, // in bed by 11, wake up at 6
  /\bwake[- ]up time\b|\bbedtime\b|\bearly riser\b/,
  /(?<![\d,.])(?:\d{1,2}\s*k|\d{1,5}|\d{1,2},\d{3})\s*steps\b/, // 10k steps, 8,000 steps — 십만 보가 넘으면 쌓는 수다('walk 1,000,000 steps')
  /\b\d+(?:\.\d+)?\s*(?:l|liters?|litres?|glasses|cups|oz)\b.*\bwater\b|\bwater\b.*\b\d+(?:\.\d+)?\s*(?:l|liters?|litres?|glasses|cups|oz)\b/,
  /\bjournal(?:ing)?\b|\bdiary\b/,
  /\b\d{1,2}\s*pages?\b/, // read 20 pages — 백 쪽이 넘으면 쌓는 수다('write 100 pages')
];

export const MIND = /\bgratitude\b|\bgrateful\b|\bthankful\b|\bthanks?\b|\bactive listening\b|\blisten (?:more|well|carefully|first)\b|\bpositiv(?:e|ity)\b|\bkindness\b|\bbe kind\b|\brespect\b|\bhumble\b|\bhumility\b|\bcompliments?\b|\bpraise\b|\bsmile\b|\bgreet\b|\bpatien(?:t|ce)\b|\bcalm\b|\battitude\b|\bmindset\b|\bmindful(?:ness)?\b|\b(?:don'?t|do not|never|no|stop) (?:complain|complaining|compare|comparing|gossip|gossiping|yell|yelling|rush|rushing|get angry|lose my temper)\b|\bhonest(?:y)?\b|\bpolite(?:ness)?\b|\bempathy\b|\bforgiv(?:e|eness|ing)\b|\bemotions?\b|\boptimis(?:m|tic)\b|\bgenerous\b|\bcompassion(?:ate)?\b|\bopen[- ]minded\b|\b(?:be|stay|remain|being|staying) (?:more |fully |truly )?present\b|\bin the (?:moment|present|now)\b|\bhere and now\b|\b(?:believe|trust|have faith) in (?:myself|yourself)\b|\b(?:love|trust|accept|forgive|respect|be gentle with|be true to|be proud of|be patient with) (?:myself|yourself)\b|\btrust (?:my gut|my instincts|the process)\b|\bself[- ](?:love|compassion|belief|acceptance|respect|confidence|esteem)\b|\bconfiden(?:t|ce)\b|\bcurious\b|\bcuriosity\b|\b(?:worry|stress|judge|complain) less\b|\b(?:stop|quit|no more) (?:worrying|overthinking|judging)\b|\boverthink(?:ing)?\b|\bjudg(?:e)?mental\b|\blet(?:ting)? (?:it )?go\b(?! of)|\blet(?:ting)? go of (?:perfect\w*|control|the past|grudges?|anger|resentment|fear|guilt|shame|expectations?|worr(?:y|ies)|comparison|negativity|what )|\bperfectionis[mt]\b|\b(?:enjoy|appreciate) the (?:little things|small things|moment|journey|process|ride)\b|\bhave fun\b|\bstay (?:focused|humble|grounded|hungry|open)\b|\bbetter listener\b|\bsweat the small stuff\b/;
export const ONCE = /\bpass\b|\bcertif(?:y|ied|ication|icate)\b|\b(?:driver'?s )?licen[sc]e\b|\bregister\b|\bsign up\b|\bapply (?:for|to)\b|\brenew\b|\bfinish\b|\bpublish\b|\blaunch\b|\bbuy\b|\bpurchase\b|\bbook (?:a|an|the|my)\b|\breserve\b|\bmove (?:to|into|house|out)\b|\bcheck-?up\b|\bphysical exam\b|\bvaccin|\bflu shot\b|\bgraduate\b|\bvisit\b|\bgo to\b(?! (?:the )?(?:gym|bed|work|class|church|school))|\bsee (?:a|an|the)\b|\bclimb\b|\btravel to\b|\btrip to\b|\bfind (?:a|an|my|the)\b|\bset up\b|\bdeclutter\b|\bclean out\b|\borgani[sz]e (?:my|the)\b|\bwrite (?:a|my) (?:book|novel|will|thesis)\b|\bachieve\b|\bwin\b|\bget (?:a|my) (?:job|promotion|license|licence|degree)\b|\bemergency fund\b|\bmarathon\b|\b(?:run|race|complete|finish|enter|do|jog|walk|sign up for|register for) (?:a|an|my (?:first|next)|the|another) \d+(?:\.\d+)?\s?k\b/;

/**
 * A number, an optional adjective, then a unit word: 'read 12 books', 'visit 3 new countries', '100 km', '$5,000'.
 * Units that come first in the list win. Each unit maps to how it is stored (plural, short form).
 * 수는 말로 적어도 된다('read twelve books' · 'run two marathons'). 'one'은 수가 아닐 때가 많아 읽지 않는다('in one place').
 */
export const COUNT_UNIT = new RegExp(
  `(\\d[\\d,]*(?:\\.\\d+)?|(?<![\\w-])(?!one\\b(?! (?:hundred|thousand|dozen)))(?:${NUM_WORD})\\b)\\s*(k\\b)?\\s*(?:(?:new|more|different|good|great|classic|short|long|local|foreign|national|state)\\s+)?(books?|novels?|countries|country|cities|city|places?|parks?|museums?|recipes?|dishes|dish|songs?|people|person|friends?|letters?|trees?|courses?|classes|class|marathons?|races?|posts?|articles?|blog posts?|videos?|movies?|films?|skills?|poems?|stories|story|paintings?|drawings?|photos?|concerts?|languages?|projects?|trips?|hikes?|restaurants?|episodes?|podcasts?|lessons?|sessions?|kanji|km|kms|kilometers?|kilometres?|miles?|mi|kg|kgs|kilos?|kilograms?|lbs?|pounds|stones?|hours?|hrs?|times|dollars?|euros?|bucks|yen|won)\\b`,
);
/**
 * 닫힌 단위 목록에 없는 것 — 수, 꾸미는 말(둘까지), 여럿을 가리키는 낱말: 'solve 200 LeetCode problems' · 'finish 3 online courses' · 'apply to 50 jobs'.
 * 여럿을 가리키는 낱말은 s로 끝난다(ss · us · is는 아니다: 'business' · 'bonus' · 'tennis'). 잇달아 오면 뒤의 것이 세는 말이다('100 sales calls').
 */
const NOT_PLURAL = 'as|was|has|does|goes|yes|its|always|sometimes|perhaps|towards|besides|overseas|indoors|outdoors|afterwards|upstairs|downstairs|nowadays|series|news';
const PLURAL = `(?!(?:${NOT_PLURAL})\\b)[a-z][a-z'-]*(?<![sui'])s\\b`;
export const COUNT_NOUN = new RegExp(
  `(?<![\\w$€£.,:/-])(\\d[\\d,]*(?:\\.\\d+)?|${NUM_WORD})\\s*(k\\b)?\\s+((?:(?!(?:${STOP})\\b)(?!${PLURAL})[a-z][a-z'-]*\\s+){0,2})(${PLURAL}(?:\\s+${PLURAL})*)`,
  'g',
);
/** 쌓는 수로 세지 않는 말 — 기간('3 months'), 하루 · 한 번에 하는 양('2000 calories' · '3 sets' · '100 laps'), 자릿수('6 figures') */
export const NOT_COUNTED: ReadonlySet<string> = new Set([
  'years', 'yrs', 'months', 'weeks', 'wks', 'days', 'weekends', 'weekdays', 'nights', 'mornings', 'evenings', 'afternoons', 'hours', 'hrs', 'minutes', 'mins',
  'seconds', 'secs', 'quarters', 'decades', 'semesters', 'calories', 'kcals', 'carbs', 'grams', 'glasses', 'cups', 'liters', 'litres', 'servings',
  'portions', 'reps', 'sets', 'laps', 'lengths', 'meters', 'metres', 'yards', 'inches', 'degrees', 'points', 'times', 'percents', 'figures',
]);
/** 걸음 수는 이보다 적으면 날마다 걷는 양이다('ten thousand steps' — 숫자로 적은 것은 DAILY_HINTS가 먼저 읽는다) */
export const DAILY_STEPS_MAX = 100000;
/** 열 개까지는 세지 않는 말 — 'write 3 things I'm grateful for'는 적어 보는 일이고, 'let go of 100 things'는 쌓는 수다 */
export const SMALL_NOT_COUNTED: ReadonlySet<string> = new Set(['things']);
/** 넘지 않을 한도의 말 — 그 수는 쌓는 수가 아니다('maximum 2 drinks' · 'only 3 sweets') */
export const COUNT_CAP = /\b(?:max(?:imum)?|at most|no more than|not more than|up to|only|just|less than|fewer than|under|below|limit(?:ed)?)\b/;
/** 날마다 먹고 마시고 자는 양('eat 3 meals'), 한 번에 사고 잡는 것('buy 2 tickets' · 'book 3 nights') — 쌓는 수가 아니다 */
export const CONSUME = /\b(?:eat|drink|sleep|consume|buy|purchase|book|reserve|order|rent)\b/;
/**
 * 수 앞에 붙어 차례 · 이름을 가리키는 말('top 3 priorities' · 'chapter 5 exercises' · 'level 2 exams'),
 * 이미 정해진 묶음을 가리키는 말('my 3 rules' · 'the 5 basic moves'), 전체 가운데 몇('40 of 64 squares') — 그 수는 쌓는 수가 아니다
 */
export const LABEL_BEFORE = /(?:\b(?:top|chapter|season|level|grade|year|phase|part|step|week|day|stage|unit|volume|vol\.?|book|no\.?|number|lesson|module|class|ages?|aged|size|version|episode|page|my|our|the|these|those|his|her|their)|\d\s+(?:out\s+)?of)\s*$/;
/** 한자리에서 적고 고르고 치우는 일 — 열 개까지는 쌓는 수가 아니다('list 10 topics' · 'set 3 goals' · 'clean out 3 unused subscriptions') */
export const ONE_SITTING = /\b(?:list|write (?:down|out)|jot down|note down|name|pick|choose|select|set|define|identify|decide on|settle on|brainstorm|outline|plan|map out|clean out|clear out|sort out|declutter|organi[sz]e|tidy|cancel|delete|unsubscribe|renew|file)\b/;
export const ONE_SITTING_MAX = 10;
/** 그때마다 하는 몸짓 — 'three breaths before I answer'. 쌓는 수가 아니다 */
export const RITUAL = /\b(?:before|when|whenever|while|after|every time|each time|if) (?:i|i'm|my|we|you)\b/;
/** 수 앞뒤에서 뜻을 바꾸는 말 — 'half marathons'는 'marathons'가 아니다 */
export const NOUN_KIND = /\b(half|mini|ultra) $/;
/** 대회 이름에 붙은 거리 — '10K race' · '5k fun run'. 세는 수가 아니다 */
export const RACE_DISTANCE = /\b\d+(?:\.\d+)?\s?k\b(?=\s+(?:[a-z]+\s+){0,2}?(?:races?|runs?|hikes?|walks?|rides?|swims?|events?)\b)/g;
/** Money written with a sign: $5,000 · $10k · €2,000 · £500 · $1.2M · $1 million */
export const MONEY = new RegExp(`([$€£])\\s*(\\d[\\d,]*(?:\\.\\d+)?)\\s*(?:(${SCALE_WORD})\\b)?`);
/**
 * 돈 표시 없이 적은 큰돈 — 'save 10k' · 'pay off 20k in student loans' · 'save 10,000'.
 * 모으는 말 바로 뒤에 오고, 큰 수의 말이 붙었거나 1,000 이상이며, 뒤에 단위가 없을 때만. 어느 나라 돈인지 모르니 단위 없이 쌓는다.
 */
export const SAVE_BARE = new RegExp(
  `\\b(?:sav(?:e|ing)|invest|earn|raise|donate|pay (?:off|down|back)|put away|set aside)(?: (?:up|another|an extra|at least|a total of|about|around))? (\\d[\\d,]*(?:\\.\\d+)?)(?![,.]?\\d) ?(?:(${SCALE_WORD})\\b)?(?= ?(?:$|[,.;]|(?:for|in|by|on|to|towards?|of|this|next|before|from)\\b))`,
);
export const MONEY_UNIT: Readonly<Record<string, string>> = { $: 'dollars', '€': 'euros', '£': 'pounds' };
/** Stored unit for each matched word (anything not listed is stored as written) */
export const UNIT_ALIAS: Readonly<Record<string, string>> = {
  book: 'books', novel: 'novels', country: 'countries', city: 'cities', place: 'places', park: 'parks', museum: 'museums',
  recipe: 'recipes', dish: 'dishes', song: 'songs', person: 'people', friend: 'friends', letter: 'letters', tree: 'trees',
  course: 'courses', class: 'classes', marathon: 'marathons', race: 'races', post: 'posts', article: 'articles', 'blog post': 'blog posts',
  'blog posts': 'blog posts', video: 'videos', movie: 'movies', film: 'films', skill: 'skills', poem: 'poems', story: 'stories',
  painting: 'paintings', drawing: 'drawings', photo: 'photos', concert: 'concerts', language: 'languages', project: 'projects',
  trip: 'trips', hike: 'hikes', restaurant: 'restaurants', episode: 'episodes', podcast: 'podcasts', lesson: 'lessons', session: 'sessions',
  kms: 'km', kilometer: 'km', kilometers: 'km', kilometre: 'km', kilometres: 'km', mile: 'miles', mi: 'miles',
  kgs: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg', lb: 'lb', lbs: 'lb', pounds: 'lb', stones: 'stone',
  hour: 'hours', hr: 'hours', hrs: 'hours', dollar: 'dollars', euro: 'euros', bucks: 'dollars',
};
/** With 1, these end in one go ('give 1 talk' is not a count): 1 book, 1 course, 1 marathon … */
export const SINGLE_UNITS: ReadonlySet<string> = new Set([
  'books', 'novels', 'countries', 'cities', 'places', 'parks', 'museums', 'recipes', 'dishes', 'songs', 'courses', 'classes',
  'marathons', 'races', 'posts', 'articles', 'blog posts', 'videos', 'movies', 'films', 'skills', 'poems', 'stories', 'paintings',
  'drawings', 'photos', 'concerts', 'languages', 'projects', 'trips', 'hikes', 'restaurants', 'episodes', 'podcasts', 'lessons',
  'sessions', 'times', 'letters', 'trees',
]);
/** Short distances could be one run or a total, so nothing is picked below these */
export const SHORT_DISTANCE: Readonly<Record<string, number>> = { km: 30, miles: 20 };

// ── Timed results and levels to reach — not read as a daily habit or a count (when no repeat word is present) ──────────

const SPAN = '(?:h|hrs?|hours?|min|mins|minutes?|sec|secs|seconds?)';
/** A length of time: '2 hours' · '55 minutes' · '12 sec' ('6:30' alone could be a time of day, so it only counts after a limit word) */
export const DURATION = new RegExp(`\\b\\d+(?:\\.\\d+)?\\s*${SPAN}\\b`);
/** A limit on a length of time: 'in under 2 hours' · 'within 55 minutes' · 'sub 25 min' · 'under 4:30' · 'in 55 minutes' */
export const TIME_LIMIT = new RegExp(
  `\\b(?:in|under|within|sub|below|inside)\\b[\\s-]*(?:(?:under|less than|about)\\s+)?(?:\\d+(?:\\.\\d+)?\\s*${SPAN}\\b|\\d+:\\d{2}\\b)`,
);
/** Words for a measured result — with a length of time it is a result with an end ('finish a 5k, 30 minutes', 'new PR') */
export const RECORD = /\bfinish(?:ing)?\b|\bpersonal (?:best|record)\b|\bp[br]\b|\bnew record\b/;
/** A race or a distance — with a length of time the goal is the time it takes ('marathon 4:30', '10k 55 minutes') */
export const RACE = /\bmarathon\b|\btriathlon\b|\bironman\b|\b\d+(?:\.\d+)?\s*(?:km|k|mi|miles?|m|meters?|metres?)\b|\bmile\b/;
/** Words that keep it a daily routine: bedtimes, warm-ups, practice ('asleep in 30 minutes', 'marathon training 1 hour') */
export const ROUTINE = /\bbed\b|\bbedtime\b|\basleep\b|\bsleep\b|\bwake\b|\bget up\b|\btraining\b|\bpractice\b|\bpractise\b|\bstretch(?:ing)?\b|\bwarm[- ]?up\b|\bjog(?:ging)?\b|\bwalk(?:ing)?\b/;
/** Names for a marathon time — 'sub-4' (a result even without a length of time) */
export const SUB_TIME = /\bsub[- ]?[2-6]\b/;

/** Units that measure a level to reach: '15%' · '900 points' */
export const LEVEL = /\d[\d,]*(?:\.\d+)?\s*(?:%|percent\b|points?\b|pts\b)/;
/** Body weight and lifted weight are levels ('weigh 65 kg'). Only with a word for losing or gaining is the amount counted ('lose 10 lbs') */
export const WEIGHT_UNITS: ReadonlySet<string> = new Set(['kg', 'lb', 'stone']);
export const WEIGHT_CHANGE = /\blos(?:e|ing)\b|\bgain(?:ing)?\b|\bdrop\b|\bshed\b|\bcut\b|\bburn\b|\bput on\b|\bbulk\b/;
/** 동사만 남은 이름 — 재는 것의 이름이 아니다('Drop from 190 to 170 lbs' · 'Gain 1,000 followers'). 더하는 목표의 이름('Lose 10 lbs, …' → Lose)은 그대로 둔다 */
export const NAME_VERB = /^(?:drop|lose|gain|add|build|attract)$/i;
/** 사람 수를 세는 단위 — 이름이 없으면 단위가 곧 재는 것의 이름이다('10k followers' → Followers, 'on Instagram' → Instagram followers) */
export const PEOPLE_UNITS: ReadonlySet<string> = new Set(['followers', 'subscribers', 'users', 'members']);
/** Still a level, even with a word for losing or gaining: 'get down to 65 kg' · 'reach 70 kg' */
export const WEIGHT_TARGET = /\b(?:down to|up to|get to|reach|hit|weigh)\b/;
/** Exercises counted as reps in one go — '10 pull-ups' is a level to reach, not a total built up from 0 */
export const REPS = /\b\d+\s*(?:pull[- ]?ups?|chin[- ]?ups?|push[- ]?ups?|press[- ]?ups?|sit[- ]?ups?|squats|burpees|lunges|dips|muscle[- ]?ups?)\b/;
