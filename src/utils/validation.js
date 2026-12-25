import {
  WIN_CATEGORIES,
  TASK_CATEGORIES,
  ENERGY_LEVELS,
  MOOD_OPTIONS,
  LIFE_PLAN_AREAS,
  LIFE_PLAN_HORIZONS,
  LIFE_PLAN_OWNERS,
  getTodayDateString,
} from '../data/seedData.js';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  INVITE_CODE_PATTERN: /^[A-Z0-9]{6,12}$/,
  ISO_DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  WIN_TITLE_MAX: 160,
  WIN_CONTEXT_MAX: 600,
  WIN_PROOF_MAX: 400,
  TASK_TITLE_MAX: 160,
  TASK_STEP_MAX: 300,
  CHECKIN_TIMESTAMP_MAX: 40,
  CHECKIN_BLOCKER_MAX: 400,
  CHECKIN_RESPONSE_PART_MAX: 1200,
  SPACE_NAME_MAX: 80,
  MEMBER_NAME_MAX: 40,
  PLAN_TITLE_MAX: 160,
  PLAN_WHY_MAX: 600,
  PLAN_STEP_MAX: 300,
  PLAN_NOTE_MAX: 500,
};

function clampString(val, maxLen) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function normalizeIsoDate(dateStr) {
  const candidate = String(dateStr ?? '').trim();
  if (FIELD_LIMITS.ISO_DATE_PATTERN.test(candidate)) {
    return candidate;
  }
  return getTodayDateString();
}

export function sanitizeId(rawId, fallbackPrefix = 'item') {
  const candidate = String(rawId ?? '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, FIELD_LIMITS.ID_MAX);
  if (candidate && FIELD_LIMITS.ID_PATTERN.test(candidate)) {
    return candidate;
  }
  return `${fallbackPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function prepareWinPayload(raw, ownerId) {
  const title = clampString(raw?.title, FIELD_LIMITS.WIN_TITLE_MAX);
  if (!title) {
    throw new Error('Win title is required.');
  }
  return {
    ownerId,
    title,
    category: WIN_CATEGORIES.includes(raw?.category) ? raw.category : 'Personal',
    date: normalizeIsoDate(raw?.date),
    hardContext: clampString(raw?.hardContext, FIELD_LIMITS.WIN_CONTEXT_MAX),
    proofNote: clampString(raw?.proofNote, FIELD_LIMITS.WIN_PROOF_MAX),
    pinned: Boolean(raw?.pinned),
  };
}

export function prepareTaskPayload(raw, ownerId) {
  const title = clampString(raw?.title, FIELD_LIMITS.TASK_TITLE_MAX);
  if (!title) {
    throw new Error('Task title is required.');
  }
  const validStatuses = ['todo', 'done', 'deferred'];
  return {
    ownerId,
    title,
    category: TASK_CATEGORIES.includes(raw?.category) ? raw.category : 'Build',
    energyNeeded: ENERGY_LEVELS.includes(raw?.energyNeeded) ? raw.energyNeeded : 'Medium',
    smallestStep: clampString(raw?.smallestStep, FIELD_LIMITS.TASK_STEP_MAX),
    status: validStatuses.includes(raw?.status) ? raw.status : 'todo',
    createdDate: normalizeIsoDate(raw?.createdDate || raw?.createdAt),
  };
}

export function prepareCheckInPayload(raw, ownerId) {
  const energyNum = Number(raw?.energy);
  const energy = Number.isFinite(energyNum) ? Math.min(5, Math.max(1, Math.round(energyNum))) : 3;
  const mood = MOOD_OPTIONS.includes(raw?.mood) ? raw.mood : '';
  const timestamp = clampString(raw?.timestamp || new Date().toISOString(), FIELD_LIMITS.CHECKIN_TIMESTAMP_MAX) || new Date().toISOString();

  return {
    ownerId,
    timestamp,
    energy,
    mood,
    blocker: clampString(raw?.blocker, FIELD_LIMITS.CHECKIN_BLOCKER_MAX),
    response: {
      validation: clampString(raw?.response?.validation, FIELD_LIMITS.CHECKIN_RESPONSE_PART_MAX),
      winReminder: clampString(raw?.response?.winReminder, FIELD_LIMITS.CHECKIN_RESPONSE_PART_MAX),
      nextApproach: clampString(raw?.response?.nextApproach, FIELD_LIMITS.CHECKIN_RESPONSE_PART_MAX),
    },
  };
}

export function prepareLifePlanPayload(raw, spaceId, createdBy) {
  const title = clampString(raw?.title, FIELD_LIMITS.PLAN_TITLE_MAX);
  if (!title) {
    throw new Error('Plan title is required.');
  }
  const validStatuses = ['exploring', 'active', 'achieved'];
  return {
    spaceId,
    createdBy,
    title,
    area: LIFE_PLAN_AREAS.includes(raw?.area) ? raw.area : 'Home & Living',
    horizon: LIFE_PLAN_HORIZONS.includes(raw?.horizon) ? raw.horizon : 'This Season',
    whyItMatters: clampString(raw?.whyItMatters, FIELD_LIMITS.PLAN_WHY_MAX),
    nextStep: clampString(raw?.nextStep, FIELD_LIMITS.PLAN_STEP_MAX),
    ownerLabel: LIFE_PLAN_OWNERS.includes(raw?.ownerLabel) ? raw.ownerLabel : 'Together',
    status: validStatuses.includes(raw?.status) ? raw.status : 'exploring',
    partnerNote: clampString(raw?.partnerNote, FIELD_LIMITS.PLAN_NOTE_MAX),
  };
}
