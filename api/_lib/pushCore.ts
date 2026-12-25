import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import type WebPushType from 'web-push';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof WebPushType;

export interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

export interface PushKeys {
  p256dh: string;
  auth: string;
}

export interface PushSubscriptionPayload {
  endpoint: string;
  keys: PushKeys;
}

export interface ReminderSchedule {
  enabled: boolean;
  morningEnabled: boolean;
  morningTime: string;
  winsNudgeEnabled: boolean;
  winsNudgeTime: string;
  eveningEnabled: boolean;
  eveningTime: string;
  timezone: string;
  completedDate: string;
  completedToday: {
    morning: boolean;
    evening: boolean;
  };
}

export interface StoredRecord {
  id: string;
  authHashHex: string;
  subscription: PushSubscriptionPayload;
  schedule: ReminderSchedule;
  lastSent: {
    morning: string;
    wins: string;
    evening: string;
  };
  updatedAt: string;
}

interface StoreFileShape {
  vapidPublicKeyHash: string;
  records: Record<string, StoredRecord>;
}

const MAX_SUBSCRIPTIONS = 5000;
const CATCH_UP_WINDOW_MINUTES = 90;
const KV_INDEX_KEY = 'anchor:push:index';
const KV_RECORD_PREFIX = 'anchor:push:sub:';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.resolve(DATA_DIR, 'push-subscriptions.json');

let cachedVapid: {
  publicKey: string;
  privateKey: string;
  subject: string;
  configured: boolean;
  publicKeyHash: string;
} | null = null;

export function getVapidConfig() {
  if (cachedVapid) return cachedVapid;

  const envPub = process.env.VAPID_PUBLIC_KEY?.trim() || '';
  const envPriv = process.env.VAPID_PRIVATE_KEY?.trim() || '';
  const subject = process.env.VAPID_SUBJECT?.trim() || 'mailto:notifications@anchor.app';
  const configured = Boolean(envPub && envPriv);

  const keys = configured ? { publicKey: envPub, privateKey: envPriv } : webpush.generateVAPIDKeys();
  webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);

  cachedVapid = {
    publicKey: keys.publicKey,
    privateKey: keys.privateKey,
    subject,
    configured,
    publicKeyHash: hashSha256Hex(keys.publicKey),
  };
  return cachedVapid;
}

export function hashSha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  try {
    const aBuf = Buffer.from(aHex, 'hex');
    const bBuf = Buffer.from(bHex, 'hex');
    if (aBuf.length === 0 || aBuf.length !== bBuf.length) return false;
    return crypto.timingSafeEqual(aBuf, bBuf);
  } catch {
    return false;
  }
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  return timingSafeHexEqual(hashSha256Hex(a), hashSha256Hex(b));
}

function isDisallowedPushHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (!lower) return true;
  if (net.isIP(lower) !== 0) return true;
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === 'metadata.google.internal'
  ) {
    return true;
  }
  return false;
}

export function validatePushSubscription(raw: unknown): PushSubscriptionPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.endpoint !== 'string') return null;

  const endpoint = candidate.endpoint.trim();
  if (endpoint.length < 12 || endpoint.length > 2048) return null;

  let parsed: URL;
  try {
    parsed = new URL(endpoint);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (isDisallowedPushHost(parsed.hostname)) return null;

  const keysRaw = candidate.keys;
  if (!keysRaw || typeof keysRaw !== 'object') return null;
  const keys = keysRaw as Record<string, unknown>;

  if (typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string') return null;
  const p256dh = keys.p256dh.trim();
  const auth = keys.auth.trim();
  const base64Pattern = /^[A-Za-z0-9\-_+/=]{10,256}$/;
  if (!base64Pattern.test(p256dh) || !base64Pattern.test(auth)) return null;

  return {
    endpoint,
    keys: { p256dh, auth },
  };
}

function sanitizeTime(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(val)) {
    return val;
  }
  return fallback;
}

function sanitizeTimezone(val: unknown): string {
  if (typeof val !== 'string' || val.trim().length === 0 || val.length > 80) {
    return 'UTC';
  }
  const tz = val.trim();
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz }).format(new Date());
    return tz;
  } catch {
    return 'UTC';
  }
}

export function sanitizeSchedule(raw: unknown): ReminderSchedule {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const completedTodayRaw = (
    input.completedToday && typeof input.completedToday === 'object' ? input.completedToday : {}
  ) as Record<string, unknown>;

  return {
    enabled: Boolean(input.enabled),
    morningEnabled: typeof input.morningEnabled === 'boolean' ? input.morningEnabled : true,
    morningTime: sanitizeTime(input.morningTime, '09:00'),
    winsNudgeEnabled: Boolean(input.winsNudgeEnabled),
    winsNudgeTime: sanitizeTime(input.winsNudgeTime, '14:00'),
    eveningEnabled: typeof input.eveningEnabled === 'boolean' ? input.eveningEnabled : true,
    eveningTime: sanitizeTime(input.eveningTime, '20:30'),
    timezone: sanitizeTimezone(input.timezone),
    completedDate:
      typeof input.completedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.completedDate)
        ? input.completedDate
        : '',
    completedToday: {
      morning: Boolean(completedTodayRaw.morning),
      evening: Boolean(completedTodayRaw.evening),
    },
  };
}

// --- Storage backend (Upstash / Vercel KV REST when configured, local disk + memory otherwise) ---

function getKvCredentials(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ''
  ).trim();
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ''
  ).trim();
  if (!url || !token) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    return { url: url.replace(/\/+$/, ''), token };
  } catch {
    return null;
  }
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
    throw new Error(`KV command failed (${res.status})`);
  }
  const data = (await res.json()) as { result?: unknown; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result;
}

const memorySubscriptions = new Map<string, StoredRecord>();
let loadedFromDisk = false;

function ensureDiskLoaded() {
  if (loadedFromDisk) return;
  loadedFromDisk = true;
  try {
    const { publicKeyHash } = getVapidConfig();
    if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) return;
    if (!fs.existsSync(STORE_FILE)) return;
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoreFileShape;
    if (!parsed || parsed.vapidPublicKeyHash !== publicKeyHash || !parsed.records) {
      return;
    }
    for (const [key, rec] of Object.entries(parsed.records)) {
      if (rec && rec.subscription && rec.authHashHex && rec.schedule) {
        memorySubscriptions.set(key, rec);
      }
    }
  } catch {
    // Ignore read failure in read-only serverless file systems
  }
}

function flushDiskBestEffort() {
  try {
    const { publicKeyHash } = getVapidConfig();
    if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const recordsObj: Record<string, StoredRecord> = {};
    for (const [k, v] of memorySubscriptions.entries()) {
      recordsObj[k] = v;
    }
    const payload: StoreFileShape = {
      vapidPublicKeyHash: publicKeyHash,
      records: recordsObj,
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(payload, null, 2), 'utf8');
  } catch {
    // Expected on read-only serverless environments like Vercel
  }
}

async function getRecord(id: string): Promise<StoredRecord | null> {
  if (getKvCredentials()) {
    const raw = await kvCommand(['GET', `${KV_RECORD_PREFIX}${id}`]);
    if (typeof raw !== 'string' || !raw) return null;
    try {
      return JSON.parse(raw) as StoredRecord;
    } catch {
      return null;
    }
  }
  ensureDiskLoaded();
  return memorySubscriptions.get(id) || null;
}

async function putRecord(record: StoredRecord): Promise<void> {
  if (getKvCredentials()) {
    await kvCommand(['SET', `${KV_RECORD_PREFIX}${record.id}`, JSON.stringify(record)]);
    await kvCommand(['SADD', KV_INDEX_KEY, record.id]);
    return;
  }
  ensureDiskLoaded();
  if (!memorySubscriptions.has(record.id) && memorySubscriptions.size >= MAX_SUBSCRIPTIONS) {
    const oldestKey = memorySubscriptions.keys().next().value;
    if (oldestKey) memorySubscriptions.delete(oldestKey);
  }
  memorySubscriptions.set(record.id, record);
  flushDiskBestEffort();
}

async function deleteRecord(id: string): Promise<void> {
  if (getKvCredentials()) {
    await kvCommand(['DEL', `${KV_RECORD_PREFIX}${id}`]);
    await kvCommand(['SREM', KV_INDEX_KEY, id]);
    return;
  }
  ensureDiskLoaded();
  memorySubscriptions.delete(id);
  flushDiskBestEffort();
}

async function listAllRecords(): Promise<StoredRecord[]> {
  if (getKvCredentials()) {
    const ids = await kvCommand(['SMEMBERS', KV_INDEX_KEY]);
    if (!Array.isArray(ids) || ids.length === 0) return [];
    const results: StoredRecord[] = [];
    for (const rawId of ids) {
      if (typeof rawId !== 'string') continue;
      const rec = await getRecord(rawId);
      if (rec) results.push(rec);
    }
    return results;
  }
  ensureDiskLoaded();
  return Array.from(memorySubscriptions.values());
}

export function isPersistentStoreConfigured(): boolean {
  return Boolean(getKvCredentials());
}

// --- Scheduling & Delivery ---

function getLocalDateAndMinutes(timezone: string, now = new Date()) {
  try {
    const dateFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const timeFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const localDate = dateFormatter.format(now);
    const timeStr = timeFormatter.format(now);
    const [hh, mm] = timeStr.split(':').map(Number);
    const nowMinutes = (hh === 24 ? 0 : hh) * 60 + mm;
    return { localDate, nowMinutes };
  } catch {
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    return {
      localDate: `${year}-${month}-${day}`,
      nowMinutes: now.getUTCHours() * 60 + now.getUTCMinutes(),
    };
  }
}

function parseHHMMToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function getPushCopyForSlot(slot: 'morning' | 'wins' | 'evening') {
  if (slot === 'morning') {
    return {
      title: 'Anchor · Morning Check-In',
      body: "Take 10 seconds to rate your energy and match today's pace.",
      tag: 'anchor-morning-push',
      url: '/?reminder=morning',
    };
  }
  if (slot === 'wins') {
    return {
      title: 'Anchor · Proof in Your Corner',
      body: "Pause for a moment—you've handled tough days before.",
      tag: 'anchor-wins-push',
      url: '/?reminder=wins',
    };
  }
  return {
    title: 'Anchor · Evening Wrap-Up',
    body: 'Take 2 quiet minutes to record one thing that worked before resting.',
    tag: 'anchor-evening-push',
    url: '/?reminder=evening',
  };
}

export async function deliverPush(
  record: StoredRecord,
  payload: { title: string; body: string; tag: string; url: string }
): Promise<{ ok: boolean; gone?: boolean; statusCode?: number }> {
  getVapidConfig();
  try {
    await webpush.sendNotification(record.subscription, JSON.stringify(payload), {
      TTL: 60 * 60,
      urgency: 'normal',
    });
    return { ok: true };
  } catch (err: unknown) {
    const statusCode =
      err && typeof err === 'object' && 'statusCode' in err
        ? Number((err as { statusCode?: unknown }).statusCode)
        : 0;
    if (statusCode === 404 || statusCode === 410) {
      await deleteRecord(record.id);
      return { ok: false, gone: true, statusCode };
    }
    return { ok: false, statusCode };
  }
}

export async function runPushSchedulerTick(): Promise<{ checked: number; sent: number }> {
  const now = new Date();
  const records = await listAllRecords();
  let sent = 0;

  for (const record of records) {
    const { schedule } = record;
    if (!schedule.enabled) continue;

    const { localDate, nowMinutes } = getLocalDateAndMinutes(schedule.timezone, now);
    let recordChanged = false;

    const slots: Array<{
      key: 'morning' | 'wins' | 'evening';
      active: boolean;
      time: string;
      completed: boolean;
    }> = [
      {
        key: 'morning',
        active: schedule.morningEnabled,
        time: schedule.morningTime,
        completed: schedule.completedDate === localDate && schedule.completedToday.morning,
      },
      {
        key: 'wins',
        active: schedule.winsNudgeEnabled,
        time: schedule.winsNudgeTime,
        completed: false,
      },
      {
        key: 'evening',
        active: schedule.eveningEnabled,
        time: schedule.eveningTime,
        completed: schedule.completedDate === localDate && schedule.completedToday.evening,
      },
    ];

    for (const slot of slots) {
      if (!slot.active) continue;
      if (record.lastSent[slot.key] === localDate) continue;

      const targetMinutes = parseHHMMToMinutes(slot.time);
      if (nowMinutes < targetMinutes || nowMinutes - targetMinutes > CATCH_UP_WINDOW_MINUTES) {
        continue;
      }

      record.lastSent[slot.key] = localDate;
      recordChanged = true;

      if (slot.completed) continue;

      const delivery = await deliverPush(record, getPushCopyForSlot(slot.key));
      if (delivery.ok) sent += 1;
      if (delivery.gone) {
        recordChanged = false;
        break;
      }
    }

    if (recordChanged) {
      await putRecord(record);
    }
  }

  return { checked: records.length, sent };
}

// --- Route Handlers (Shared between Express server.ts and Vercel Serverless /api/*) ---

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

export async function handlePublicKey(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  const { publicKey, configured } = getVapidConfig();
  res.status(200).json({
    publicKey,
    persistent: configured,
    kvConfigured: isPersistentStoreConfigured(),
  });
}

export async function handleSubscribe(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  const body = parseJsonBody(req.body);
  const validSub = validatePushSubscription(body.subscription);
  if (!validSub) {
    res.status(400).json({ error: 'Invalid push subscription payload.' });
    return;
  }

  const schedule = sanitizeSchedule(body.schedule);
  const id = hashSha256Hex(validSub.endpoint);
  const authHashHex = hashSha256Hex(validSub.keys.auth);

  const existing = await getRecord(id);
  const nextRecord: StoredRecord = {
    id,
    authHashHex,
    subscription: validSub,
    schedule,
    lastSent: existing?.lastSent || { morning: '', wins: '', evening: '' },
    updatedAt: new Date().toISOString(),
  };

  await putRecord(nextRecord);
  res.status(200).json({ ok: true });
}

export async function handleUnsubscribe(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  const body = parseJsonBody(req.body);
  const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
  const authKey = typeof body.authKey === 'string' ? body.authKey.trim() : '';

  if (!endpoint || !authKey) {
    res.status(400).json({ error: 'Missing subscription credentials.' });
    return;
  }

  const id = hashSha256Hex(endpoint);
  const existing = await getRecord(id);
  if (!existing) {
    res.status(200).json({ ok: true });
    return;
  }

  if (!timingSafeHexEqual(hashSha256Hex(authKey), existing.authHashHex)) {
    res.status(401).json({ error: 'Unauthorized push subscription request.' });
    return;
  }

  await deleteRecord(id);
  res.status(200).json({ ok: true });
}

export async function handleTestPush(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  const body = parseJsonBody(req.body);
  const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
  const authKey = typeof body.authKey === 'string' ? body.authKey.trim() : '';
  const rawDelay = Number(body.delaySeconds ?? 0);
  const delaySeconds = Number.isFinite(rawDelay)
    ? Math.max(0, Math.min(15, Math.round(rawDelay)))
    : 0;

  if (!endpoint || !authKey) {
    res.status(400).json({ error: 'Missing push subscription credentials.' });
    return;
  }

  const id = hashSha256Hex(endpoint);
  const record = await getRecord(id);
  if (!record || !timingSafeHexEqual(hashSha256Hex(authKey), record.authHashHex)) {
    res.status(401).json({ error: 'Push subscription not recognized on this server.' });
    return;
  }

  const payload = {
    title: 'Anchor · Background Push Ready',
    body:
      delaySeconds > 0
        ? 'This arrived via background Web Push—daily reminders work even when Anchor is closed.'
        : 'Background Web Push is active on this device.',
    tag: 'anchor-push-test',
    url: '/?reminder=morning',
  };

  if (delaySeconds > 0) {
    await new Promise((resolve) => setTimeout(resolve, delaySeconds * 1000));
  }

  const result = await deliverPush(record, payload);
  if (!result.ok) {
    res.status(result.gone ? 410 : 502).json({
      error: result.gone
        ? 'Push subscription expired. Please re-enable background push.'
        : 'Push service declined delivery.',
    });
    return;
  }

  res.status(200).json({ ok: true, scheduledInSeconds: delaySeconds });
}

export async function handleCronPush(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const expectedSecret = process.env.CRON_SECRET?.trim() || '';
  if (!expectedSecret) {
    res.status(503).json({ error: 'CRON_SECRET is not configured on the server.' });
    return;
  }

  const authHeaderRaw = req.headers.authorization;
  const authHeader = Array.isArray(authHeaderRaw) ? authHeaderRaw[0] : authHeaderRaw || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const providedSecret = match ? match[1].trim() : '';

  if (!timingSafeStringEqual(providedSecret, expectedSecret)) {
    res.status(401).json({ error: 'Unauthorized cron request.' });
    return;
  }

  const summary = await runPushSchedulerTick();
  res.status(200).json({ ok: true, ...summary });
}
