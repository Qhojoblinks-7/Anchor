import { getTodayDateString } from '../data/seedData.js';
import { getNotificationPermission, requestNotificationPermission } from './reminders.js';

export function isWebPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isIOSNeedsHomeScreenInstall() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIOSDevice =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  if (!isIOSDevice) return false;
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  return !isStandalone;
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBuffersEqual(bufA, bufB) {
  if (!bufA || !bufB) return false;
  const a = new Uint8Array(bufA);
  const b = new Uint8Array(bufB);
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function getLocalTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

function buildSchedulePayload(config, { hasCheckedInToday = false, hasWrappedUpToday = false } = {}) {
  return {
    enabled: Boolean(config?.enabled),
    morningEnabled: Boolean(config?.morningEnabled),
    morningTime: config?.morningTime || '09:00',
    winsNudgeEnabled: Boolean(config?.winsNudgeEnabled),
    winsNudgeTime: config?.winsNudgeTime || '14:00',
    eveningEnabled: Boolean(config?.eveningEnabled),
    eveningTime: config?.eveningTime || '20:30',
    timezone: getLocalTimezone(),
    completedDate: getTodayDateString(),
    completedToday: {
      morning: Boolean(hasCheckedInToday),
      evening: Boolean(hasWrappedUpToday),
    },
  };
}

async function getReadyServiceWorkerRegistration(timeoutMs = 3000) {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
  } catch {
    return null;
  }
}

export async function fetchVapidPublicKey() {
  const res = await fetch('/api/push/public-key', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Unable to fetch push configuration.');
  }
  const data = await res.json();
  if (!data || typeof data.publicKey !== 'string' || !data.publicKey) {
    throw new Error('Invalid push configuration received.');
  }
  return data;
}

export async function getExistingPushSubscription() {
  if (!isWebPushSupported()) return null;
  const reg = await getReadyServiceWorkerRegistration(2000);
  if (!reg || !reg.pushManager) return null;
  try {
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

async function registerSubscriptionWithServer(subscription, schedule) {
  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subscription: subscription.toJSON(),
      schedule,
    }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || 'Failed to save background push schedule.');
  }
}

export async function ensureWebPushSubscription({
  config,
  hasCheckedInToday = false,
  hasWrappedUpToday = false,
  requestPermissionIfDefault = true,
}) {
  if (!isWebPushSupported()) {
    return { ok: false, reason: 'unsupported' };
  }

  let perm = getNotificationPermission();
  if (perm === 'default' && requestPermissionIfDefault) {
    perm = await requestNotificationPermission();
  }
  if (perm !== 'granted') {
    return { ok: false, reason: perm };
  }

  const reg = await getReadyServiceWorkerRegistration(4000);
  if (!reg || !reg.pushManager) {
    return { ok: false, reason: 'no-service-worker' };
  }

  try {
    const { publicKey } = await fetchVapidPublicKey();
    const expectedKey = urlBase64ToUint8Array(publicKey);

    let subscription = await reg.pushManager.getSubscription();
    if (subscription && subscription.options?.applicationServerKey) {
      const sameKey = arrayBuffersEqual(
        subscription.options.applicationServerKey,
        expectedKey.buffer
      );
      if (!sameKey) {
        await subscription.unsubscribe().catch(() => false);
        subscription = null;
      }
    }

    if (!subscription) {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: expectedKey,
      });
    }

    const schedule = buildSchedulePayload(config, {
      hasCheckedInToday,
      hasWrappedUpToday,
    });
    await registerSubscriptionWithServer(subscription, schedule);
    return { ok: true, subscription };
  } catch (err) {
    return {
      ok: false,
      reason: 'subscribe-failed',
      message: err?.message || 'Could not subscribe to background push.',
    };
  }
}

export async function syncScheduleIfSubscribed({
  config,
  hasCheckedInToday = false,
  hasWrappedUpToday = false,
}) {
  if (!isWebPushSupported()) return false;
  if (getNotificationPermission() !== 'granted') return false;

  const reg = await getReadyServiceWorkerRegistration(2500);
  if (!reg || !reg.pushManager) return false;

  try {
    const existing = await reg.pushManager.getSubscription();
    if (!existing) return false;

    const { publicKey } = await fetchVapidPublicKey();
    const expectedKey = urlBase64ToUint8Array(publicKey);
    const sameKey =
      existing.options?.applicationServerKey &&
      arrayBuffersEqual(existing.options.applicationServerKey, expectedKey.buffer);

    let activeSub = existing;
    if (!sameKey) {
      await existing.unsubscribe().catch(() => false);
      activeSub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: expectedKey,
      });
    }

    const schedule = buildSchedulePayload(config, {
      hasCheckedInToday,
      hasWrappedUpToday,
    });
    await registerSubscriptionWithServer(activeSub, schedule);
    return true;
  } catch {
    return false;
  }
}

export async function unsubscribeWebPush() {
  const existing = await getExistingPushSubscription();
  if (!existing) return true;

  const json = existing.toJSON();
  const endpoint = json?.endpoint || '';
  const authKey = json?.keys?.auth || '';

  try {
    if (endpoint && authKey) {
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint, authKey }),
      });
    }
  } catch {
    // Still unsubscribe browser locally
  }

  return existing.unsubscribe().catch(() => false);
}

export async function sendServerTestPush(delaySeconds = 0) {
  const existing = await getExistingPushSubscription();
  if (!existing) {
    return { ok: false, error: 'Background push is not active on this device yet.' };
  }

  const json = existing.toJSON();
  const endpoint = json?.endpoint || '';
  const authKey = json?.keys?.auth || '';
  if (!endpoint || !authKey) {
    return { ok: false, error: 'Invalid device push subscription.' };
  }

  try {
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ endpoint, authKey, delaySeconds }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.error || 'Could not deliver background push.' };
    }
    return { ok: true, scheduledInSeconds: data.scheduledInSeconds || 0 };
  } catch {
    return { ok: false, error: 'Network error while reaching push server.' };
  }
}
