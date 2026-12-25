/**
 * Empathetic Approach Engine (src/utils/empathyEngine.js)
 *
 * Pure JavaScript function structured with an explicit input/output contract so
 * it can be swapped cleanly for an async Gemini API call later.
 *
 * Contract:
 *   Input:  { energy: number (1..5), mood: string, blocker: string, wins: Array, tasks?: Array }
 *   Output: { validation: string, winReminder: string, nextApproach: string }
 */

function pickRelevantWin(wins, energy, mood) {
  if (!Array.isArray(wins) || wins.length === 0) {
    return null;
  }

  const pinned = wins.find((w) => w.pinned);

  if (energy <= 2 || mood === 'Overwhelmed' || mood === 'Tired' || mood === 'Stuck') {
    const resilienceWin = wins.find((w) => w.category === 'Resilience' || w.category === 'Personal');
    if (resilienceWin) return resilienceWin;
    const withHardContext = wins.find((w) => w.hardContext && w.hardContext.trim().length > 0);
    if (withHardContext) return withHardContext;
  }

  if (pinned) return pinned;

  const sorted = [...wins].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return sorted[0];
}

function pickMatchedTask(tasks, energy) {
  if (!Array.isArray(tasks)) return null;
  const todoTasks = tasks.filter((t) => t.status === 'todo');
  if (todoTasks.length === 0) return null;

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

function buildValidation(energy, mood, blocker) {
  const trimmedBlocker = typeof blocker === 'string' ? blocker.trim() : '';

  let base = '';
  if (energy === 1) {
    base =
      'Running on an empty tank is a real physical limit, not a character flaw. Today does not need heroics—protecting your baseline is responsible planning.';
  } else if (energy === 2) {
    base =
      'Low energy makes even ordinary tasks feel heavier than usual. Acknowledging that honestly is much wiser than trying to force full-speed output.';
  } else if (energy === 3) {
    base =
      'Steady energy is quiet and underrated—you do not need a huge burst of inspiration to make honest, calm progress.';
  } else if (energy === 4) {
    base =
      'You have clear focus right now, which is a gift worth aiming carefully so you do not scatter it across low-value noise.';
  } else {
    base =
      'High flow feels great, and it is easiest to sustain when you pick one meaningful target instead of trying to clear everything at once.';
  }

  let moodLine = '';
  if (mood === 'Overwhelmed') {
    moodLine = ' When too many demands compete at once, feeling overloaded is a completely rational signal to shrink the scope.';
  } else if (mood === 'Stuck') {
    moodLine = ' Feeling stuck usually means the next step is still too vague or too large—not that you are incapable.';
  } else if (mood === 'Tired') {
    moodLine = ' Fatigue narrows bandwidth, so gentleness with pace matters more than pushing harder.';
  } else if (mood === 'Calm') {
    moodLine = ' That steadiness gives you room to choose deliberately rather than reacting.';
  } else if (mood === 'Motivated') {
    moodLine = ' Channeling that willingness into one defined lane will keep it feeling good by evening.';
  }

  const blockerLine = trimmedBlocker
    ? ` Carrying "${trimmedBlocker}" in the background takes real mental bandwidth.`
    : '';

  return `${base}${moodLine}${blockerLine}`;
}

function buildWinReminder(selectedWin, energy) {
  if (!selectedWin) {
    return 'You have not logged a win in your ledger yet—and showing up to check in honestly with yourself counts as your first grounded anchor today.';
  }

  const contextPart =
    selectedWin.hardContext && selectedWin.hardContext.trim()
      ? ` — ${selectedWin.hardContext.trim().replace(/\.$/, '')}.`
      : '.';

  if (energy <= 2) {
    return `Remember "${selectedWin.title}" (${selectedWin.date})${contextPart} You have navigated heavy days before without needing to feel 100%.`;
  }

  return `You already have real proof in your corner: "${selectedWin.title}" (${selectedWin.date})${contextPart}`;
}

function buildNextApproach(energy, mood, matchedTask) {
  if (energy <= 2) {
    if (matchedTask && matchedTask.smallestStep) {
      return `Pick just one light move—or choose deliberate rest without guilt. If you have 5 quiet minutes, try only the smallest step of "${matchedTask.title}": ${matchedTask.smallestStep} Then stop and reassess.`;
    }
    if (matchedTask) {
      return `Keep the bar gentle: either take 15 minutes of real, screen-free rest first, or touch only "${matchedTask.title}" lightly and call that enough.`;
    }
    return 'Give yourself permission for deliberate rest today: drink a glass of water, step away from open loops for 20 minutes, and let recovery be the main win.';
  }

  if (mood === 'Stuck' || mood === 'Overwhelmed') {
    if (matchedTask) {
      const step =
        matchedTask.smallestStep && matchedTask.smallestStep.trim()
          ? matchedTask.smallestStep.trim()
          : `Spend 2 minutes opening "${matchedTask.title}" and writing the first rough line.`;
      return `Use the 2-minute rule on just ONE item—"${matchedTask.title}". Ignore the rest of the queue for now and do only this tiny step: ${step}`;
    }
    return 'Clear the noise down to one single 2-minute move: write down the smallest concrete action on paper, set a 5-minute timer, and stop when it rings if you want to.';
  }

  if (energy === 3) {
    if (matchedTask) {
      const step =
        matchedTask.smallestStep && matchedTask.smallestStep.trim()
          ? ` Start with: ${matchedTask.smallestStep.trim()}`
          : '';
      return `Choose "${matchedTask.title}" as your main steady lane for one 20-minute block.${step} Leave the rest waiting calmly.`;
    }
    return 'Pick one Low or Medium task from your list, work on it for one calm 20-minute block, and wrap up before energy dips.';
  }

  // Energy 4 or 5
  if (matchedTask) {
    const step =
      matchedTask.smallestStep && matchedTask.smallestStep.trim()
        ? ` Kick off with its opening step: ${matchedTask.smallestStep.trim()}`
        : '';
    return `Aim your clarity at "${matchedTask.title}" for a dedicated 35–45 minute focus window.${step} Set a clear stopping point so you finish with energy left over.`;
  }

  return 'Protect a clean 40-minute block for your most meaningful open commitment, silence notifications, and note what you finish in the Wins Ledger afterward.';
}

export function generateEmpatheticApproach({ energy, mood = '', blocker = '', wins = [], tasks = [] }) {
  const safeEnergy = Math.min(5, Math.max(1, Number(energy) || 3));
  const selectedWin = pickRelevantWin(wins, safeEnergy, mood);
  const matchedTask = pickMatchedTask(tasks, safeEnergy);

  return {
    validation: buildValidation(safeEnergy, mood, blocker),
    winReminder: buildWinReminder(selectedWin, safeEnergy),
    nextApproach: buildNextApproach(safeEnergy, mood, matchedTask),
  };
}
