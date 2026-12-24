// English rules for reading an action kind from a square's text (src/lib/kindSuggest.ts, src/i18n/en/kindSuggest.data.ts).
require('./register');
const test = require('node:test');
const assert = require('node:assert/strict');
const { suggestKind } = require('../src/lib/kindSuggest');

const pick = (text) => {
  const s = suggestKind(text, 'en');
  if (!s) return null;
  if (s.kind === 'habit') return s.perWeek ? `habit:w${s.perWeek}` : `habit:${s.days.join('')}`;
  if (s.kind === 'count') return `count:${s.goal} ${s.unit}`;
  return s.kind;
};

test('N times a week → a habit N times a week (before durations and numbers)', () => {
  assert.equal(pick('Gym 3x a week'), 'habit:w3');
  assert.equal(pick('3x/week strength training'), 'habit:w3');
  assert.equal(pick('Run 3 times a week, 30 min'), 'habit:w3');
  assert.equal(pick('Swim twice a week'), 'habit:w2');
  assert.equal(pick('Call my parents once a week'), 'habit:w1');
  assert.equal(pick('Yoga 2-3 times per week'), 'habit:w2', 'the lower end of a range');
  assert.equal(pick('Cook at home 4 days a week'), 'habit:w4');
  assert.equal(pick('Spanish class three times weekly'), 'habit:w3');
  assert.equal(pick('Walk 7 days a week'), 'habit:0123456');
});

test('A weekly number of nights, mornings, workouts or classes → a habit that many times a week', () => {
  assert.equal(pick('Cook dinner at home 5 nights a week'), 'habit:w5');
  assert.equal(pick('Run 2 mornings a week'), 'habit:w2', 'not every morning');
  assert.equal(pick('Gym 4 evenings a week'), 'habit:w4');
  assert.equal(pick('3 workouts a week'), 'habit:w3');
  assert.equal(pick('4 runs a week'), 'habit:w4');
  assert.equal(pick('3 runs/week'), 'habit:w3');
  assert.equal(pick('2 yoga classes a week'), 'habit:w2');
  assert.equal(pick('Go to 3 classes a week'), 'habit:w3');
  assert.equal(pick('3 gym sessions per week'), 'habit:w3');
  assert.equal(pick('Two date nights a week'), 'habit:w2');
  assert.equal(pick('Have 2 no-spend days a week'), 'habit:w2');
  assert.equal(pick('One long run a week'), 'habit:w1');
  assert.equal(pick('Teach 7 classes a week'), 'habit:0123456', 'seven or more is every day');
  assert.equal(pick('Run 5 miles 3 mornings a week'), 'habit:w3', 'the number next to the session word');
});

test('A weekly amount → the total for the year (52 weeks); one of a thing → once a week', () => {
  assert.equal(pick('Read 2 books a week'), 'count:104 books');
  assert.equal(pick('Read two books a week'), 'count:104 books');
  assert.equal(pick('Run 30 miles a week'), 'count:1560 miles');
  assert.equal(pick('Run 10 miles a week'), 'count:520 miles', 'not a short one-off distance');
  assert.equal(pick('Run 50 km a week'), 'count:2600 km');
  assert.equal(pick('Study 10 hours a week'), 'count:520 hours');
  assert.equal(pick('Practice piano 3 hours a week'), 'count:156 hours', 'not every day');
  assert.equal(pick('150 minutes of cardio a week'), 'count:7800 minutes', 'not every day');
  assert.equal(pick('Exercise 150 min per week'), 'count:7800 min');
  assert.equal(pick('Post 3 videos a week'), 'count:156 videos');
  assert.equal(pick('Write 1000 words a week'), 'count:52000 words');
  // Money adds that much each time, like the monthly rule
  for (const t of ['Save £50 a week', 'Save £50/week', 'Save £50 per week', 'Save £50 weekly', 'Save £50 every week']) {
    const s = suggestKind(t, 'en');
    assert.deepEqual([s.kind, s.goal, s.unit, s.step], ['count', 2600, 'pounds', 50], t);
  }
  assert.deepEqual([suggestKind('Put $200 into savings every week', 'en').goal, suggestKind('Put $200 into savings every week', 'en').step], [10400, 200]);
  assert.deepEqual([suggestKind('Save 20 dollars a week', 'en').goal, suggestKind('Save 20 dollars a week', 'en').step], [1040, 20]);
  assert.equal(suggestKind('Read 2 books a week', 'en').step, 1);
  // One of a thing a week is a weekly habit
  for (const t of ['Read a book a week', 'Read 1 book a week', 'Read one paper a week', 'Read a novel a week', '1 blog post a week', 'Try a new recipe every week']) {
    assert.equal(pick(t), 'habit:w1', t);
  }
  // Not weekly amounts: a period, a total with a note, a named level, every other week
  assert.equal(pick('Finish a book in a week'), 'once');
  assert.equal(pick('Read 52 books (1 a week)'), 'count:52 books');
  assert.equal(pick('Spend $100 a week on groceries'), 'target');
  assert.equal(pick('Save $50 every other week'), 'count:26 times');
  // Unsure → nothing: a weekly change in weight has no end, 'a few' is not a number, a limit is not a total
  assert.equal(pick('Lose 1 lb a week'), null);
  assert.equal(pick('Lose 2 pounds a week'), null);
  assert.equal(pick('Gym a few times a week'), null);
  assert.equal(pick('At most 1 takeaway a week'), 'target');
  assert.equal(pick('Lose 0.5 kg a week'), null);
  assert.equal(pick('Lose 1-2 lbs a week'), null);
  assert.equal(pick('Just 1 dessert a week'), null);
  assert.equal(pick('Work no more than 40 hours a week'), null);
});

test('A weekly amount with a stated period counts that period only; a range takes the lower number', () => {
  assert.deepEqual([suggestKind('Save $50 a week for 10 weeks', 'en').goal, suggestKind('Save $50 a week for 10 weeks', 'en').step], [500, 50]);
  assert.equal(pick('Publish 2 posts per week for 3 months'), 'count:26 posts');
  assert.equal(pick('Run 10 miles a week for the next 12 weeks'), 'count:120 miles');
  assert.equal(pick('Save $100 a week for six months'), 'count:2600 dollars');
  assert.equal(pick('Read 2 books a week for a year'), 'count:104 books');
  assert.equal(pick('Read a book a week for 3 months'), 'habit:w1');
  assert.equal(pick('Walk 3 times a week for 8 weeks'), 'habit:w3');
  assert.equal(pick('Run 20-30 miles a week'), 'count:1040 miles');
  assert.equal(pick('Read 1-2 books a week'), 'habit:w1');
});

test('Days of the week → a habit on those days', () => {
  assert.equal(pick('Mon/Wed/Fri swim'), 'habit:135');
  assert.equal(pick('Gym on mon, wed and fri'), 'habit:135');
  assert.equal(pick('Tue & Thu yoga'), 'habit:24');
  assert.equal(pick('MWF piano'), 'habit:135');
  assert.equal(pick('Weekly review every Sunday'), 'habit:0');
  assert.equal(pick('Saturday deep clean'), 'habit:6');
  assert.equal(pick('Read on weekday mornings'), 'habit:12345');
  assert.equal(pick('Hike on weekends'), 'habit:06');
  assert.equal(pick('Run Mon-Fri'), 'habit:12345');
});

test('Words that look like days but are not are skipped', () => {
  assert.equal(pick('Watch the sun rise'), null);
  assert.equal(pick('Sat exam prep'), null);
  // Monthly reads as the total for the year
  assert.equal(pick('Try something new once a month'), 'count:12 times');
  assert.equal(pick('Save $500 a month'), 'count:6000 dollars');
  assert.equal(pick('One book per month'), 'count:12 books');
});

test('Things done every day → a daily habit', () => {
  for (const t of ['Drink 2L of water a day', 'Write every day', 'In bed by 11', '10k steps', 'Stretch 10 minutes', 'Meditate 10 min',
    'Gratitude journal', 'No phone before bed', 'Wake up at 6', 'Study 2 hours', 'Read 10 pages before bed', 'Walk after lunch',
    'Every morning: make the bed', 'Floss daily']) {
    assert.equal(pick(t), 'habit:0123456', t);
  }
});

test('A number and a unit → a count; 1 → one-time', () => {
  assert.equal(pick('Read 12 books'), 'count:12 books');
  assert.equal(pick('Visit 3 new countries'), 'count:3 countries');
  assert.equal(pick('Learn 10 recipes'), 'count:10 recipes');
  assert.equal(pick('Save $10,000'), 'count:10000 dollars');
  assert.equal(pick('Save $5k for a trip'), 'count:5000 dollars');
  assert.equal(pick('Volunteer 20 hours'), 'count:20 hours');
  assert.equal(pick('Lose 10 lbs'), 'count:10 lb');
  assert.equal(pick('Lose 5 kilos'), 'count:5 kg');
  assert.equal(pick('Give blood 10 times'), 'count:10 times');
  assert.equal(pick('Make 5 new friends'), 'count:5 friends');
  assert.equal(pick('Run 500 km'), 'count:500 km');
  assert.equal(pick('Run 1 marathon'), 'once');
  assert.equal(pick('Take 1 course'), 'once');
  assert.equal(pick('Run 5 km'), null, 'a short distance could be one run');
  assert.equal(pick('Pass the exam in 3 months'), 'once', 'months is not a unit');
});

test('A number and any plural noun → a count, with words between and numbers written out', () => {
  assert.equal(pick('Finish 3 online courses'), 'count:3 courses', 'not one-time');
  assert.equal(pick('Learn 1,000 Spanish words'), 'count:1000 words');
  assert.equal(pick('Solve 200 LeetCode problems'), 'count:200 problems');
  assert.equal(pick('Write 50k words'), 'count:50000 words');
  assert.equal(pick('Write 50,000 words'), 'count:50000 words');
  assert.equal(pick('Complete thirty workouts'), 'count:30 workouts');
  assert.equal(pick('Read twelve books this year'), 'count:12 books', 'not one-time with a deadline');
  assert.equal(pick('Read twenty-four books'), 'count:24 books');
  assert.equal(pick('Read a hundred books'), 'count:100 books');
  assert.equal(pick('Read a dozen books'), 'count:12 books');
  assert.equal(pick('Visit five countries'), 'count:5 countries');
  assert.equal(pick('Run two marathons'), 'count:2 marathons');
  assert.equal(pick('Apply to 50 jobs'), 'count:50 jobs', 'not one-time');
  assert.equal(pick('Send 50 job applications'), 'count:50 applications');
  assert.equal(pick('Make 100 sales calls'), 'count:100 calls', 'the last of the plural words');
  assert.equal(pick('Read 12 business books'), 'count:12 books', "'business' is not a plural");
  assert.equal(pick('Run 3 half marathons'), 'count:3 half marathons');
  assert.equal(pick('Climb 10 mountains'), 'count:10 mountains');
  assert.equal(pick('Publish 24 newsletters'), 'count:24 newsletters');
  assert.equal(pick('Earn 3 certifications'), 'count:3 certifications');
  assert.equal(pick('Learn 500 kanji'), 'count:500 kanji');
  assert.equal(pick('Let go of 100 things'), 'count:100 things');
  assert.equal(pick('Do 1000 push-ups'), 'count:1000 push-ups', 'too many for one go');
  // Pages and steps: a few are a daily amount, a lot is a total
  assert.equal(pick('Write 100 pages'), 'count:100 pages');
  assert.equal(pick('Read 5000 pages'), 'count:5000 pages');
  assert.equal(pick('Read 20 pages'), 'habit:0123456');
  assert.equal(pick('Walk 1,000,000 steps'), 'count:1000000 steps');
  assert.equal(pick('Walk 8,000 steps'), 'habit:0123456');
  assert.equal(pick('Ten thousand steps'), 'habit:0123456');
  assert.equal(pick('Study two hours'), 'habit:0123456', 'the same as 2 hours');
});

test('Numbers that are not counts are left alone', () => {
  // Periods, amounts per day or per go, a rank, a set already chosen, a thing done in one sitting, a ritual
  for (const t of ['Take 2 weeks off', 'Meditate 100 days', 'Eat 3 meals', 'Burn 500 calories', 'Swim 100 laps', 'Top 3 priorities', 'Learn the 5 basic moves',
    'Write my 3 rules for investing', 'List 10 topics to write about', 'Set 3 work goals for the year', 'Three breaths before I answer', 'Earn 6 figures',
    'Write 500 words', '2027 goals', 'Be the one people trust', 'Gather past work in one place', 'Turn 30 years old', '40 of 64 squares written']) {
    assert.equal(pick(t), null, t);
  }
  assert.equal(pick('Clean out 3 unused subscriptions'), 'once');
  assert.equal(pick('Buy 2 tickets'), 'once');
  // A limit is not a total
  for (const t of ['Maximum 2 drinks', 'Only 3 sweets', 'Limit to 3 trips']) assert.equal(pick(t), null, t);
  assert.equal(pick("Write 3 things I'm grateful for"), 'mind');
});

test('Large money: M, million, thousand — and a saved amount with no sign', () => {
  assert.equal(pick('$1.2M in retirement accounts'), 'count:1200000 dollars');
  assert.equal(pick('Save $1 million'), 'count:1000000 dollars');
  assert.equal(pick('Save $1.5 million'), 'count:1500000 dollars');
  assert.equal(pick('Save $1M'), 'count:1000000 dollars');
  assert.equal(pick('Save $20 thousand'), 'count:20000 dollars');
  assert.equal(pick('Save £5 more'), 'count:5 pounds', "'more' is not M");
  // No sign: the currency is unknown, so the count has no unit
  assert.equal(pick('Save 10k'), 'count:10000 ');
  assert.equal(pick('Save 100k for a house'), 'count:100000 ');
  assert.equal(pick('Pay off 20k in student loans'), 'count:20000 ');
  assert.equal(pick('Save 10,000'), 'count:10000 ');
  assert.equal(pick('Save 1,000,000 yen'), 'count:1000000 yen');
  assert.equal(pick('Save 500'), null, 'too small to be sure it is money');
  assert.equal(pick('Run 10k'), null, 'a distance');
});

test('A distance in the name of a race is not a count', () => {
  for (const t of ['Sign up for a 10K race', 'Run a 5k race', 'Enter a 10k race', 'Run a 10k', 'Complete a 10K', 'Run my first 5K', 'Do a 5K hike', 'Do a 50k trail race']) {
    assert.equal(pick(t), 'once', t);
  }
  assert.equal(pick('Run three 10K races'), 'count:3 races');
  assert.equal(pick('Run 3 10K races'), 'count:3 races');
});

test('Stone is a unit of weight', () => {
  assert.equal(pick('Lose 2 stone'), 'count:2 stone');
  assert.equal(pick('Lose 2st'), 'count:2 stone');
  assert.equal(pick('Get to 11 stone'), 'target');
  assert.equal(pick('Get to 12st'), 'target');
  assert.equal(pick('Finish 1st in the race'), 'once', 'an ordinal, not stone');
  assert.equal(pick('21st birthday party'), null);
});

test('Attitudes and thoughts → mindset', () => {
  for (const t of ['Gratitude', 'Express thanks', 'Practice active listening', 'Think positive', 'Greet people warmly', 'Respect the referee',
    "Don't get angry", 'Stay calm under pressure', 'Live in the moment', 'Be present', 'Be more present with family', 'Believe in myself', 'Love myself',
    'Trust the process', 'Be more confident', 'Stay curious', 'Worry less', 'Stress less', 'Stop overthinking', 'Be less judgmental', 'Let go of perfectionism',
    'Enjoy the little things', "Don't sweat the small stuff", 'Be a better listener', 'Have fun', 'Stay focused']) {
    assert.equal(pick(t), 'mind', t);
  }
  assert.equal(pick('Let go of old clothes'), null, 'a chore, not an attitude');
  assert.equal(pick('Present at the conference'), null);
});

test('Things that end → one-time', () => {
  for (const t of ['Pass the exam', 'Get certified', 'Annual check-up', 'Renew my passport', 'Find a mentor', 'Go to a concert',
    'Finish a marathon', 'Build an emergency fund', 'See the sunrise at the beach']) {
    assert.equal(pick(t), 'once', t);
  }
});

test('A weekday written as a deadline or a single day → one-time, not a weekly habit', () => {
  for (const t of ['Finish the course by Friday', 'Finish the course by next Friday', 'See the dentist next Tuesday', 'Team lunch this Friday', 'Hand in the form before Monday']) {
    assert.equal(pick(t), 'once', t);
  }
  assert.equal(pick('Read 2 books by Friday'), 'count:2 books');
  // A plain day name still repeats
  assert.equal(pick('Gym every Friday'), 'habit:5');
  assert.equal(pick('Friday night football'), 'habit:5');
  assert.equal(pick('Yoga next week on Monday and Wednesday'), 'habit:13');
});

test('A measure name written against its number is read the same as with a space', () => {
  const targetOf = (t) => suggestKind(t, 'en').targets.map((x) => [x.name, x.goal, x.unit ?? '', x.op ?? 'ge']);
  assert.deepEqual(targetOf('TOEIC800'), targetOf('TOEIC 800'));
  assert.deepEqual(targetOf('TOEIC800'), [['TOEIC', 800, 'points', 'ge']]);
  assert.deepEqual(targetOf('BMI22'), targetOf('BMI 22'));
  assert.deepEqual(targetOf('IELTS7.5'), [['IELTS', 7.5, '', 'ge']]);
  assert.deepEqual(targetOf('TOEIC800 TOEFL100'), [['TOEIC', 800, 'points', 'ge'], ['TOEFL', 100, 'points', 'ge']]);
  assert.equal(suggestKind('TOEIC800', 'ko').targets[0].unit, '점');
  assert.equal(pick('Convert MP3 files'), null, 'not a measure name');
});

test('Unsure → nothing is picked', () => {
  for (const t of ['', '  ', 'Side project', 'English conversation', 'Volunteering', 'Cut back on sweets', 'Go to the gym', '42']) {
    assert.equal(pick(t), null, t);
  }
});

test('The suggestion is named in the app language (msg().kinds)', () => {
  assert.equal(suggestKind('Gym 3x a week', 'en').label, 'a habit, 3 times a week');
  assert.equal(suggestKind('Call my parents once a week', 'en').label, 'a weekly habit');
  assert.equal(suggestKind('Mon/Wed/Fri swim', 'en').label, 'a Mon, Wed, Fri habit');
  assert.equal(suggestKind('Write every day', 'en').label, 'a daily habit');
  assert.equal(suggestKind('Hike on weekends', 'en').label, 'a weekend habit');
  assert.equal(suggestKind('Weekly review every Sunday', 'en').label, 'a Sunday habit');
  assert.equal(suggestKind('Read 12 books', 'en').label, 'a count to 12 books');
  assert.equal(suggestKind('Pass the exam', 'en').label, 'a one-time action');
  assert.equal(suggestKind('Gratitude', 'en').label, 'a mindset');
  // English text in a Korean or Japanese app
  assert.equal(suggestKind('Read 12 books', 'ko').label, '12books 쌓기');
  assert.equal(suggestKind('Gym 3x a week', 'ja').label, '週3回の習慣');
  // Korean text in an English app
  assert.equal(suggestKind('책 12권 읽기', 'en').label, 'a count to 12권');
  assert.equal(suggestKind('주 3회 운동', 'en').label, 'a habit, 3 times a week');
});
