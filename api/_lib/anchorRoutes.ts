import {
  clampString,
  createId,
  createSeedWorkspace,
  type DatabaseState,
  ENERGY_LEVELS,
  generateInviteCode,
  generateSessionToken,
  hashPassword,
  hashToken,
  isValidIsoDate,
  type LifePlanRecord,
  loadDb,
  MOOD_OPTIONS,
  pickEnum,
  PLAN_AREAS,
  PLAN_HORIZONS,
  PLAN_OWNERS,
  PLAN_STATUSES,
  TASK_CATEGORIES,
  TASK_STATUSES,
  type TaskRecord,
  todayIsoDate,
  toPublicUser,
  type UserRecord,
  verifyPassword,
  WIN_CATEGORIES,
  type WinRecord,
  withDbTransaction,
} from './db.js';

export interface BackendRequest {
  method?: string;
  url?: string;
  originalUrl?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface BackendResponse {
  status: (code: number) => BackendResponse;
  json: (body: unknown) => void;
  setHeader?: (name: string, value: string | string[]) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

// Lightweight per-key auth rate limiter (20 attempts per 10 minutes)
const authAttempts = new Map<string, { count: number; resetAt: number }>();

function checkAuthRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 20) return false;
  entry.count += 1;
  return true;
}

function getClientKey(req: BackendRequest): string {
  const xff = req.headers['x-forwarded-for'];
  const first = Array.isArray(xff) ? xff[0] : (xff || '').split(',')[0];
  return (first || 'local').trim();
}

function parseJsonBody(rawBody: unknown): Record<string, unknown> {
  if (typeof rawBody === 'string') {
    try {
      const parsed = JSON.parse(rawBody);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return rawBody && typeof rawBody === 'object' ? (rawBody as Record<string, unknown>) : {};
}

const SESSION_COOKIE_NAME = 'anchor_session';
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

function parseCookies(req: BackendRequest): Record<string, string> {
  const raw = req.headers.cookie;
  const header = Array.isArray(raw) ? raw[0] : raw || '';
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function isHttpsRequest(req: BackendRequest): boolean {
  const protoRaw = req.headers['x-forwarded-proto'];
  const proto = (Array.isArray(protoRaw) ? protoRaw[0] : protoRaw || '').toLowerCase();
  if (proto.includes('https')) return true;
  const originRaw = req.headers.origin;
  const origin = (Array.isArray(originRaw) ? originRaw[0] : originRaw || '').toLowerCase();
  return origin.startsWith('https://');
}

function setSessionCookie(req: BackendRequest, res: BackendResponse, token: string) {
  if (!res.setHeader) return;
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
    'HttpOnly',
    https ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (https) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: BackendRequest, res: BackendResponse) {
  if (!res.setHeader) return;
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    https ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (https) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function extractBearerToken(req: BackendRequest): string {
  const headerRaw = req.headers.authorization;
  const header = Array.isArray(headerRaw) ? headerRaw[0] : headerRaw || '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : '';
}

function extractAuthToken(req: BackendRequest): { token: string; fromCookie: boolean } {
  const bearer = extractBearerToken(req);
  if (bearer) return { token: bearer, fromCookie: false };
  const cookies = parseCookies(req);
  const cookieToken = cookies[SESSION_COOKIE_NAME] || '';
  return { token: cookieToken, fromCookie: Boolean(cookieToken) };
}

function hasClientHeader(req: BackendRequest): boolean {
  const hdr = req.headers['x-anchor-client'];
  return Boolean(Array.isArray(hdr) ? hdr[0] : hdr);
}

function getAuthedUser(state: DatabaseState, token: string): UserRecord | null {
  if (!token) return null;
  const session = state.sessions[hashToken(token)];
  if (!session || session.expiresAt <= Date.now()) return null;
  return state.users[session.userId] || null;
}

function getPathname(req: BackendRequest): string {
  const raw = req.originalUrl || req.url || '/';
  const qIndex = raw.indexOf('?');
  const clean = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
  return clean.replace(/\/+$/, '') || '/';
}

function formatSpaceResponse(state: DatabaseState, user: UserRecord) {
  const spaceId = user.activeSpaceId || '';
  if (!spaceId || !state.spaces[spaceId]) {
    return { spaceId: '', space: null, members: [], plans: [] };
  }
  const space = state.spaces[spaceId];
  const isMember = space.members.some((m) => m.uid === user.id);
  if (!isMember) {
    return { spaceId: '', space: null, members: [], plans: [] };
  }
  return {
    spaceId: space.id,
    space: {
      id: space.id,
      name: space.name,
      createdBy: space.createdBy,
      inviteCode: space.inviteCode,
      memberCount: space.members.length,
      createdAt: space.createdAt,
      updatedAt: space.updatedAt,
    },
    members: space.members,
    plans: space.plans,
  };
}

function sanitizeWinInput(raw: Record<string, unknown>, idOverride?: string): WinRecord | null {
  const title = clampString(raw.title, 160);
  if (!title) return null;
  const nowIso = new Date().toISOString();
  const id = idOverride && SAFE_ID_RE.test(idOverride) ? idOverride : createId('win');
  return {
    id,
    title,
    category: pickEnum(raw.category, WIN_CATEGORIES, 'Shipped'),
    date: isValidIsoDate(raw.date) ? raw.date : todayIsoDate(),
    hardContext: clampString(raw.hardContext, 600),
    proofNote: clampString(raw.proofNote, 400),
    pinned: Boolean(raw.pinned),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
    updatedAt: nowIso,
  };
}

function sanitizeTaskInput(raw: Record<string, unknown>, idOverride?: string): TaskRecord | null {
  const title = clampString(raw.title, 160);
  if (!title) return null;
  const nowIso = new Date().toISOString();
  const today = todayIsoDate();
  const id = idOverride && SAFE_ID_RE.test(idOverride) ? idOverride : createId('task');
  const createdDate = isValidIsoDate(raw.createdDate)
    ? raw.createdDate
    : isValidIsoDate(raw.createdAt)
      ? raw.createdAt
      : today;
  return {
    id,
    title,
    category: pickEnum(raw.category, TASK_CATEGORIES, 'Build'),
    energyNeeded: pickEnum(raw.energyNeeded, ENERGY_LEVELS, 'Medium'),
    smallestStep: clampString(raw.smallestStep, 300),
    status: pickEnum(raw.status, TASK_STATUSES, 'todo'),
    createdAt: createdDate,
    createdDate,
    updatedAt: nowIso,
  };
}

function sanitizePlanInput(
  raw: Record<string, unknown>,
  spaceId: string,
  userId: string,
  idOverride?: string
): LifePlanRecord | null {
  const title = clampString(raw.title, 160);
  if (!title) return null;
  const nowIso = new Date().toISOString();
  const id = idOverride && SAFE_ID_RE.test(idOverride) ? idOverride : createId('plan');
  return {
    id,
    spaceId,
    createdBy: userId,
    title,
    area: pickEnum(raw.area, PLAN_AREAS, 'Home & Living'),
    horizon: pickEnum(raw.horizon, PLAN_HORIZONS, 'This Season'),
    whyItMatters: clampString(raw.whyItMatters, 600),
    nextStep: clampString(raw.nextStep, 300),
    ownerLabel: pickEnum(raw.ownerLabel, PLAN_OWNERS, 'Together'),
    status: pickEnum(raw.status, PLAN_STATUSES, 'exploring'),
    partnerNote: clampString(raw.partnerNote, 500),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
    updatedAt: nowIso,
  };
}

export async function handleAnchorApiRequest(req: BackendRequest, res: BackendResponse): Promise<boolean> {
  const method = (req.method || 'GET').toUpperCase();
  const pathname = getPathname(req);

  const isAnchorRoute =
    pathname.startsWith('/api/auth/') ||
    pathname === '/api/workspace' ||
    pathname.startsWith('/api/workspace/') ||
    pathname === '/api/wins' ||
    pathname.startsWith('/api/wins/') ||
    pathname === '/api/tasks' ||
    pathname.startsWith('/api/tasks/') ||
    pathname === '/api/checkins' ||
    pathname === '/api/spaces' ||
    pathname.startsWith('/api/spaces/');

  if (!isAnchorRoute) return false;

  try {
    // --- AUTH ROUTES ---
    if (pathname === '/api/auth/register' && method === 'POST') {
      if (!checkAuthRateLimit(`register:${getClientKey(req)}`)) {
        res.status(429).json({ error: 'Too many signup attempts. Please wait a few minutes.' });
        return true;
      }
      const body = parseJsonBody(req.body);
      const email = clampString(body.email, 160).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';
      const displayName = clampString(body.displayName, 40) || email.split('@')[0] || 'Member';

      if (!EMAIL_RE.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return true;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        return true;
      }

      const result = await withDbTransaction((state) => {
        if (state.emailIndex[email]) {
          return { error: 'An account with this email already exists.', status: 409 as const };
        }
        const userId = createId('usr');
        const nowIso = new Date().toISOString();
        const { saltHex, hashHex } = hashPassword(password);
        const user: UserRecord = {
          id: userId,
          email,
          displayName,
          passwordSalt: saltHex,
          passwordHash: hashHex,
          activeSpaceId: '',
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        state.users[userId] = user;
        state.emailIndex[email] = userId;
        state.workspaces[userId] = createSeedWorkspace();

        const { token, tokenHash, record } = generateSessionToken();
        record.userId = userId;
        state.sessions[tokenHash] = record;

        return { status: 201 as const, token, user: toPublicUser(user) };
      });

      if ('error' in result) {
        res.status(result.status).json({ error: result.error });
        return true;
      }
      setSessionCookie(req, res, result.token);
      res.status(201).json({ token: result.token, user: result.user });
      return true;
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = parseJsonBody(req.body);
      const email = clampString(body.email, 160).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';

      if (!checkAuthRateLimit(`login:${getClientKey(req)}:${email}`)) {
        res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
        return true;
      }
      if (!EMAIL_RE.test(email) || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return true;
      }

      const result = await withDbTransaction((state) => {
        const userId = state.emailIndex[email];
        const user = userId ? state.users[userId] : null;
        if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
          return { error: 'Incorrect email or password.', status: 401 as const };
        }
        const { token, tokenHash, record } = generateSessionToken();
        record.userId = user.id;
        state.sessions[tokenHash] = record;
        return { status: 200 as const, token, user: toPublicUser(user) };
      });

      if ('error' in result) {
        res.status(result.status).json({ error: result.error });
        return true;
      }
      setSessionCookie(req, res, result.token);
      res.status(200).json({ token: result.token, user: result.user });
      return true;
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      const { token, fromCookie } = extractAuthToken(req);
      if (fromCookie && !hasClientHeader(req)) {
        res.status(403).json({ error: 'Missing required client header.' });
        return true;
      }
      if (token) {
        await withDbTransaction((state) => {
          delete state.sessions[hashToken(token)];
        });
      }
      clearSessionCookie(req, res);
      res.status(200).json({ ok: true });
      return true;
    }

    const { token, fromCookie } = extractAuthToken(req);
    if (!token) {
      res.status(401).json({ error: 'Please sign in to continue.' });
      return true;
    }
    if (fromCookie && method !== 'GET' && !hasClientHeader(req)) {
      res.status(403).json({ error: 'Missing required client header.' });
      return true;
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const state = await loadDb();
      const user = getAuthedUser(state, token);
      if (!user) {
        res.status(401).json({ error: 'Session expired. Please sign in again.' });
        return true;
      }
      res.status(200).json({ user: toPublicUser(user) });
      return true;
    }

    // --- WORKSPACE ---
    if (pathname === '/api/workspace' && method === 'GET') {
      const state = await loadDb();
      const user = getAuthedUser(state, token);
      if (!user) {
        res.status(401).json({ error: 'Session expired. Please sign in again.' });
        return true;
      }
      const ws = state.workspaces[user.id] || { wins: [], tasks: [], checkIns: [] };
      res.status(200).json({
        wins: ws.wins,
        tasks: ws.tasks,
        checkIns: ws.checkIns,
        activeSpaceId: user.activeSpaceId || '',
      });
      return true;
    }

    if (pathname === '/api/workspace/replace' && method === 'POST') {
      const body = parseJsonBody(req.body);
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };

        const winsRaw = Array.isArray(body.wins) ? body.wins.slice(0, 200) : [];
        const tasksRaw = Array.isArray(body.tasks) ? body.tasks.slice(0, 300) : [];
        const checkInsRaw = Array.isArray(body.checkIns) ? body.checkIns.slice(0, 50) : [];

        const wins: WinRecord[] = [];
        let seenPinned = false;
        for (const item of winsRaw) {
          if (!item || typeof item !== 'object') continue;
          const sanitized = sanitizeWinInput(item as Record<string, unknown>);
          if (!sanitized) continue;
          if (sanitized.pinned) {
            if (seenPinned) sanitized.pinned = false;
            else seenPinned = true;
          }
          wins.push(sanitized);
        }

        const tasks: TaskRecord[] = [];
        for (const item of tasksRaw) {
          if (!item || typeof item !== 'object') continue;
          const sanitized = sanitizeTaskInput(item as Record<string, unknown>);
          if (sanitized) tasks.push(sanitized);
        }

        const checkIns = checkInsRaw
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item) => {
            const resp = (item.response && typeof item.response === 'object' ? item.response : {}) as Record<string, unknown>;
            const energyNum = Math.round(Number(item.energy));
            return {
              id: typeof item.id === 'string' && SAFE_ID_RE.test(item.id) ? item.id : createId('ci'),
              timestamp: clampString(item.timestamp, 40) || new Date().toISOString(),
              energy: Number.isFinite(energyNum) ? Math.min(5, Math.max(1, energyNum)) : 3,
              mood: pickEnum(item.mood, MOOD_OPTIONS, ''),
              blocker: clampString(item.blocker, 400),
              response: {
                validation: clampString(resp.validation, 1200),
                winReminder: clampString(resp.winReminder, 1200),
                nextApproach: clampString(resp.nextApproach, 1200),
              },
            };
          });

        state.workspaces[user.id] = { wins, tasks, checkIns };
        return { status: 200 as const, wins, tasks, checkIns };
      });

      if ('error' in outcome) {
        res.status(outcome.status).json({ error: outcome.error });
        return true;
      }
      res.status(200).json(outcome);
      return true;
    }

    // --- WINS ---
    if (pathname === '/api/wins' && method === 'POST') {
      const body = parseJsonBody(req.body);
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const win = sanitizeWinInput(body);
        if (!win) return { status: 400 as const, error: 'Win title is required.' };
        const ws = state.workspaces[user.id] || { wins: [], tasks: [], checkIns: [] };
        if (win.pinned) {
          ws.wins = ws.wins.map((w) => ({ ...w, pinned: false }));
        }
        ws.wins = [win, ...ws.wins];
        state.workspaces[user.id] = ws;
        return { status: 201 as const, win, wins: ws.wins };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    const togglePinMatch = /^\/api\/wins\/([a-zA-Z0-9_-]{1,128})\/toggle-pin$/.exec(pathname);
    if (togglePinMatch && method === 'POST') {
      const winId = togglePinMatch[1];
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const ws = state.workspaces[user.id] || { wins: [], tasks: [], checkIns: [] };
        const target = ws.wins.find((w) => w.id === winId);
        if (!target) return { status: 404 as const, error: 'Win not found.' };
        const willPin = !target.pinned;
        const nowIso = new Date().toISOString();
        ws.wins = ws.wins.map((w) => ({
          ...w,
          pinned: w.id === winId ? willPin : willPin ? false : w.pinned,
          updatedAt: w.id === winId || (willPin && w.pinned) ? nowIso : w.updatedAt,
        }));
        state.workspaces[user.id] = ws;
        return { status: 200 as const, wins: ws.wins };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    const winIdMatch = /^\/api\/wins\/([a-zA-Z0-9_-]{1,128})$/.exec(pathname);
    if (winIdMatch && method === 'PATCH') {
      const winId = winIdMatch[1];
      const body = parseJsonBody(req.body);
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const ws = state.workspaces[user.id] || { wins: [], tasks: [], checkIns: [] };
        const existing = ws.wins.find((w) => w.id === winId);
        if (!existing) return { status: 404 as const, error: 'Win not found.' };
        const updated = sanitizeWinInput({ ...existing, ...body, createdAt: existing.createdAt }, winId);
        if (!updated) return { status: 400 as const, error: 'Win title is required.' };
        ws.wins = ws.wins.map((w) => {
          if (w.id === winId) return updated;
          return updated.pinned ? { ...w, pinned: false } : w;
        });
        state.workspaces[user.id] = ws;
        return { status: 200 as const, win: updated, wins: ws.wins };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    if (winIdMatch && method === 'DELETE') {
      const winId = winIdMatch[1];
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const ws = state.workspaces[user.id] || { wins: [], tasks: [], checkIns: [] };
        ws.wins = ws.wins.filter((w) => w.id !== winId);
        state.workspaces[user.id] = ws;
        return { status: 200 as const, wins: ws.wins };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    // --- TASKS ---
    if (pathname === '/api/tasks' && method === 'POST') {
      const body = parseJsonBody(req.body);
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const task = sanitizeTaskInput(body);
        if (!task) return { status: 400 as const, error: 'Task title is required.' };
        const ws = state.workspaces[user.id] || { wins: [], tasks: [], checkIns: [] };
        ws.tasks = [task, ...ws.tasks];
        state.workspaces[user.id] = ws;
        return { status: 201 as const, task, tasks: ws.tasks };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    const taskIdMatch = /^\/api\/tasks\/([a-zA-Z0-9_-]{1,128})$/.exec(pathname);
    if (taskIdMatch && method === 'PATCH') {
      const taskId = taskIdMatch[1];
      const body = parseJsonBody(req.body);
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const ws = state.workspaces[user.id] || { wins: [], tasks: [], checkIns: [] };
        const existing = ws.tasks.find((t) => t.id === taskId);
        if (!existing) return { status: 404 as const, error: 'Task not found.' };
        const updated = sanitizeTaskInput(
          { ...existing, ...body, createdDate: existing.createdDate },
          taskId
        );
        if (!updated) return { status: 400 as const, error: 'Task title is required.' };
        ws.tasks = ws.tasks.map((t) => (t.id === taskId ? updated : t));
        state.workspaces[user.id] = ws;
        return { status: 200 as const, task: updated, tasks: ws.tasks };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    if (taskIdMatch && method === 'DELETE') {
      const taskId = taskIdMatch[1];
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const ws = state.workspaces[user.id] || { wins: [], tasks: [], checkIns: [] };
        ws.tasks = ws.tasks.filter((t) => t.id !== taskId);
        state.workspaces[user.id] = ws;
        return { status: 200 as const, tasks: ws.tasks };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    // --- CHECK-INS ---
    if (pathname === '/api/checkins' && method === 'POST') {
      const body = parseJsonBody(req.body);
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const resp = (body.response && typeof body.response === 'object' ? body.response : {}) as Record<string, unknown>;
        const energyNum = Math.round(Number(body.energy));
        const checkIn = {
          id: createId('ci'),
          timestamp: clampString(body.timestamp, 40) || new Date().toISOString(),
          energy: Number.isFinite(energyNum) ? Math.min(5, Math.max(1, energyNum)) : 3,
          mood: pickEnum(body.mood, MOOD_OPTIONS, ''),
          blocker: clampString(body.blocker, 400),
          response: {
            validation: clampString(resp.validation, 1200),
            winReminder: clampString(resp.winReminder, 1200),
            nextApproach: clampString(resp.nextApproach, 1200),
          },
        };
        const ws = state.workspaces[user.id] || { wins: [], tasks: [], checkIns: [] };
        ws.checkIns = [checkIn, ...ws.checkIns].slice(0, 30);
        state.workspaces[user.id] = ws;
        return { status: 201 as const, checkIn, checkIns: ws.checkIns };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    // --- SHARED PARTNER SPACES ---
    if (pathname === '/api/spaces/current' && method === 'GET') {
      const state = await loadDb();
      const user = getAuthedUser(state, token);
      if (!user) {
        res.status(401).json({ error: 'Session expired.' });
        return true;
      }
      res.status(200).json(formatSpaceResponse(state, user));
      return true;
    }

    if (pathname === '/api/spaces' && method === 'POST') {
      const body = parseJsonBody(req.body);
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const spaceName = clampString(body.name, 80) || 'Our Shared Space';
        const displayName = clampString(body.displayName, 40) || user.displayName || 'Me';

        const spaceId = createId('space');
        const inviteCode = generateInviteCode();
        const nowIso = new Date().toISOString();

        state.spaces[spaceId] = {
          id: spaceId,
          name: spaceName,
          createdBy: user.id,
          inviteCode,
          members: [
            {
              uid: user.id,
              displayName,
              role: 'creator',
              joinedAt: nowIso,
            },
          ],
          plans: [],
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        state.invites[inviteCode] = { spaceId, active: true, createdAt: nowIso };
        user.activeSpaceId = spaceId;
        user.updatedAt = nowIso;

        return { status: 201 as const, ...formatSpaceResponse(state, user), inviteCode };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    if (pathname === '/api/spaces/join' && method === 'POST') {
      const body = parseJsonBody(req.body);
      const inviteCode = clampString(body.inviteCode, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        if (inviteCode.length < 6) {
          return { status: 400 as const, error: 'Please enter a valid invite code.' };
        }
        const invite = state.invites[inviteCode];
        if (!invite || !invite.active) {
          return { status: 404 as const, error: 'Invite code not found or already used.' };
        }
        const space = state.spaces[invite.spaceId];
        if (!space) {
          return { status: 404 as const, error: 'Shared space no longer exists.' };
        }
        const alreadyMember = space.members.some((m) => m.uid === user.id);
        if (!alreadyMember && space.members.length >= 2) {
          return { status: 409 as const, error: 'This shared space already has 2 partners.' };
        }

        const nowIso = new Date().toISOString();
        if (!alreadyMember) {
          const displayName = clampString(body.displayName, 40) || user.displayName || 'Partner';
          space.members.push({
            uid: user.id,
            displayName,
            role: 'partner',
            joinedAt: nowIso,
          });
          invite.active = false;
          space.updatedAt = nowIso;
        }
        user.activeSpaceId = space.id;
        user.updatedAt = nowIso;
        return { status: 200 as const, ...formatSpaceResponse(state, user) };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    if (pathname === '/api/spaces/current' && method === 'PATCH') {
      const body = parseJsonBody(req.body);
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const space = user.activeSpaceId ? state.spaces[user.activeSpaceId] : null;
        if (!space || !space.members.some((m) => m.uid === user.id)) {
          return { status: 404 as const, error: 'No active shared space.' };
        }
        const nowIso = new Date().toISOString();
        if (typeof body.name === 'string') {
          const nextName = clampString(body.name, 80);
          if (nextName) space.name = nextName;
        }
        if (body.rotateInvite === true) {
          if (space.inviteCode && state.invites[space.inviteCode]) {
            state.invites[space.inviteCode].active = false;
          }
          const newCode = generateInviteCode();
          space.inviteCode = newCode;
          state.invites[newCode] = { spaceId: space.id, active: true, createdAt: nowIso };
        }
        space.updatedAt = nowIso;
        return { status: 200 as const, ...formatSpaceResponse(state, user) };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    if (pathname === '/api/spaces/current/leave' && method === 'POST') {
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const space = user.activeSpaceId ? state.spaces[user.activeSpaceId] : null;
        if (space) {
          space.members = space.members.filter((m) => m.uid !== user.id);
          space.updatedAt = new Date().toISOString();
        }
        user.activeSpaceId = '';
        user.updatedAt = new Date().toISOString();
        return { status: 200 as const, spaceId: '', space: null, members: [], plans: [] };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    if (pathname === '/api/spaces/current/plans' && method === 'POST') {
      const body = parseJsonBody(req.body);
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const space = user.activeSpaceId ? state.spaces[user.activeSpaceId] : null;
        if (!space || !space.members.some((m) => m.uid === user.id)) {
          return { status: 404 as const, error: 'Join or create a shared space first.' };
        }
        const plan = sanitizePlanInput(body, space.id, user.id);
        if (!plan) return { status: 400 as const, error: 'Life plan title is required.' };
        space.plans = [plan, ...space.plans];
        space.updatedAt = new Date().toISOString();
        return { status: 201 as const, plan, plans: space.plans };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    const planIdMatch = /^\/api\/spaces\/current\/plans\/([a-zA-Z0-9_-]{1,128})$/.exec(pathname);
    if (planIdMatch && method === 'PATCH') {
      const planId = planIdMatch[1];
      const body = parseJsonBody(req.body);
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const space = user.activeSpaceId ? state.spaces[user.activeSpaceId] : null;
        if (!space || !space.members.some((m) => m.uid === user.id)) {
          return { status: 404 as const, error: 'No active shared space.' };
        }
        const existing = space.plans.find((p) => p.id === planId);
        if (!existing) return { status: 404 as const, error: 'Life plan not found.' };
        const updated = sanitizePlanInput(
          { ...existing, ...body, createdAt: existing.createdAt },
          space.id,
          existing.createdBy,
          planId
        );
        if (!updated) return { status: 400 as const, error: 'Life plan title is required.' };
        space.plans = space.plans.map((p) => (p.id === planId ? updated : p));
        space.updatedAt = new Date().toISOString();
        return { status: 200 as const, plan: updated, plans: space.plans };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    if (planIdMatch && method === 'DELETE') {
      const planId = planIdMatch[1];
      const outcome = await withDbTransaction((state) => {
        const user = getAuthedUser(state, token);
        if (!user) return { status: 401 as const, error: 'Session expired.' };
        const space = user.activeSpaceId ? state.spaces[user.activeSpaceId] : null;
        if (!space || !space.members.some((m) => m.uid === user.id)) {
          return { status: 404 as const, error: 'No active shared space.' };
        }
        space.plans = space.plans.filter((p) => p.id !== planId);
        space.updatedAt = new Date().toISOString();
        return { status: 200 as const, plans: space.plans };
      });
      res.status(outcome.status).json(outcome);
      return true;
    }

    res.status(404).json({ error: 'API route not found.' });
    return true;
  } catch (err) {
    console.error('Anchor API error:', err);
    res.status(500).json({ error: 'Server error while processing your request.' });
    return true;
  }
}
