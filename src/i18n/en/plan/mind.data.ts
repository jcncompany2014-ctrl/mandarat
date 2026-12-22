// Predicted actions (en): mind. Shapes are in src/data/plan/groups/mind.ts.
import type { MindId, PlanGroupText } from '../../../data/plan/types';

export const TEXT: Record<MindId, PlanGroupText> = {
  mind: {
    name: 'Mind',
    keys: ['mind', 'mindfulness', 'meditation', 'mental health', 'inner calm', 'calm', 'stress', 'emotion', 'feeling', 'wellbeing', 'well-being', 'gratitude'],
    items: {
      meditate: 'Meditate 10 minutes every day',
      spot: 'Pick where and when to meditate',
      thanks: { text: 'Write down 300 good things', unit: 'things' },
      walk: 'Phone-free walk on Saturday',
      book: 'Read one book about the mind',
      name: 'Name the feeling',
      breaths: 'Three breaths before I answer',
      quiet: 'Spend one quiet day alone',
      breathing: 'Deep breathing 3 times a week',
      lifts: 'List 10 things that cheer me up',
    },
  },
  journal: {
    name: 'Journal',
    keys: ['journal', 'journaling', 'diary', 'reflect', 'reflection', 'self-reflection', 'looking back', 'gratitude journal'],
    items: {
      lines: 'Write three lines every day',
      notebook: 'Pick a notebook or journal app',
      months: { text: 'Do 12 monthly reviews', unit: 'reviews' },
      weekly: 'Weekly review on Sunday evening',
      reread: 'Reread three months of entries',
      honest: 'Write honestly, not well',
      resume: 'After a missed day, write again',
      scenes: 'Pick my 10 moments of the year',
      wins: 'Note one win 3 times a week',
      letter: 'Write to myself a year from now',
    },
  },
  routine: {
    name: 'Routine',
    keys: ['routine', 'habit', 'energy', 'morning routine', 'daily routine', 'evening routine', 'early rising', 'time management', 'rhythm'],
    items: {
      top3: 'List my top 3 each weekday',
      morning: 'Set a 3-step morning routine',
      days: { text: 'Do my morning routine 200 days', unit: 'days' },
      desk: 'Tidy my desk on Friday',
      evening: 'Set a wind-down routine',
      curtains: 'Open the curtains first thing',
      stack: 'Stack new habits on old ones',
      sixtysix: 'Keep one new habit for 66 days',
      daylight: 'Get daylight 3 times a week',
      timetable: 'Draw a timetable of my day',
    },
  },
};
