// Predicted actions (en): money. Shapes are in src/data/plan/groups/money.ts.
// Records, rules, habits and learning only: no promised returns and no advice on what to buy.
// No currency amounts: counts are in months, days and times, and targets are relative to the reader’s own costs.
import type { MoneyId, PlanGroupText } from '../../../data/plan/types';

export const TEXT: Record<MoneyId, PlanGroupText> = {
  money: {
    name: 'Money',
    keys: ['money', 'finance', 'financial', 'personal finance', 'wealth', 'net worth', 'retirement', 'pension', 'insurance'],
    items: {
      log: 'Log what I spend every day',
      fixed: 'List my fixed monthly costs',
      closing: { text: 'Do 12 month-end money reviews', unit: 'reviews' },
      sunday: 'Review my spending on Sunday',
      networth: 'Put assets and debts on one page',
      less: 'Spend less than I earn',
      wait: 'Sleep on any big purchase',
      cushion: 'Save one month of expenses',
      balance: 'Check my balances once a week',
      cover: 'Review my insurance and pension',
    },
  },
  saving: {
    name: 'Savings',
    keys: ['saving', 'save', 'savings account', 'emergency fund', 'nest egg', 'rainy day', 'piggy bank', 'down payment'],
    items: {
      daily: 'Save a little every day',
      auto: 'Set a goal and automate it',
      months: { text: 'Save 12 months in a row', unit: 'months' },
      record: 'Log my savings total on Friday',
      dormant: 'Round up old accounts and points',
      first: 'Save first, spend what’s left',
      noskip: 'Never skip, even if it’s small',
      goal: 'Hit my savings goal for the year',
      sweep: 'Sweep leftover money once a week',
      account: 'Open a separate savings account',
    },
  },
  budget: {
    name: 'Budget',
    keys: ['budget', 'budgeting', 'spending', 'expense', 'subscription', 'frugal', 'frugality', 'bill', 'cost'],
    items: {
      daily: 'Track my spending daily',
      tool: 'Choose a budget app or notebook',
      nospend: { text: 'Reach 100 no-spend days', unit: 'days' },
      week: 'Set this week’s budget on Monday',
      subs: 'Cancel subscriptions I don’t use',
      needs: 'Tell needs from wants',
      cheap: 'A sale is no reason to buy',
      year: 'Sum up the year’s spending',
      nospend2: 'Have 2 no-spend days a week',
      phone: 'Switch to a cheaper phone plan',
    },
  },
  invest: {
    name: 'Investing',
    keys: ['investing', 'invest', 'investment', 'stock', 'index fund', 'etf', '401k', 'brokerage', 'real estate'],
    items: {
      study3: 'Study investing 3 times a week',
      primer: 'Pick one beginner investing book',
      books: { text: 'Read 6 books on investing', unit: 'books' },
      news: 'Recap market news on Saturday',
      rules: 'Write my 3 rules for investing',
      know: 'Never buy what I can’t explain',
      spare: 'Invest only money I can spare',
      accounts: 'Study how retirement plans work',
      journal: 'Log my investing once a week',
      fees: 'Check the fees and taxes I pay',
    },
  },
  income: {
    name: 'Income',
    keys: ['income', 'earnings', 'salary', 'paycheck', 'pay raise', 'side income', 'extra income', 'earn', 'wage'],
    items: {
      side3: 'Side-income work 3 times a week',
      sources: 'List a year of income by source',
      sell: { text: 'Sell 20 things I don’t use', unit: 'items' },
      market: 'Browse jobs and gigs on Tuesday',
      rate: 'Find the market rate for my work',
      worth: 'Don’t undersell my work',
      same: 'Earn more, spend the same',
      negotiate: 'Negotiate my pay or rate once',
      ideas: 'Note one income idea once a week',
      start: 'Start one small side income',
    },
  },
};
