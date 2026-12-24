// Goal pack keywords (English): when the goal text has one of these, the pack’s eight areas are predicted (src/lib/plan.ts).
// English keywords match whole words (a trailing s or es is allowed).
// A key that starts with "~" is a weak key: a word that rides along on any goal ("healthy family", "happy retirement",
// "study Spanish"). It picks this pack only when nothing else matches; any other matching key wins.
import type { PackId, PlanPackText } from '../../../data/plan/types';

export const PACK_TEXT: Record<PackId, PlanPackText> = {
  marathon: { keys: ['marathon', 'half marathon', '10k', '5k', 'run', 'running', 'race', 'triathlon', 'trail'] },
  diet: { keys: ['lose weight', 'weight loss', 'body weight', 'diet', 'body fat', 'pounds', 'lbs', 'kg', 'slim', 'pregnancy weight', 'baby weight'] },
  fitness: { keys: ['muscle', 'fitness', 'fit', 'gym', 'workout', 'exercise', 'strength', 'bench press', 'squat', 'pull-up', 'swim', '~health', '~healthy', 'pilates', 'yoga', 'shape', '~healthier', 'fitter', '~stronger', 'six-pack'] },
  exam: { keys: ['exam', 'test', 'pass', 'certificate', 'certification', 'license', 'degree', '~college', '~university', 'gpa', 'grade', 'toefl', 'ielts', 'sat', 'bar exam', '~graduate', '~score', '~study', '~studying', 'grad school', 'graduate school', 'med school', 'law school', 'admission', 'get accepted', 'mcat', 'lsat', 'gre', 'gmat', 'finals'] },
  language: { keys: ['english', 'spanish', 'french', 'german', 'japanese', 'korean', 'chinese', 'mandarin', 'language', 'fluent', '~conversation', '~speak'] },
  jobchange: { keys: ['new job', 'get a job', 'find a job', 'dream job', 'job hunt', 'job search', 'hired', 'career change', 'job offer', 'offer', 'internship', 'interview', 'switch careers', 'land a job', 'land my first job', 'get my first job', 'find my first job'] },
  growth: { keys: ['promotion', 'promoted', 'salary', 'career', 'senior', 'manager', 'expert', '~skills', 'team lead', 'leadership', 'leader', 'a raise', 'pay raise', '% raise', 'big raise', 'that raise', 'the raise', 'my raise'] },
  saving: { keys: ['save', 'saving', 'savings', 'money', 'debt', 'loan', 'mortgage', 'buy a home', 'down payment', 'invest', 'investing', 'net worth', 'financial freedom', 'emergency fund', 'budget', 'stocks', 'stock market', 'real estate', 'pay off', 'buy a house', 'buy my first house', 'buy our first house', 'own a house', 'first house', 'dream house', 'buy a bigger house', 'for a house', 'credit score'] },
  reading: { keys: ['read', 'reading', 'book', 'books'] },
  writer: { keys: ['write a book', 'write', 'writing', 'publish', 'author', 'blog', 'novel', 'newsletter', 'essay'] },
  startup: { keys: ['startup', 'business', 'side hustle', 'side project', 'revenue', 'launch', 'own shop', 'open a shop', 'online store', 'freelance', 'freelancer', 'own business', 'side income', 'extra income'] },
  // Goals with no child yet (a wedding, a pregnancy, "have a baby") and goals about my own parents ("be a better son") stay here: they are written longer than the parenting keys so they win.
  family: { keys: ['family', 'marriage', 'married', 'wedding', 'husband', 'wife', 'partner', 'pregnancy', 'pregnant', 'parent', 'dad', 'mom', 'father', 'mother', 'have a baby', 'having a baby', 'trying for a baby', 'healthy baby', 'have kids', 'have a kid', 'have a child', 'have children', 'having kids', 'having children', 'better son', 'good son', 'better daughter', 'good daughter'] },
  wellness: { keys: ['mind', '~happy', '~happiness', 'burnout', 'calm', 'rest', 'mental health', 'stress', 'anxiety', '~peace', 'meditate', 'meditation', 'self-care', 'depression', 'self-love', 'love myself', 'heal', 'healing', 'therapy', 'mindful', 'mindfulness', 'digital detox', 'recover', 'recovery', 'be content', 'feel content', 'contentment'] },
  travel: { keys: ['travel', 'trip', 'abroad', 'around the world', 'backpack', 'backpacking', 'pilgrimage', 'camino', 'countries', 'camping'] },
  balance: { keys: ['balance', 'balanced', 'work-life'] },
  abroad: { keys: ['study abroad', 'move abroad', 'work abroad', 'live abroad', 'working holiday', 'exchange student', 'exchange program', 'emigrate', 'immigrate'] },
  skill: { keys: ['learn to code', 'coding', 'programming', 'python', 'javascript', 'web development', 'app development', 'data science', 'data analysis', 'machine learning', 'video editing', 'ux design', 'graphic design', 'software engineer', 'developer'] },
  athlete: { keys: ['athlete', 'go pro', 'championship', 'champion', 'gold medal', 'medal', 'audition', 'debut', 'tournament', 'get drafted', 'olympics', 'national team', 'pro gamer', 'make the team', 'varsity'] },
  thesis: { keys: ['thesis', 'dissertation', 'phd', 'doctorate', 'research paper', 'research project', 'my research', 'publish a paper'] },
  campus: { keys: ['college life', 'campus', 'freshman', 'sophomore', 'school year', 'student life', 'semester', 'most of college', 'college experience', 'college years', 'enjoy college'] },
  retire: { keys: ['retire', 'retirement', 'retiring', 'retired', 'second act', 'pension', 'empty nest'] },
  living: { keys: ['minimalist', 'minimalism', 'declutter', 'simplify', 'simple living', 'tidy', 'get organized', 'organize my home', 'live alone', 'move out', 'home life', 'move house', 'relocate'] },
  hobby: { keys: ['hobby', 'hobbies', 'piano', 'guitar', 'drums', 'violin', 'ukulele', 'instrument', 'draw', 'drawing', 'paint', 'painting', 'watercolor', 'dance', 'dancing', 'ballet', 'cooking', 'learn to cook', 'bake', 'baking', 'photography', 'golf', 'tennis', 'climbing', 'surf', 'surfing', 'knit', 'knitting', 'calligraphy', 'sing', 'singing', 'pottery', 'fishing', 'chess', 'album', 'song'] },
  quit: { keys: ['quit smoking', 'stop smoking', 'quit drinking', 'stop drinking', 'drink less', 'sober', 'quit vaping', 'stop vaping', 'give up alcohol', 'cut back on drinking', 'cut down on drinking', '~alcohol', '~smoking', '~vaping', '~cigarette'] },
  creator: { keys: ['youtube', 'subscriber', 'channel', 'content', 'follower', 'podcast', 'tiktok', 'instagram', 'streamer', 'creator', 'youtuber', 'influencer', 'twitch'] },
  social: { keys: ['make friends', 'new friends', 'more friends', 'better friend', '~friend', '~friendship', 'social life', 'dating', 'find love', 'meet new people', 'meet someone', 'find a partner', 'get a girlfriend', 'find a girlfriend', 'get a boyfriend', 'find a boyfriend', '~volunteer', '~volunteering'] },
  // Raising a child. A bare "dad" or "mom" may be my own parent, so those stay in family; only wording that is clearly about being one ("better dad") is here.
  parenting: { keys: ['parenting', 'kid', 'child', 'children', 'baby', 'son', 'daughter', 'happy kid', 'toddler', 'newborn', 'fatherhood', 'motherhood', 'new dad', 'new mom', 'new parent', 'better dad', 'good dad', 'great dad', 'best dad', 'patient dad', 'present dad', 'fun dad', 'loving dad', 'better mom', 'good mom', 'great mom', 'best mom', 'patient mom', 'present mom', 'fun mom', 'loving mom', 'better father', 'good father', 'great father', 'best father', 'patient father', 'present father', 'fun father', 'loving father', 'better mother', 'good mother', 'great mother', 'best mother', 'patient mother', 'present mother', 'fun mother', 'loving mother', 'better parent', 'good parent', 'great parent', 'best parent', 'patient parent', 'present parent', 'fun parent', 'loving parent'] },
};
