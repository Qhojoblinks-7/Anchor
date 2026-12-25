import {
  SEED_DATA,
  WIN_CATEGORIES,
  TASK_CATEGORIES,
  ENERGY_LEVELS,
  LIFE_PLAN_AREAS,
  LIFE_PLAN_HORIZONS,
  LIFE_PLAN_OWNERS,
} from '../data/seedData.js';

export const STORAGE_KEY = 'anchor_app_state_v1';

function cloneSeedData() {
  return JSON.parse(JSON.stringify(SEED_DATA));
}

function sanitizeWin(item, idx) {
  if (!item || typeof item !== 'object' || typeof item.title !== 'string' || !item.title.trim()) {
    return null;
  }
  return {
    id: typeof item.id === 'string' && item.id ? item.id : `win_restored_${idx}_${Date.now()}`,
    title: item.title.trim(),
    category: WIN_CATEGORIES.includes(item.category) ? item.category : 'Personal',
    date: typeof item.date === 'string' && item.date ? item.date : '2026-12-24',
    hardContext: typeof item.hardContext === 'string' ? item.hardContext : '',
    proofNote: typeof item.proofNote === 'string' ? item.proofNote : '',
    pinned: Boolean(item.pinned),
  };
}

function sanitizeTask(item, idx) {
  if (!item || typeof item !== 'object' || typeof item.title !== 'string' || !item.title.trim()) {
    return null;
  }
  const validStatuses = ['todo', 'done', 'deferred'];
  return {
    id: typeof item.id === 'string' && item.id ? item.id : `task_restored_${idx}_${Date.now()}`,
    title: item.title.trim(),
    category: TASK_CATEGORIES.includes(item.category) ? item.category : 'Build',
    energyNeeded: ENERGY_LEVELS.includes(item.energyNeeded) ? item.energyNeeded : 'Medium',
    smallestStep: typeof item.smallestStep === 'string' ? item.smallestStep : '',
    status: validStatuses.includes(item.status) ? item.status : 'todo',
    createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : '2026-12-24',
  };
}

function sanitizeCheckIn(item, idx) {
  if (!item || typeof item !== 'object' || !item.response || typeof item.response !== 'object') {
    return null;
  }
  const energyNum = Number(item.energy);
  const clampedEnergy = Number.isFinite(energyNum) ? Math.min(5, Math.max(1, Math.round(energyNum))) : 3;
  return {
    id: typeof item.id === 'string' && item.id ? item.id : `ci_restored_${idx}_${Date.now()}`,
    timestamp: typeof item.timestamp === 'string' && item.timestamp ? item.timestamp : new Date().toISOString(),
    energy: clampedEnergy,
    mood: typeof item.mood === 'string' ? item.mood : '',
    blocker: typeof item.blocker === 'string' ? item.blocker : '',
    response: {
      validation: String(item.response.validation || ''),
      winReminder: String(item.response.winReminder || ''),
      nextApproach: String(item.response.nextApproach || ''),
    },
  };
}

function sanitizeSharedPlan(item, idx) {
  if (!item || typeof item !== 'object' || typeof item.title !== 'string' || !item.title.trim()) {
    return null;
  }
  const validStatuses = ['exploring', 'active', 'achieved'];
  return {
    id: typeof item.id === 'string' && item.id ? item.id : `plan_restored_${idx}_${Date.now()}`,
    title: item.title.trim(),
    area: LIFE_PLAN_AREAS.includes(item.area) ? item.area : 'Home & Living',
    horizon: LIFE_PLAN_HORIZONS.includes(item.horizon) ? item.horizon : 'This Season',
    whyItMatters: typeof item.whyItMatters === 'string' ? item.whyItMatters : '',
    nextStep: typeof item.nextStep === 'string' ? item.nextStep : '',
    ownerLabel: LIFE_PLAN_OWNERS.includes(item.ownerLabel) ? item.ownerLabel : 'Together',
    status: validStatuses.includes(item.status) ? item.status : 'exploring',
    partnerNote: typeof item.partnerNote === 'string' ? item.partnerNote : '',
  };
}

export function validateAndNormalizeState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const hasAnyValidCollection =
    Array.isArray(raw.wins) ||
    Array.isArray(raw.tasks) ||
    Array.isArray(raw.checkIns) ||
    Array.isArray(raw.sharedPlans);

  if (!hasAnyValidCollection) {
    return null;
  }

  const wins = Array.isArray(raw.wins) ? raw.wins.map(sanitizeWin).filter(Boolean) : [];
  const tasks = Array.isArray(raw.tasks) ? raw.tasks.map(sanitizeTask).filter(Boolean) : [];
  const checkIns = Array.isArray(raw.checkIns) ? raw.checkIns.map(sanitizeCheckIn).filter(Boolean) : [];
  const sharedPlans = Array.isArray(raw.sharedPlans)
    ? raw.sharedPlans.map(sanitizeSharedPlan).filter(Boolean)
    : JSON.parse(JSON.stringify(SEED_DATA.sharedPlans));

  return { wins, tasks, checkIns, sharedPlans };
}

export function loadAppState() {
  try {
    const rawText = window.localStorage.getItem(STORAGE_KEY);
    if (!rawText) {
      const initial = cloneSeedData();
      saveAppState(initial);
      return initial;
    }

    const parsed = JSON.parse(rawText);
    const normalized = validateAndNormalizeState(parsed);
    if (!normalized) {
      const fallback = cloneSeedData();
      saveAppState(fallback);
      return fallback;
    }

    return normalized;
  } catch {
    const fallback = cloneSeedData();
    saveAppState(fallback);
    return fallback;
  }
}

export function saveAppState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function resetToDemoData() {
  const fresh = cloneSeedData();
  saveAppState(fresh);
  return fresh;
}
