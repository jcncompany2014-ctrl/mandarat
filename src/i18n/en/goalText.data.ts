// English patterns for reading goals from a square's text — used by src/lib/goalText.ts (data, not messages).
// The text keeps its case here; every pattern is case-insensitive.
import type { GoalWords } from '../../lib/goalText';
import { REPS } from './kindSuggest.data';

const SHORT = '(?:sun|mon|tues?|wed|thu(?:rs?)?|fri|sat)[a-z]*';

export const GOAL: GoalWords = {
  KEEP: [new RegExp(`\\b${SHORT}\\.?(?:\\s*(?:,\\s*and|/|,|&|\\+|and)\\s*${SHORT}\\.?)+\\b`, 'gi'), /\b(?:km|mi|mg|m)\/(?:h|dL|s)\b/gi, /\b\d*x?\/\s*(?:week|month|day|wk)\b/gi],
  SPLIT: /\s*[•·|;,/&]\s*(?:and\s+)?|\s+\+\s*(?=\D)|(?<=\D)\+\s+|\s+(?:and|plus|\+)\s+/i,
  JOIN: /^(?:and|plus|then)\s+/i,

  BIG: [['million', 1e6], ['thousand', 1e3], ['k', 1e3], ['m', 1e6]],
  MONEY: /^(?:\$|€|£|dollars|euros|pounds sterling|bucks)$/i,
  moneyUnit: (n, _level, sign) => ({ n, unit: sign === '€' || sign === 'euros' ? 'euros' : sign === '£' ? 'pounds' : 'dollars' }),
  UNIT: /^(?:%|percent\b|points?\b|pts\b|kgs?\b|kilos?\b|kilograms?\b|lbs?\b|pounds\b|people\b|followers\b|subscribers\b|subs\b|users\b|members\b|customers\b|inch(?:es)?\b|in\b(?!\s+[a-z])|cm\b|mmhg\b|mg\/dl\b|reps?\b|times\b|drinks?\b|min(?:ute)?s?\b|sec(?:ond)?s?\b|dollars\b|euros\b|bucks\b|hours?\b)/i,
  UNIT_ALIAS: { percent: '%', point: 'points', pts: 'points', kgs: 'kg', kilo: 'kg', kilos: 'kg', kilogram: 'kg', kilograms: 'kg', lbs: 'lb', pounds: 'lb', inch: 'in', inches: 'in', rep: 'reps', drink: 'drinks', subs: 'subscribers', minute: 'min', minutes: 'min', mins: 'min', second: 'sec', seconds: 'sec', secs: 'sec' },
  LEVEL_UNIT: /^(?:%|points|in|cm|mmHg|mg\/dL|followers|subscribers|users|members)$/i,
  WEIGHT_UNIT: /^(?:kg|lb)$/i,

  MEASURES: [
    { re: /\bbody ?fat(?: percentage)?\b/i, op: 'le', unit: '%' },
    { re: /\b(?:skeletal |lean )?muscle(?: mass)?\b|\blean mass\b/i, op: 'ge', unit: 'kg' },
    { re: /\b(?:body ?)?weight\b|\bweigh\b/i, op: 'to' },
    { re: /\bBMI\b/i, op: 'le' },
    { re: /\bwaist\b/i, op: 'le' },
    { re: /\bHDL\b/i, op: 'ge' },
    { re: /\b(?:fasting )?(?:blood )?(?:glucose|sugar)\b(?=.*\d)|\bA1C\b|\bcholesterol\b|\btriglycerides\b|\bLDL\b|\bresting heart rate\b|\bheart rate\b/i, op: 'le' },
    { re: /\bblood pressure\b/i, op: 'le' },
    { re: /\bbench(?: press)?\b|\bdead ?lift\b|\bsquat\b(?=.*(?:kg|lb))|\b(?:overhead|shoulder|leg) press\b|\b1RM\b|\bbig three\b/i, op: 'ge' },
    { re: /\bTOEIC\b|\bTOEFL\b|\bGRE\b|\bGMAT\b|\bSAT\b|\bLSAT\b|\bMCAT\b|\bcredit score\b/i, op: 'ge', unit: 'points' },
    { re: /\bIELTS\b|\bGPA\b|\b(?:review |app |average )?rating\b/i, op: 'ge' },
    { re: /\b(?:test |exam )?scores?\b/i, op: 'ge' },
    { re: /\b(?:instagram |twitter |tiktok |youtube )?(?:followers|subscribers|subs)\b/i, op: 'ge', unit: '' },
    { re: /\b(?:paying |active |paid |monthly )?(?:users|members)\b|\bDAU\b|\bMAU\b/i, op: 'ge' },
    { re: /\b(?:page ?|video )?views\b|\bdownloads\b/i, op: 'ge' },
    { re: /\bsalary\b|\bincome\b|\brevenue\b|\bprofit\b|\bnet worth\b|\bMRR\b|\bARR\b|\bsales\b(?=.*[$€£])/i, op: 'ge', money: true },
    { re: /\bspend(?:ing)?\b|\bexpenses\b|\bbudget\b|\bfood costs?\b/i, op: 'le', money: true },
    { re: /\bdebt\b|\bloans?\b/i, op: 'le', money: true },
    { re: /\b(?:churn|bounce|failure|error|absence) rate\b|\bchurn\b/i, op: 'le', unit: '%' },
    { re: /\b[a-z]+(?: [a-z]+)? rate\b/i, op: 'ge', unit: '%' },
    { re: /\bgolf\b(?=.*\d)|(?<=\bbreak\s+\d{2,3}\s+(?:in|at)\s+)golf\b/i, op: 'le' },
    { re: /\bNPS\b|\bCTR\b|\bROAS\b|\bROI\b/i, op: 'ge' },
  ],
  HOLD: /\bplank\b|\bdead hang\b|\bhang\b|\bhandstand\b|\bwall sit\b|\bhold (?:my )?breath\b/i,
  HOLD_UNIT: { min: 60, sec: 1 },
  HOLD_SEC: 'sec',
  REPS: new RegExp(REPS.source.replace('\\b\\d+\\s*', '\\b'), 'i'),
  REP_UNIT: /^(?:reps|times)?$/i,

  AFTER: [
    [/^\s*(?:or (?:less|under|below|fewer)|max(?:imum)?\b|at most|tops)/i, 'le'],
    [/^\s*(?:or (?:more|above|higher|over)|\+(?!\s*\S)|min(?:imum)?\b(?!ute))/i, 'ge'],
  ],
  BEFORE: [
    [/(?:\b(?:break|under|below|less than|fewer than|sub)|<)\s*[-]?\s*[$€£]?$/i, 'lt'],
    [/(?:\b(?:at most|no more than|max(?:imum)?(?: of)?|up to|within)|≤|<=)\s*[$€£]?$/i, 'le'],
    [/(?:\b(?:over|above|more than|beyond)|>)\s*[$€£]?$/i, 'gt'],
    [/(?:\b(?:at least|min(?:imum)?(?: of)?)|≥|>=)\s*[$€£]?$/i, 'ge'],
  ],
  DOWN: /\blos(?:e|ing)\b|\bdrop\b|\bshed\b|\bcut\b|\breduce\b|\blower\b|\bdown to\b/i,
  UP: /\bgain(?:ing)?\b|\bput on\b|\bbulk\b|\bincrease\b|\braise\b|\bgrow\b|\bup to\b/i,
  CHANGE: /\blos(?:e|ing)\b|\bgain(?:ing)?\b|\bdrop\b|\bshed\b|\bcut\b|\bburn\b|\bput on\b|\bbulk\b|\breduce\b(?!.*\bto\b)|\bincrease\b(?!.*\bto\b)/i,
  REACH: /\b(?:down to|up to|get to|to|reach|hit|weigh)\b[^a-z]*\d/i,
  SUM: /\bsav(?:e|ing)\b|\bpay (?:off|down|back)\b|\bearn\b|\bdonate\b|\bgive\b|\braise\b|\bmake \$/i,

  NAME_HEAD: /^(?:goal|reach|hit|get(?: down)?(?: to)?|down|have|keep|achieve|a|an|the|my|score|at least|at most|under|over|below|above|less than|more than|no more than|up to|max|min|lower|raise|increase|reduce|cut|grow|maintain)\s+/i,
  NAME_TAIL: /(?:\s*[:=<>≤≥(~$€£]+|\s+(?:to|of|at|is|under|over|below|above|less than|more than|fewer than|at least|at most|no more than|up to|max|maximum|min|minimum|within|a|the|by|from|down))\s*$/i,
  AFTER_NAME: /^\s*(?:or (?:less|more|under|above|below|higher|fewer|over)|max|min|\+|of|in|on)?\s*/i,

  FREQ_LIMIT: /\b(?:max(?:imum)?|at most|no more than|up to|only|less than|fewer than|under)\s+(?:(\d+)\s*(x|×|times?|drinks?|cups?|days?)?|(once|twice|one|two|three|four))\s*(?:(?:times?|drinks?|cups?)\s*)?(?:a|per|each|every|\/)\s*(?:week|month)\b/i,
  FREQ_LT: /\b(?:less than|fewer than|under)\b/i,
  MONTH: /(?:([$€£])\s*)?(?:\b(\d[\d,]*)\s*(k\b)?|\b(one|once|a|two|twice|three))\s*(books?|times?|x|trips?|hikes?|movies?|posts?|videos?|dates?|visits?|articles?|dinners?|classes|events?|hours?|km|miles?|dollars)?\s*(?:every|each|per|a|\/)\s*month\b|\bmonthly\b/i,
  MONTH_WORD: { one: 1, once: 1, a: 1, two: 2, twice: 2, three: 3 },
  EVERY: [
    { re: /\bevery (?:other|second|2) days?\b|\balternate days\b/i, perWeek: 3 },
    { re: /\bevery (?:third|3) days?\b/i, perWeek: 2 },
    { re: /\b(?:every (?:other|second|2|two) weeks?|biweekly|fortnightly|every fortnight)\b/i, perYear: 26 },
    { re: /\bevery (?:other|second|2|two) months?\b/i, perYear: 6 },
    { re: /\b(?:quarterly|(?:once )?(?:a|per|every|each) quarter)\b/i, perYear: 4 },
    { re: /\b(?:twice a year|every (?:6|six) months)\b/i, perYear: 2 },
  ],
  TIMES: 'times',
  YEAR_TIMES: /\b(\d+)\s*(?:x|times)\s*(?:a|per)\s*year\b/i,
  QUIT: /^no\s+(?:phones?|screens?|screen time|tv|caffeine|eating|food|snacks?|work)\b|\b(?:quit|stop|give up|no more|no)\s+(?:smoking|cigarettes|vaping|drinking|alcohol|soda|sugar|sweets|junk food|fast food|snacking|late[- ]night (?:snacks?|snacking|eating)|gaming|social media|coffee|scrolling|doomscrolling)\b/i,
  DAYS: /\b(\d{2,3})[- ]days?\s+(?:challenge|streak|in a row|of|straight|project)\b/i,
  DAY_UNIT: 'days',

  DUE: {
    MONTH_DAY: /$^/,
    MONTH_ONLY: /$^/,
    EN: /\bby\s+(?:the end of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:\s+(\d{1,2})(?:st|nd|rd|th)?)?(?:,?\s+(\d{4}))?\b/i,
    WORDS: [
      [/\bby (?:mid-?year|the middle of the year)\b|\bin the first half\b/i, 'h1'],
      [/\bby (?:the )?(?:end of (?:the |this )?)?year(?:'?s end|[- ]end)?\b|\bthis year\b|\bby year[- ]end\b/i, 'year'],
      [/\bby (?:the )?end of (?:the|this) month\b|\bthis month\b/i, 'month'],
      [/\bby (?:the end of )?next month\b/i, 'next'],
    ],
  },
  // ── 지금 값에서 목표 값으로 — 화살표는 goalText.ts가 읽고, 여기에는 말만 ──
  FROM_TO: { join: /(?!)/, lead: /\bfrom\s*$/i, goal: /^\s*to\s*$/i },
  LATIN_UNIT: {},
  BP: { re: /\bblood pressure\D{0,12}(\d{2,3})\s*\/\s*(\d{2,3})/i, high: 'Systolic', low: 'Diastolic', unit: '' },
};
