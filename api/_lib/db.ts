import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface UserRecord {
  id: string;
  email: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  activeSpaceId: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUser {
  uid: string;
  email: string;
  displayName: string;
  activeSpaceId: string;
  createdAt: string;
}

export interface SessionRecord {
  userId: string;
  createdAt: number;
  expiresAt: number;
}

export interface WinRecord {
  id: string;
  title: string;
  category: 'Shipped' | 'Learning' | 'Resilience' | 'Personal';
  date: string;
  hardContext: string;
  proofNote: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskRecord {
  id: string;
  title: string;
  category: 'Build' | 'Study' | 'Client' | 'Life';
  energyNeeded: 'Low' | 'Medium' | 'High';
  smallestStep: string;
  status: 'todo' | 'done' | 'deferred';
  createdAt: string;
  createdDate: string;
  updatedAt: string;
}

export interface CheckInResponse {
  validation: string;
  winReminder: string;
  nextApproach: string;
}

export interface CheckInRecord {
  id: string;
  timestamp: string;
  energy: number;
  mood: string;
  blocker: string;
  response: CheckInResponse;
}

export interface SpaceMemberRecord {
  uid: string;
  displayName: string;
  role: 'creator' | 'partner';
  joinedAt: string;
}

export interface LifePlanRecord {
  id: string;
  spaceId: string;
  createdBy: string;
  title: string;
  area: 'Home & Living' | 'Finances' | 'Travel & Rest' | 'Health & Rhythm' | 'Family & Future';
  horizon: 'This Month' | 'This Season' | 'This Year' | 'Long-Term';
  whyItMatters: string;
  nextStep: string;
  ownerLabel: 'Together' | 'Me' | 'Partner';
  status: 'exploring' | 'active' | 'achieved';
  partnerNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface SharedSpaceRecord {
  id: string;
  name: string;
  createdBy: string;
  inviteCode: string;
  members: SpaceMemberRecord[];
  plans: LifePlanRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface UserWorkspace {
  wins: WinRecord[];
  tasks: TaskRecord[];
  checkIns: CheckInRecord[];
}

export interface DatabaseState {
  users: Record<string, UserRecord>;
  emailIndex: Record<string, string>;
  sessions: Record<string, SessionRecord>;
  workspaces: Record<string, UserWorkspace>;
  spaces: Record<string, SharedSpaceRecord>;
  invites: Record<string, { spaceId: string; active: boolean; createdAt: string }>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.resolve(DATA_DIR, 'anchor-db.json');
const KV_DB_KEY = 'anchor:app:db:v1';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const WIN_CATEGORIES = ['Shipped', 'Learning', 'Resilience', 'Personal'] as const;
export const TASK_CATEGORIES = ['Build', 'Study', 'Client', 'Life'] as const;
export const ENERGY_LEVELS = ['Low', 'Medium', 'High'] as const;
export const TASK_STATUSES = ['todo', 'done', 'deferred'] as const;
export const MOOD_OPTIONS = ['', 'Overwhelmed', 'Stuck', 'Calm', 'Motivated', 'Tired'] as const;
export const PLAN_AREAS = [
  'Home & Living',
  'Finances',
  'Travel & Rest',
  'Health & Rhythm',
  'Family & Future',
] as const;
export const PLAN_HORIZONS = ['This Month', 'This Season', 'This Year', 'Long-Term'] as const;
export const PLAN_OWNERS = ['Together', 'Me', 'Partner'] as const;
export const PLAN_STATUSES = ['exploring', 'active', 'achieved'] as const;

function emptyDb(): DatabaseState {
  return {
    users: {},
    emailIndex: {},
    sessions: {},
    workspaces: {},
    spaces: {},
    invites: {},
  };
}

function getKvCredentials(): { url: string; token: string } | null {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    return { url: url.replace(/\/+$/, ''), token };
  } catch {
    return null;
  }
}

export function isKvDatabaseConfigured(): boolean {
  return Boolean(getKvCredentials());
}

async function kvCommand(args: Array<string | number>): Promise<unknown> {
  const creds = getKvCredentials();
  if (!creds) throw new Error('KV not configured');
  const res = await fetch(creds.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${creds.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    throw new Error(`KV request failed (${res.status})`);
  }
  const data = (await res.json()) as { result?: unknown; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result;
}

let memoryDb: DatabaseState | null = null;

function readDiskDb(): DatabaseState {
  try {
    if (!DB_FILE.startsWith(DATA_DIR + path.sep)) return emptyDb();
    if (!fs.existsSync(DB_FILE)) return emptyDb();
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseState>;
    return {
      users: parsed.users || {},
      emailIndex: parsed.emailIndex || {},
      sessions: parsed.sessions || {},
      workspaces: parsed.workspaces || {},
      spaces: parsed.spaces || {},
      invites: parsed.invites || {},
    };
  } catch {
    return emptyDb();
  }
}

function writeDiskDb(state: DatabaseState): void {
  try {
    if (!DB_FILE.startsWith(DATA_DIR + path.sep)) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = path.resolve(DATA_DIR, `.anchor-db.${process.pid}.${Date.now()}.tmp`);
    fs.writeFileSync(tmpFile, JSON.stringify(state), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch {
    // Ignore disk write failure on read-only serverless filesystems
  }
}

export async function loadDb(): Promise<DatabaseState> {
  if (getKvCredentials()) {
    const raw = await kvCommand(['GET', KV_DB_KEY]);
    if (typeof raw === 'string' && raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<DatabaseState>;
        return {
          users: parsed.users || {},
          emailIndex: parsed.emailIndex || {},
          sessions: parsed.sessions || {},
          workspaces: parsed.workspaces || {},
          spaces: parsed.spaces || {},
          invites: parsed.invites || {},
        };
      } catch {
        return emptyDb();
      }
    }
    return emptyDb();
  }
  if (!memoryDb) {
    memoryDb = readDiskDb();
  }
  return memoryDb;
}

export async function saveDb(state: DatabaseState): Promise<void> {
  if (getKvCredentials()) {
    await kvCommand(['SET', KV_DB_KEY, JSON.stringify(state)]);
    return;
  }
  memoryDb = state;
  writeDiskDb(state);
}

// Serialize mutations within the same process to prevent lost updates
let mutationChain: Promise<unknown> = Promise.resolve();

export function withDbTransaction<T>(fn: (db: DatabaseState) => Promise<T> | T): Promise<T> {
  const run = mutationChain.then(async () => {
    const state = await loadDb();
    const now = Date.now();
    for (const [hash, session] of Object.entries(state.sessions)) {
      if (!session || session.expiresAt <= now) {
        delete state.sessions[hash];
      }
    }
    const result = await fn(state);
    await saveDb(state);
    return result;
  });
  mutationChain = run.catch(() => {});
  return run;
}

export function createId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function hashPassword(password: string, existingSaltHex?: string): {
  saltHex: string;
  hashHex: string;
} {
  const saltHex = existingSaltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
  return { saltHex, hashHex: derived.toString('hex') };
}

export function verifyPassword(password: string, saltHex: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function generateSessionToken(): { token: string; tokenHash: string; record: SessionRecord } {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(token);
  const now = Date.now();
  return {
    token,
    tokenHash,
    record: {
      userId: '',
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    },
  };
}

export function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    uid: user.id,
    email: user.email,
    displayName: user.displayName,
    activeSpaceId: user.activeSpaceId || '',
    createdAt: user.createdAt,
  };
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isValidIsoDate(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export function clampString(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

export function pickEnum<T extends readonly string[]>(val: unknown, allowed: T, fallback: T[number]): T[number] {
  return typeof val === 'string' && (allowed as readonly string[]).includes(val)
    ? (val as T[number])
    : fallback;
}

export function createSeedWorkspace(): UserWorkspace {
  const nowIso = new Date().toISOString();
  return {
    wins: [
      {
        id: 'win_1',
        title: 'Shipped my portfolio dashboard',
        category: 'Shipped',
        date: '2026-12-20',
        hardContext: 'Finished it despite low energy and juggling other commitments.',
        proofNote: 'Deployed live without waiting for everything to feel perfect.',
        pinned: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'win_2',
        title: 'Mapped out async retry patterns in plain notes',
        category: 'Learning',
        date: '2026-12-17',
        hardContext: 'Kept getting lost in dense docs, so I slowed down and drew one small flow by hand.',
        proofNote: 'Saved as a 1-page reference for future projects.',
        pinned: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'win_3',
        title: 'Said no to an extra weekend deliverable',
        category: 'Resilience',
        date: '2026-12-14',
        hardContext: 'Felt guilty at first, but protected sleep and prevented a Monday crash.',
        proofNote: 'Proposed a calm Tuesday handoff instead—accepted with zero pushback.',
        pinned: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'win_4',
        title: 'Took a 25-minute walk without my phone',
        category: 'Personal',
        date: '2026-12-22',
        hardContext: 'Brain felt foggy after back-to-back calls and I almost forced another hour at the desk.',
        proofNote: 'Came back clearer and finished dinner prep calmly.',
        pinned: false,
        createdAt: nowIso,
        updatedAt: nowIso,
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
        createdDate: '2026-12-24',
        updatedAt: nowIso,
      },
      {
        id: 'task_2',
        title: 'Reply to Maya with revised timeline',
        category: 'Client',
        energyNeeded: 'Low',
        smallestStep: 'Draft 3 honest sentences confirming Thursday delivery.',
        status: 'todo',
        createdAt: '2026-12-24',
        createdDate: '2026-12-24',
        updatedAt: nowIso,
      },
      {
        id: 'task_3',
        title: 'Clear desktop screenshots and archive old folders',
        category: 'Life',
        energyNeeded: 'Low',
        smallestStep: 'Move just the last 5 screenshots into an Archive folder.',
        status: 'todo',
        createdAt: '2026-12-23',
        createdDate: '2026-12-23',
        updatedAt: nowIso,
      },
      {
        id: 'task_4',
        title: 'Summarize React state synchronization notes',
        category: 'Study',
        energyNeeded: 'Medium',
        smallestStep: 'Write 3 bullet takeaways from yesterday’s reading.',
        status: 'todo',
        createdAt: '2026-12-22',
        createdDate: '2026-12-22',
        updatedAt: nowIso,
      },
      {
        id: 'task_5',
        title: 'Design database backup & restore workflow',
        category: 'Build',
        energyNeeded: 'High',
        smallestStep: 'Sketch the 4 lifecycle steps on a blank scratchpad.',
        status: 'todo',
        createdAt: '2026-12-21',
        createdDate: '2026-12-21',
        updatedAt: nowIso,
      },
      {
        id: 'task_6',
        title: 'Prepare Q1 client onboarding walkthrough',
        category: 'Client',
        energyNeeded: 'High',
        smallestStep: 'List the 3 questions a new client always asks in week one.',
        status: 'todo',
        createdAt: '2026-12-20',
        createdDate: '2026-12-20',
        updatedAt: nowIso,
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
  };
}
