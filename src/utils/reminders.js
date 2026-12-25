import { getTodayDateString } from '../data/seedData.js';

export const REMINDERS_STORAGE_KEY = 'anchor_reminders_v1';

export const DEFAULT_REMINDERS_CONFIG = {
  enabled: false,
  morningEnabled: true,
  morningTime: '09:00',
  winsNudgeEnabled: false,
  winsNudgeTime: '14:00',
  eveningEnabled: true,
  eveningTime: '20:30',
  lastFired: {
    morning: '',
    wins: '',
    evening: '',
  },
  dismissedDueDate: {
    morning: '',
    wins: '',
    evening: '',
  },
};

function sanitizeTime(val, fallback) {
  if (typeof val === 'string' && /^\d{2}:\d{2}$/.test(val)) {
    const [hh, mm] = val.split(':').map(Number);
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) return val;
  }
  return fallback;
}

export function loadRemindersConfig() {
  try {
    const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_REMINDERS_CONFIG));
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return JSON.parse(JSON.stringify(DEFAULT_REMINDERS_CONFIG));
    }
    return {
      enabled: Boolean(parsed.enabled),
      morningEnabled:
        typeof parsed.morningEnabled === 'boolean' ? parsed.morningEnabled : true,
      morningTime: sanitizeTime(parsed.morningTime, '09:00'),
      winsNudgeEnabled: Boolean(parsed.winsNudgeEnabled),
      winsNudgeTime: sanitizeTime(parsed.winsNudgeTime, '14:00'),
      eveningEnabled:
        typeof parsed.eveningEnabled === 'boolean' ? parsed.eveningEnabled : true,
      eveningTime: sanitizeTime(parsed.eveningTime, '20:30'),
      lastFired: {
        morning: String(parsed.lastFired?.morning || ''),
        wins: String(parsed.lastFired?.wins || ''),
        evening: String(parsed.lastFired?.evening || ''),
      },
      dismissedDueDate: {
        morning: String(parsed.dismissedDueDate?.morning || ''),
        wins: String(parsed.dismissedDueDate?.wins || ''),
        evening: String(parsed.dismissedDueDate?.evening || ''),
      },
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_REMINDERS_CONFIG));
  }
}

export function saveRemindersConfig(config) {
  try {
    window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function isNotificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission() {
  if (!isNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

export function isInEmbeddedFrame() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function requestNotificationPermission() {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const result = await window.Notification.requestPermission();
    return result;
  } catch {
    return getNotificationPermission();
  }
}

export async function showAnchorNotification({ title, body, tag = 'anchor-daily', url = '/' }) {
  if (!isNotificationSupported()) {
    return { ok: false, reason: 'unsupported' };
  }
  if (window.Notification.permission !== 'granted') {
    return { ok: false, reason: window.Notification.permission };
  }

  const options = {
    body,
    tag,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    renotify: false,
    data: { url },
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(() => resolve(null), 900)),
      ]);
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, options);
        return { ok: true, via: 'service-worker' };
      }
    }
  } catch {
    // Fall back to direct window Notification below
  }

  try {
    const notif = new window.Notification(title, options);
    notif.onclick = () => {
      try {
        window.focus();
        notif.close();
      } catch {
        // Ignore focus restriction
      }
    };
    return { ok: true, via: 'window' };
  } catch {
    return { ok: false, reason: 'blocked' };
  }
}

export function formatTimeLabel(time24) {
  if (!time24 || !/^\d{2}:\d{2}$/.test(time24)) return time24 || '';
  const [hhStr, mmStr] = time24.split(':');
  const hh = Number(hhStr);
  const period = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${mmStr} ${period}`;
}

export function buildDailyReminderCopy(slot, { wins = [], tasks = [] } = {}) {
  const openTasks = tasks.filter((t) => t.status === 'todo');
  const pinnedWin = wins.find((w) => w.pinned) || wins[0];

  if (slot === 'morning') {
    const lowCount = openTasks.filter((t) => t.energyNeeded === 'Low').length;
    const hint =
      openTasks.length === 0
        ? 'Check in with your energy first—rest and pacing count.'
        : lowCount > 0
          ? `Rate your energy to match today's focus (${lowCount} gentle low-energy step${lowCount === 1 ? '' : 's'} ready).`
          : `Take 10 seconds to check your energy and pick one realistic move.`;

    return {
      title: 'Anchor · Morning Check-In',
      body: hint,
      actionLabel: 'Check In Now',
    };
  }

  if (slot === 'wins') {
    return {
      title: 'Anchor · Proof in Your Corner',
      body: pinnedWin
        ? `Remember: "${pinnedWin.title}". You've handled tough days before.`
        : 'Pause for a moment and notice one small thing that went right today.',
      actionLabel: 'Open Wins',
    };
  }

  return {
    title: 'Anchor · Evening Wrap-Up',
    body: 'Take 2 quiet minutes to record one thing that worked today before resting.',
    actionLabel: 'Wrap Up Day',
  };
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatIcsLocalDateTime(dateStr, time24) {
  const cleanDate = dateStr.replace(/-/g, '');
  const [hh, mm] = time24.split(':');
  return `${cleanDate}T${pad2(hh)}${pad2(mm)}00`;
}

function formatIcsUtcStamp(d = new Date()) {
  return (
    d.getUTCFullYear() +
    pad2(d.getUTCMonth() + 1) +
    pad2(d.getUTCDate()) +
    'T' +
    pad2(d.getUTCHours()) +
    pad2(d.getUTCMinutes()) +
    pad2(d.getUTCSeconds()) +
    'Z'
  );
}

export function downloadCalendarRemindersIcs(config) {
  const today = getTodayDateString();
  const stamp = formatIcsUtcStamp();
  const events = [];

  if (config.morningEnabled) {
    events.push({
      uid: 'anchor-morning-checkin@anchor.app',
      summary: 'Anchor: Morning Energy Check-In',
      description:
        'Take 10 seconds to rate your energy and match your expectations for today.',
      time: config.morningTime,
    });
  }

  if (config.winsNudgeEnabled) {
    events.push({
      uid: 'anchor-wins-grounding@anchor.app',
      summary: 'Anchor: Midday Wins Check',
      description:
        'Look at one past win in your corner and reset your pace without guilt.',
      time: config.winsNudgeTime,
    });
  }

  if (config.eveningEnabled) {
    events.push({
      uid: 'anchor-evening-wrapup@anchor.app',
      summary: 'Anchor: Evening Wrap-Up (2 min)',
      description:
        'Record one thing that worked today and close out calmly before resting.',
      time: config.eveningTime,
    });
  }

  if (events.length === 0) return false;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Anchor Life Planner//Daily Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  events.forEach((ev) => {
    const dtStart = formatIcsLocalDateTime(today, ev.time);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${dtStart}`,
      'DURATION:PT10M',
      'RRULE:FREQ=DAILY',
      `SUMMARY:${ev.summary}`,
      `DESCRIPTION:${ev.description}`,
      'BEGIN:VALARM',
      'TRIGGER:PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${ev.summary}`,
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'anchor-daily-reminders.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
