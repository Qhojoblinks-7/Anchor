export const WIN_CATEGORIES = ['Shipped', 'Learning', 'Resilience', 'Personal'];

export const TASK_CATEGORIES = ['Build', 'Study', 'Client', 'Life'];

export const ENERGY_LEVELS = ['Low', 'Medium', 'High'];

export const MOOD_OPTIONS = ['Overwhelmed', 'Stuck', 'Calm', 'Motivated', 'Tired'];

export const LIFE_PLAN_AREAS = [
  'Home & Living',
  'Finances',
  'Travel & Rest',
  'Health & Rhythm',
  'Family & Future',
];

export const LIFE_PLAN_HORIZONS = [
  'This Month',
  'This Season',
  'This Year',
  'Long-Term',
];

export const LIFE_PLAN_OWNERS = ['Together', 'Me', 'Partner'];

export const ENERGY_SCALE = [
  { value: 1, label: 'Depleted', hint: 'Protect energy; rest or 1 tiny step' },
  { value: 2, label: 'Low', hint: 'Gentle pace; keep expectations light' },
  { value: 3, label: 'Steady', hint: 'Room for 1–2 grounded blocks' },
  { value: 4, label: 'Focused', hint: 'Clear bandwidth for deeper work' },
  { value: 5, label: 'High Flow', hint: 'Strong momentum; tackle high-leverage work' },
];

export const SEED_DATA = {
  wins: [
    {
      id: 'win_1',
      title: 'Shipped my portfolio dashboard',
      category: 'Shipped',
      date: '2026-12-20',
      hardContext: 'Finished it despite low energy and juggling other commitments.',
      proofNote: 'Deployed live without waiting for everything to feel perfect.',
      pinned: true,
    },
    {
      id: 'win_2',
      title: 'Mapped out async retry patterns in plain notes',
      category: 'Learning',
      date: '2026-12-17',
      hardContext: 'Kept getting lost in dense docs, so I slowed down and drew one small flow by hand.',
      proofNote: 'Saved as a 1-page reference for future projects.',
      pinned: false,
    },
    {
      id: 'win_3',
      title: 'Said no to an extra weekend deliverable',
      category: 'Resilience',
      date: '2026-12-14',
      hardContext: 'Felt guilty at first, but protected sleep and prevented a Monday crash.',
      proofNote: 'Proposed a calm Tuesday handoff instead—accepted with zero pushback.',
      pinned: false,
    },
    {
      id: 'win_4',
      title: 'Took a 25-minute walk without my phone',
      category: 'Personal',
      date: '2026-12-22',
      hardContext: 'Brain felt foggy after back-to-back calls and I almost forced another hour at the desk.',
      proofNote: 'Came back clearer and finished dinner prep calmly.',
      pinned: false,
    },
  ],
  tasks: [
    {
      id: 'task_1',
      title: 'Refactor API error handling',
      category: 'Build',
      energyNeeded: 'Medium',
      smallestStep: 'Open the file and write down 2 error cases.',
      status: 'todo',
      createdAt: '2026-12-24',
    },
    {
      id: 'task_2',
      title: 'Reply to Maya with revised timeline',
      category: 'Client',
      energyNeeded: 'Low',
      smallestStep: 'Draft 3 honest sentences confirming Thursday delivery.',
      status: 'todo',
      createdAt: '2026-12-24',
    },
    {
      id: 'task_3',
      title: 'Clear desktop screenshots and archive old folders',
      category: 'Life',
      energyNeeded: 'Low',
      smallestStep: 'Move just the last 5 screenshots into an Archive folder.',
      status: 'todo',
      createdAt: '2026-12-23',
    },
    {
      id: 'task_4',
      title: 'Summarize React state synchronization notes',
      category: 'Study',
      energyNeeded: 'Medium',
      smallestStep: 'Write 3 bullet takeaways from yesterday’s reading.',
      status: 'todo',
      createdAt: '2026-12-22',
    },
    {
      id: 'task_5',
      title: 'Design database backup & restore workflow',
      category: 'Build',
      energyNeeded: 'High',
      smallestStep: 'Sketch the 4 lifecycle steps on a blank scratchpad.',
      status: 'todo',
      createdAt: '2026-12-21',
    },
    {
      id: 'task_6',
      title: 'Prepare Q1 client onboarding walkthrough',
      category: 'Client',
      energyNeeded: 'High',
      smallestStep: 'List the 3 questions a new client always asks in week one.',
      status: 'todo',
      createdAt: '2026-12-20',
    },
  ],
  checkIns: [
    {
      id: 'ci_1',
      timestamp: '2026-12-24T09:15:00.000Z',
      energy: 3,
      mood: 'Calm',
      blocker: 'Too many tabs open before picking one starting point',
      response: {
        validation:
          'Starting with steady energy and a crowded workspace is very normal. Having a lot open does not mean you are behind—it just means your attention has not had one clear lane yet.',
        winReminder:
          'Look at "Shipped my portfolio dashboard" (2026-12-20): you finished it despite low energy and juggling other commitments.',
        nextApproach:
          'Close everything except one tab and spend 15 calm minutes on the smallest step of "Refactor API error handling": open the file and write down 2 error cases.',
      },
    },
  ],
  sharedPlans: [
    {
      id: 'plan_1',
      title: 'Set a Sunday evening 20-minute week check-in rhythm',
      area: 'Health & Rhythm',
      horizon: 'This Month',
      whyItMatters: 'So logistics do not spill into weekday nights when we are both tired.',
      nextStep: 'Pick a calm recurring time over tea and list our 3 shared priorities for the week.',
      ownerLabel: 'Together',
      status: 'active',
      partnerNote: 'Keep it light—no spreadsheets, just calendar alignment and rest plans.',
    },
    {
      id: 'plan_2',
      title: 'Build a dedicated autumn travel & rest fund',
      area: 'Finances',
      horizon: 'This Year',
      whyItMatters: 'Taking real time off feels easier when the trip is funded calmly ahead of time.',
      nextStep: 'Agree on a comfortable monthly transfer amount together.',
      ownerLabel: 'Together',
      status: 'exploring',
      partnerNote: 'Thinking somewhere quiet with hiking trails and zero early alarms.',
    },
  ],
};

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
