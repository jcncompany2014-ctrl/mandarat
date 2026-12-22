// Predicted actions (en): body. Shapes are in src/data/plan/groups/body.ts.
import type { BodyId, PlanGroupText } from '../../../data/plan/types';

export const TEXT: Partial<Record<BodyId, PlanGroupText>> = {
  run: {
    name: 'Running',
    keys: ['running', 'run', 'jogging', 'jog', 'marathon', 'cardio'],
    items: {
      run3: 'Run 30 minutes 3 times a week',
      shoes: 'Get shoes that fit my feet',
      km: { text: 'Run 300 km this year', unit: 'km' },
      long: 'Long run on Saturday morning',
      race10: 'Sign up for a 10K race',
      easy: 'Run at a pace I can talk at',
      races: { text: 'Enter 3 races', unit: 'races' },
      half: 'Finish a half marathon',
      warm: 'Loosen ankles and calves daily',
      form: 'Check my form on video',
    },
  },
};
