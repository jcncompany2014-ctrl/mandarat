// Goal pack keywords (English): when the goal text has one of these, the pack’s eight areas are predicted (src/lib/plan.ts).
// English keywords match whole words (a trailing s or es is allowed).
import type { PackId, PlanPackText } from '../../../data/plan/types';

export const PACK_TEXT: Record<PackId, PlanPackText> = {
  marathon: { keys: ['marathon', 'half marathon', '10k', '5k', 'run', 'running', 'race', 'triathlon', 'trail'] },
  diet: { keys: ['lose weight', 'weight loss', 'body weight', 'diet', 'body fat', 'pounds', 'lbs', 'kg', 'slim'] },
  fitness: { keys: ['muscle', 'fitness', 'fit', 'gym', 'workout', 'exercise', 'strength', 'bench press', 'squat', 'pull-up', 'swim', 'health', 'healthy', 'pilates', 'yoga', 'shape', 'quit smoking', 'stop smoking', 'drink less', 'sober'] },
  exam: { keys: ['exam', 'test', 'pass', 'certificate', 'certification', 'license', 'degree', 'college', 'university', 'gpa', 'grade', 'toefl', 'ielts', 'sat', 'bar exam', 'graduate', 'score', 'study', 'studying'] },
  language: { keys: ['english', 'spanish', 'french', 'german', 'japanese', 'korean', 'chinese', 'mandarin', 'language', 'fluent', 'conversation', 'speak'] },
  jobchange: { keys: ['new job', 'get a job', 'find a job', 'dream job', 'job hunt', 'job search', 'hired', 'career change', 'job offer', 'offer', 'internship', 'interview', 'switch careers'] },
  growth: { keys: ['promotion', 'promoted', 'raise', 'salary', 'career', 'senior', 'manager', 'lead', 'expert', 'skills'] },
  saving: { keys: ['save', 'saving', 'savings', 'money', 'debt', 'loan', 'mortgage', 'house', 'buy a home', 'down payment', 'invest', 'investing', 'net worth', 'financial freedom', 'emergency fund', 'budget'] },
  reading: { keys: ['read', 'reading', 'book', 'books'] },
  writer: { keys: ['write a book', 'write', 'writing', 'publish', 'author', 'blog', 'youtube', 'subscriber', 'novel', 'newsletter', 'channel', 'content', 'follower', 'podcast', 'essay'] },
  startup: { keys: ['startup', 'business', 'side hustle', 'side project', 'revenue', 'launch', 'own shop', 'open a shop', 'online store', 'freelance', 'freelancer', 'own business'] },
  family: { keys: ['family', 'marriage', 'married', 'wedding', 'parenting', 'kid', 'child', 'children', 'parent', 'husband', 'wife', 'partner', 'baby', 'dad', 'mom', 'father', 'mother', 'son', 'daughter'] },
  wellness: { keys: ['mind', 'happy', 'happiness', 'burnout', 'calm', 'rest', 'mental health', 'stress', 'anxiety', 'peace', 'meditate', 'meditation', 'self-care'] },
  travel: { keys: ['travel', 'trip', 'abroad', 'around the world', 'backpack', 'backpacking', 'pilgrimage', 'camino', 'countries', 'camping'] },
  balance: { keys: ['balance', 'balanced', 'work-life'] },
};
