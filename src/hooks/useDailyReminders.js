import { useCallback, useEffect, useMemo, useState } from 'react';
import { getTodayDateString } from '../data/seedData.js';
import {
  buildDailyReminderCopy,
  getNotificationPermission,
  isInEmbeddedFrame,
  isNotificationSupported,
  loadRemindersConfig,
  requestNotificationPermission,
  saveRemindersConfig,
  showAnchorNotification,
} from '../utils/reminders.js';
import {
  ensureWebPushSubscription,
  isIOSNeedsHomeScreenInstall,
  isWebPushSupported,
  sendServerTestPush,
  syncScheduleIfSubscribed,
  unsubscribeWebPush,
} from '../utils/webPush.js';

function isTimeReached(targetHHMM, now = new Date()) {
  if (!targetHHMM || !/^\d{2}:\d{2}$/.test(targetHHMM)) return false;
  const [targetH, targetM] = targetHHMM.split(':').map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = targetH * 60 + targetM;
  return nowMinutes >= targetMinutes;
}

function getLocalDateFromIso(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch {
    return '';
  }
}

export function useDailyReminders({ wins, tasks, checkIns, onShowToast }) {
  const [config, setConfig] = useState(() => loadRemindersConfig());
  const [permission, setPermission] = useState(() => getNotificationPermission());
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  const pushSupported = isWebPushSupported();
  const iosNeedsHomeScreen = isIOSNeedsHomeScreenInstall();

  useEffect(() => {
    saveRemindersConfig(config);
  }, [config]);

  const refreshPermission = useCallback(() => {
    setPermission(getNotificationPermission());
  }, []);

  const hasCheckedInToday = useMemo(() => {
    const today = getTodayDateString();
    return (checkIns || []).some((ci) => getLocalDateFromIso(ci.timestamp) === today);
  }, [checkIns]);

  const hasWrappedUpToday = useMemo(() => {
    const today = getTodayDateString();
    return (wins || []).some(
      (w) => w.date === today && w.proofNote === 'Evening wrap-up reflection'
    );
  }, [wins]);

  const updateConfig = useCallback((updater) => {
    setConfig((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
  }, []);

  // Sync schedule & completion flags with backend Web Push server whenever subscribed
  useEffect(() => {
    if (!pushSupported) return undefined;
    let cancelled = false;
    syncScheduleIfSubscribed({
      config,
      hasCheckedInToday,
      hasWrappedUpToday,
    }).then((active) => {
      if (!cancelled) {
        setPushSubscribed(active);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pushSupported, config, hasCheckedInToday, hasWrappedUpToday]);

  const enableBackgroundPush = useCallback(async () => {
    setPushBusy(true);
    try {
      const result = await ensureWebPushSubscription({
        config: { ...config, enabled: true },
        hasCheckedInToday,
        hasWrappedUpToday,
        requestPermissionIfDefault: true,
      });
      setPermission(getNotificationPermission());
      if (result.ok) {
        setPushSubscribed(true);
        updateConfig({ enabled: true });
        if (onShowToast) {
          onShowToast(
            { message: 'Background lock-screen push enabled on this device.' },
            3600
          );
        }
        return result;
      }

      if (onShowToast) {
        const msg =
          result.reason === 'denied'
            ? 'Notifications are blocked in site settings—use Calendar (.ics) below for phone alarms.'
            : iosNeedsHomeScreen
              ? 'On iPhone, add Anchor to your Home Screen first to enable background push.'
              : result.message || 'Could not enable background push right now.';
        onShowToast({ message: msg }, 4500);
      }
      return result;
    } finally {
      setPushBusy(false);
    }
  }, [config, hasCheckedInToday, hasWrappedUpToday, iosNeedsHomeScreen, onShowToast, updateConfig]);

  const disableBackgroundPush = useCallback(async () => {
    setPushBusy(true);
    try {
      await unsubscribeWebPush();
      setPushSubscribed(false);
      if (onShowToast) {
        onShowToast({ message: 'Background push paused on this device.' }, 3000);
      }
    } finally {
      setPushBusy(false);
    }
  }, [onShowToast]);

  const enableWithPermission = useCallback(async () => {
    const perm = await requestNotificationPermission();
    setPermission(perm);
    updateConfig({ enabled: true });

    if (perm === 'granted' && pushSupported) {
      const res = await ensureWebPushSubscription({
        config: { ...config, enabled: true },
        hasCheckedInToday,
        hasWrappedUpToday,
        requestPermissionIfDefault: false,
      });
      if (res.ok) {
        setPushSubscribed(true);
      }
    }
    return perm;
  }, [config, hasCheckedInToday, hasWrappedUpToday, pushSupported, updateConfig]);

  const sendTestNotification = useCallback(async () => {
    let currentPerm = getNotificationPermission();
    if (currentPerm === 'default') {
      currentPerm = await requestNotificationPermission();
      setPermission(currentPerm);
    }

    const copy = buildDailyReminderCopy('morning', { wins, tasks });
    if (currentPerm === 'granted') {
      const res = await showAnchorNotification({
        title: 'Anchor · Test Reminder',
        body: copy.body,
        tag: 'anchor-test-reminder',
      });
      if (res.ok) {
        if (onShowToast) {
          onShowToast({ message: 'Test notification sent.' }, 3200);
        }
        return { ok: true };
      }
    }

    if (onShowToast) {
      onShowToast(
        {
          message:
            currentPerm === 'denied'
              ? 'Browser notifications are blocked here—in-app reminders & Calendar (.ics) still work.'
              : 'Open Anchor in your phone browser tab to allow OS push alerts.',
        },
        4500
      );
    }
    return { ok: false, permission: currentPerm };
  }, [wins, tasks, onShowToast]);

  const sendBackgroundTestPush = useCallback(
    async (delaySeconds = 5) => {
      setPushBusy(true);
      try {
        if (!pushSubscribed) {
          const subRes = await ensureWebPushSubscription({
            config: { ...config, enabled: true },
            hasCheckedInToday,
            hasWrappedUpToday,
            requestPermissionIfDefault: true,
          });
          setPermission(getNotificationPermission());
          if (!subRes.ok) {
            if (onShowToast) {
              onShowToast(
                {
                  message:
                    subRes.reason === 'denied'
                      ? 'Notifications are blocked here—use Calendar (.ics) for phone alarms.'
                      : iosNeedsHomeScreen
                        ? 'Install Anchor to your iPhone Home Screen first to receive lock-screen push.'
                        : subRes.message || 'Enable background push first to run a lock-screen test.',
                },
                4500
              );
            }
            return subRes;
          }
          setPushSubscribed(true);
        }

        if (delaySeconds > 0 && onShowToast) {
          onShowToast(
            {
              message: `Sending lock-screen push in ${delaySeconds}s—you can lock or minimize your screen now.`,
            },
            5000
          );
        }

        const res = await sendServerTestPush(delaySeconds);
        if (res.ok) {
          if (delaySeconds === 0 && onShowToast) {
            onShowToast({ message: 'Background push sent.' }, 4000);
          }
        } else if (onShowToast) {
          onShowToast({ message: res.error || 'Could not send background push.' }, 4000);
        }
        return res;
      } finally {
        setPushBusy(false);
      }
    },
    [
      pushSubscribed,
      config,
      hasCheckedInToday,
      hasWrappedUpToday,
      iosNeedsHomeScreen,
      onShowToast,
    ]
  );

  // Foreground fallback evaluator while app is open
  useEffect(() => {
    if (!config.enabled) return undefined;

    const evaluateReminders = async () => {
      const now = new Date();
      const today = getTodayDateString();
      const currentPerm = getNotificationPermission();
      setPermission(currentPerm);

      const slots = [
        {
          key: 'morning',
          active: config.morningEnabled,
          time: config.morningTime,
          alreadyCompleted: hasCheckedInToday,
        },
        {
          key: 'wins',
          active: config.winsNudgeEnabled,
          time: config.winsNudgeTime,
          alreadyCompleted: false,
        },
        {
          key: 'evening',
          active: config.eveningEnabled,
          time: config.eveningTime,
          alreadyCompleted: hasWrappedUpToday,
        },
      ];

      for (const slot of slots) {
        if (!slot.active) continue;
        if (config.lastFired?.[slot.key] === today) continue;
        if (!isTimeReached(slot.time, now)) continue;

        if (slot.alreadyCompleted) {
          updateConfig((prev) => ({
            ...prev,
            lastFired: { ...prev.lastFired, [slot.key]: today },
          }));
          continue;
        }

        if (currentPerm === 'granted') {
          const copy = buildDailyReminderCopy(slot.key, { wins, tasks });
          const result = await showAnchorNotification({
            title: copy.title,
            body: copy.body,
            tag: `anchor-${slot.key}-${today}`,
          });
          if (result.ok) {
            updateConfig((prev) => ({
              ...prev,
              lastFired: { ...prev.lastFired, [slot.key]: today },
            }));
          }
        }
      }
    };

    evaluateReminders();
    const timer = setInterval(evaluateReminders, 30000);
    const handleFocus = () => evaluateReminders();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') evaluateReminders();
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    config.enabled,
    config.morningEnabled,
    config.morningTime,
    config.winsNudgeEnabled,
    config.winsNudgeTime,
    config.eveningEnabled,
    config.eveningTime,
    config.lastFired,
    hasCheckedInToday,
    hasWrappedUpToday,
    wins,
    tasks,
    updateConfig,
  ]);

  const dueReminder = useMemo(() => {
    if (!config.enabled) return null;
    const now = new Date();
    const today = getTodayDateString();

    if (
      config.eveningEnabled &&
      !hasWrappedUpToday &&
      config.dismissedDueDate?.evening !== today &&
      isTimeReached(config.eveningTime, now)
    ) {
      return {
        slot: 'evening',
        ...buildDailyReminderCopy('evening', { wins, tasks }),
      };
    }

    if (
      config.winsNudgeEnabled &&
      config.dismissedDueDate?.wins !== today &&
      isTimeReached(config.winsNudgeTime, now)
    ) {
      return {
        slot: 'wins',
        ...buildDailyReminderCopy('wins', { wins, tasks }),
      };
    }

    if (
      config.morningEnabled &&
      !hasCheckedInToday &&
      config.dismissedDueDate?.morning !== today &&
      isTimeReached(config.morningTime, now)
    ) {
      return {
        slot: 'morning',
        ...buildDailyReminderCopy('morning', { wins, tasks }),
      };
    }

    return null;
  }, [
    config.enabled,
    config.morningEnabled,
    config.morningTime,
    config.winsNudgeEnabled,
    config.winsNudgeTime,
    config.eveningEnabled,
    config.eveningTime,
    config.dismissedDueDate,
    hasCheckedInToday,
    hasWrappedUpToday,
    wins,
    tasks,
  ]);

  const dismissDueReminder = useCallback(
    (slot) => {
      const today = getTodayDateString();
      updateConfig((prev) => ({
        ...prev,
        dismissedDueDate: {
          ...prev.dismissedDueDate,
          [slot]: today,
        },
      }));
    },
    [updateConfig]
  );

  return {
    config,
    updateConfig,
    permission,
    notificationSupported: isNotificationSupported(),
    pushSupported,
    pushSubscribed,
    pushBusy,
    iosNeedsHomeScreen,
    isEmbedded: isInEmbeddedFrame(),
    refreshPermission,
    enableWithPermission,
    enableBackgroundPush,
    disableBackgroundPush,
    sendTestNotification,
    sendBackgroundTestPush,
    dueReminder,
    dismissDueReminder,
  };
}
