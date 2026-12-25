import { useEffect } from 'react';
import { Bell, Calendar, Send, Smartphone, Sun, Award, Moon, X } from 'lucide-react';
import { downloadCalendarRemindersIcs, formatTimeLabel } from '../utils/reminders.js';

function SwitchToggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-amber-400' : 'bg-white/[0.12]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-5 w-5 transform rounded-full bg-[#050507] transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export default function RemindersSheet({
  isOpen,
  onClose,
  config,
  onUpdateConfig,
  permission,
  notificationSupported,
  pushSupported,
  pushSubscribed,
  pushBusy,
  iosNeedsHomeScreen,
  isEmbedded,
  onEnableWithPermission,
  onEnableBackgroundPush,
  onDisableBackgroundPush,
  onSendTestNotification,
  onSendBackgroundTestPush,
  onShowToast,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleToggleMaster = async (nextEnabled) => {
    if (nextEnabled) {
      await onEnableWithPermission();
      onShowToast({ message: 'Daily reminders enabled.' }, 3000);
    } else {
      onUpdateConfig({ enabled: false });
      onShowToast({ message: 'Daily reminders paused.' }, 2800);
    }
  };

  const handleExportCalendar = () => {
    const exported = downloadCalendarRemindersIcs(config);
    if (exported) {
      onShowToast({ message: 'Calendar reminders (.ics) downloaded.' }, 3600);
    } else {
      onShowToast({ message: 'Enable at least one reminder slot first.' }, 3200);
    }
  };

  const slots = [
    {
      key: 'morning',
      title: 'Morning Energy Check-In',
      detail: 'Skips automatically if you already checked in today',
      enabledField: 'morningEnabled',
      timeField: 'morningTime',
      Icon: Sun,
      accent: 'text-amber-300 bg-amber-400/10',
    },
    {
      key: 'wins',
      title: 'Midday Wins Grounding',
      detail: 'Surfaces one real win in your corner',
      enabledField: 'winsNudgeEnabled',
      timeField: 'winsNudgeTime',
      Icon: Award,
      accent: 'text-orange-300 bg-orange-400/10',
    },
    {
      key: 'evening',
      title: 'Evening Wrap-Up',
      detail: '2-minute closeout prompt before rest',
      enabledField: 'eveningEnabled',
      timeField: 'eveningTime',
      Icon: Moon,
      accent: 'text-teal-300 bg-teal-400/10',
    },
  ];

  const permissionStatusText =
    pushSubscribed && permission === 'granted'
      ? 'Background lock-screen push active—alerts arrive even when Anchor is closed.'
      : permission === 'granted'
        ? 'Browser notifications allowed on this device.'
        : permission === 'denied'
          ? isEmbedded
            ? 'Push alerts are blocked inside embedded previews—open Anchor directly in your phone browser, or add Calendar alarms below.'
            : 'Browser notifications are blocked in site settings. Calendar (.ics) & in-app prompts still work.'
          : iosNeedsHomeScreen
            ? 'On iPhone, tap Share then Add to Home Screen first to unlock background lock-screen push alerts.'
            : !notificationSupported
              ? 'Web notifications are unavailable here—use in-app prompts or Calendar (.ics) below.'
              : 'Allow notifications so Anchor can reach your lock screen automatically.';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminders-sheet-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/[0.1] bg-[#111114] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 id="reminders-sheet-title" className="font-display text-lg font-semibold text-[#f4f4f5]">
              Daily Reminders
            </h2>
            <p className="text-xs text-[#a1a1aa]">
              Background phone push + optional Calendar alarms synced to your schedule
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily reminders"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#71717a] hover:bg-white/[0.06] hover:text-[#f4f4f5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 divide-y divide-white/[0.08]">
          {/* Master Toggle & Background Push */}
          <section className="pb-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-[#f4f4f5]">Daily Check-In &amp; Wrap-Up Alerts</p>
                <p className="text-xs leading-relaxed text-[#a1a1aa]">{permissionStatusText}</p>
              </div>
              <SwitchToggle
                checked={config.enabled}
                onChange={handleToggleMaster}
                label="Toggle daily reminders"
              />
            </div>

            {pushSupported && !iosNeedsHomeScreen && permission !== 'denied' && (
              <div className="flex flex-wrap items-center gap-2">
                {pushSubscribed ? (
                  <>
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={() => onSendBackgroundTestPush(5)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-amber-400/15 px-4 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/25 disabled:opacity-50"
                    >
                      <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{pushBusy ? 'Scheduling...' : 'Test Lock-Screen Push (5s)'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={onDisableBackgroundPush}
                      className="inline-flex min-h-[40px] items-center rounded-full px-3.5 py-2 text-xs font-medium text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] disabled:opacity-50"
                    >
                      Pause Push
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={onEnableBackgroundPush}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-amber-400/15 px-4 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/25 disabled:opacity-50"
                  >
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{pushBusy ? 'Connecting...' : 'Enable Background Phone Push'}</span>
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Daily Schedule Slots */}
          <section className="py-4 divide-y divide-white/[0.06]">
            {slots.map((slot) => {
              const SlotIcon = slot.Icon;
              const slotEnabled = config[slot.enabledField];
              const slotTime = config[slot.timeField];

              return (
                <div key={slot.key} className="py-3.5 first:pt-1 last:pb-1 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${slot.accent}`}>
                        <SlotIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#f4f4f5]">{slot.title}</p>
                        <p className="text-xs text-[#71717a]">{slot.detail}</p>
                      </div>
                    </div>
                    <SwitchToggle
                      checked={slotEnabled}
                      onChange={(val) => onUpdateConfig({ [slot.enabledField]: val })}
                      label={`Toggle ${slot.title}`}
                    />
                  </div>

                  {slotEnabled && (
                    <div className="flex items-center justify-between pl-12">
                      <label htmlFor={`reminder-time-${slot.key}`} className="text-xs text-[#a1a1aa]">
                        Remind me around{' '}
                        <span className="font-mono-num text-[#e4e4e7]">
                          {formatTimeLabel(slotTime)}
                        </span>
                      </label>
                      <input
                        id={`reminder-time-${slot.key}`}
                        type="time"
                        value={slotTime}
                        onChange={(e) => {
                          if (e.target.value) {
                            onUpdateConfig({ [slot.timeField]: e.target.value });
                          }
                        }}
                        className="font-mono-num rounded-full border border-white/[0.1] bg-[#09090b] px-3 py-1 text-xs text-[#f4f4f5] focus:border-white/25 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          {/* Actions: Immediate Test & Calendar Export */}
          <section className="pt-5 space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={onSendTestNotification}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-white/[0.07] px-4 py-2.5 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.13] whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                <span>Send Test Alert</span>
              </button>

              <button
                type="button"
                onClick={handleExportCalendar}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#f4f4f5] px-4 py-2.5 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 whitespace-nowrap"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add to Calendar (.ics)</span>
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-[#71717a]">
              Tip: Background Push delivers alerts straight from Anchor when installed; adding the Calendar (.ics) file gives you a second offline-proof alarm layer in Apple or Google Calendar.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
