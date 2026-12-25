/**
 * Empathetic Approach Engine (src/utils/empathyEngine.js)
 *
 * Pure JavaScript function generating grounded, context-aware pacing guidance
 * from energy (1..5), mood, typed blocker keywords, time of day, past wins, and open tasks.
 */

const BLOCKER_THEMES = [
  {
    key: 'sleep',
    re: /\b(sleep|tired|exhaust|fatigue|insomnia|nap|drained|burnout)\b/i,
    validation: 'Running low on sleep changes how heavy every small decision feels—your brain is asking for pacing, not pressure.',
    advice: 'Lower the bar to one light win or take a deliberate 20-minute rest first.',
  },
  {
    key: 'overload',
    re: /\b(tabs|too many|everything|overload|overwhelm|swamp|pile|backlog|busy|chaos)\b/i,
    validation: 'When ten loops compete at once, mental friction spikes before you even begin.',
    advice: 'Close or hide everything else for 15 minutes and give only one item a fair shot.',
  },
  {
    key: 'clarity',
    re: /\b(unclear|vague|don'?t know|unsure|confused|where to start|blank|stuck)\b/i,
    validation: 'Hesitation almost always comes from an oversized or vague first step—not lack of ability.',
    advice: 'Shrink the next move to a messy 2-minute draft or outline just to break inertia.',
  },
  {
    key: 'anxiety',
    re: /\b(anxious|anxiety|stress|worried|nervous|tense|dread|scared|perfection)\b/i,
    validation: 'Tension makes starting feel high-stakes, even when a rough draft is all today needs.',
    advice: 'Aim for an intentionally imperfect first 5 minutes—you only need movement, not polish.',
  },
  {
    key: 'comms',
    re: /\b(email|reply|message|client|meeting|call|slack|text)\b/i,
    validation: 'Unanswered messages quietly drain background attention until they are out of your head.',
    advice: 'Send one short, honest reply first so you reclaim that headspace right away.',
  },
];

function detectBlockerTheme(blocker) {
  if (!blocker || typeof blocker !== 'string') return null;
  const trimmed = blocker.trim();
  if (!trimmed) return null;
  return BLOCKER_THEMES.find((theme) => theme.re.test(trimmed)) || null;
}

function getTimePhase() {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

function pickRelevantWin(wins, energy, mood, offsetSeed = 0) {
  if (!Array.isArray(wins) || wins.length === 0) {
    return null;
  }

  if (energy <= 2 || mood === 'Overwhelmed' || mood === 'Tired' || mood === 'Stuck') {
    const resilienceWins = wins.filter(
      (w) => w.category === 'Resilience' || w.category === 'Personal' || (w.hardContext && w.hardContext.trim())
    );
    if (resilienceWins.length > 0) {
      return resilienceWins[offsetSeed % resilienceWins.length];
    }
  }

  const pinned = wins.find((w) => w.pinned);
  if (pinned && offsetSeed % 2 === 0) return pinned;

  const sorted = [...wins].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return sorted[offsetSeed % sorted.length];
}

function pickMatchedTask(tasks, energy, blocker = '') {
  if (!Array.isArray(tasks)) return null;
  const todoTasks = tasks.filter((t) => t.status === 'todo');
  if (todoTasks.length === 0) return null;

  // Prefer keyword match with blocker if user described something specific
  const cleanBlocker = typeof blocker === 'string' ? blocker.trim().toLowerCase() : '';
  if (cleanBlocker.length >= 3) {
    const words = cleanBlocker.split(/\s+/).filter((w) => w.length >= 4);
    const keywordMatch = todoTasks.find((t) => {
      const hay = `${t.title} ${t.category} ${t.smallestStep || ''}`.toLowerCase();
      return words.some((word) => hay.includes(word));
    });
    if (keywordMatch) return keywordMatch;
  }

  if (energy <= 2) {
    return todoTasks.find((t) => t.energyNeeded === 'Low') || null;
  }
  if (energy === 3) {
    return (
      todoTasks.find((t) => t.energyNeeded === 'Medium') ||
      todoTasks.find((t) => t.energyNeeded === 'Low') ||
      null
    );
  }
  return (
    todoTasks.find((t) => t.energyNeeded === 'High') ||
    todoTasks.find((t) => t.energyNeeded === 'Medium') ||
    todoTasks[0]
  );
}

function buildValidation(energy, mood, blocker, theme, phase) {
  const trimmedBlocker = typeof blocker === 'string' ? blocker.trim() : '';

  const energyOpeners = {
    1: [
      'Running on an empty tank is a physical limit, not a failure. Protecting your baseline today is smart planning.',
      'Depleted days ask for gentleness, not grit. Doing almost nothing—on purpose—is a valid choice.',
    ],
    2: [
      'Low energy makes ordinary tasks feel twice as steep. Honoring that honestly keeps you from burning tomorrow out too.',
      'You do not have to force peak speed on a low-battery day; steady small steps count plenty.',
    ],
    3: [
      'Steady energy is underrated—calm consistency beats bursts of urgency every time.',
      'You have enough room for one or two honest blocks without rushing.',
    ],
    4: [
      'Clear focus is a real asset right now—aim it at one meaningful lane before noise pulls it away.',
      'You have strong clarity; protecting it on one priority will feel great later.',
    ],
    5: [
      'High flow feels effortless when channeled into one worthwhile target instead of ten tiny errands.',
      'Strong momentum is here—pick the one thing that moves the needle and enjoy the clean runway.',
    ],
  };

  const options = energyOpeners[energy] || energyOpeners[3];
  const base = options[new Date().getMinutes() % options.length];

  let moodLine = '';
  if (mood === 'Overwhelmed') {
    moodLine = ' Shrinking scope right now is a wise response to overload.';
  } else if (mood === 'Stuck') {
    moodLine = ' Feeling stuck usually just means the next move is still too big.';
  } else if (mood === 'Tired') {
    moodLine =
      phase === 'evening'
        ? ' This late in the day, fatigue means it is almost time to close out gently.'
        : ' Fatigue narrows attention, so kindness with pace matters most.';
  } else if (mood === 'Calm') {
    moodLine = ' That steadiness lets you choose deliberately rather than reacting.';
  } else if (mood === 'Motivated') {
    moodLine = ' Channeling that spark into one defined block keeps it sustainable.';
  }

  if (theme) {
    return `${theme.validation}${moodLine}`;
  }

  const blockerLine = trimmedBlocker
    ? ` Carrying "${trimmedBlocker}" in the background takes real headspace.`
    : '';

  return `${base}${moodLine}${blockerLine}`;
}

function buildWinReminder(selectedWin, energy) {
  if (!selectedWin) {
    return 'Showing up to check in honestly with yourself counts as your first grounded anchor today.';
  }

  const contextPart =
    selectedWin.hardContext && selectedWin.hardContext.trim()
      ? ` — ${selectedWin.hardContext.trim().replace(/\.$/, '')}.`
      : '.';

  if (energy <= 2) {
    return `Remember "${selectedWin.title}" (${selectedWin.date})${contextPart} You have handled heavy days without needing to feel 100%.`;
  }

  return `Proof in your corner: "${selectedWin.title}" (${selectedWin.date})${contextPart}`;
}

function buildNextApproach(energy, mood, matchedTask, theme, phase) {
  if (energy <= 2) {
    if (matchedTask && matchedTask.smallestStep) {
      return `Do just 5 quiet minutes on the smallest step of "${matchedTask.title}": ${matchedTask.smallestStep} Then pause guilt-free.`;
    }
    if (matchedTask) {
      return `Keep the bar light: touch "${matchedTask.title}" for 5 minutes—or choose deliberate rest first.`;
    }
    return phase === 'evening'
      ? 'Close out tonight early: step away from screens, drink water, and count rest as progress.'
      : 'Take 15 minutes of screen-free rest before asking anything else of yourself.';
  }

  if (theme && matchedTask) {
    const step = matchedTask.smallestStep ? ` (${matchedTask.smallestStep})` : '';
    return `${theme.advice} Start with "${matchedTask.title}"${step}.`;
  }

  if (mood === 'Stuck' || mood === 'Overwhelmed') {
    if (matchedTask) {
      const step = matchedTask.smallestStep?.trim()
        ? matchedTask.smallestStep.trim()
        : `Open "${matchedTask.title}" and write the first messy line.`;
      return `Pick just ONE item—"${matchedTask.title}"—and try a 5-minute start: ${step}`;
    }
    return 'Pick one single 2-minute action on paper, set a short timer, and stop when it rings if you want.';
  }

  if (energy === 3) {
    if (matchedTask) {
      const step = matchedTask.smallestStep?.trim()
        ? ` Start with: ${matchedTask.smallestStep.trim()}`
        : '';
      return `Run a calm 15-minute block on "${matchedTask.title}".${step} Let everything else wait.`;
    }
    return 'Choose one steady task for a single 15-minute block and wrap up calmly.';
  }

  // Energy 4 or 5
  if (matchedTask) {
    const step = matchedTask.smallestStep?.trim()
      ? ` Kick off with: ${matchedTask.smallestStep.trim()}`
      : '';
    return `Give "${matchedTask.title}" one focused 25-minute block.${step}`;
  }

  return 'Protect a clean 25-minute window on your top priority, then log it in your Wins Ledger.';
}

export function generateEmpatheticApproach({ energy, mood = '', blocker = '', wins = [], tasks = [] }) {
  const safeEnergy = Math.min(5, Math.max(1, Number(energy) || 3));
  const phase = getTimePhase();
  const theme = detectBlockerTheme(blocker);
  const selectedWin = pickRelevantWin(wins, safeEnergy, mood, new Date().getMinutes());
  const matchedTask = pickMatchedTask(tasks, safeEnergy, blocker);

  return {
    validation: buildValidation(safeEnergy, mood, blocker, theme, phase),
    winReminder: buildWinReminder(selectedWin, safeEnergy),
    nextApproach: buildNextApproach(safeEnergy, mood, matchedTask, theme, phase),
  };
}
