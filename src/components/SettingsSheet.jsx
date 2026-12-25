import { useEffect, useRef, useState } from 'react';
import {
  X,
  Download,
  Upload,
  RotateCcw,
  LogIn,
  LogOut,
  Smartphone,
  Copy,
  Check,
  Share,
  Bell,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.js';

export default function SettingsSheet({
  isOpen,
  onClose,
  user,
  isCloudSynced,
  onSignIn,
  onSignOut,
  onExportBackup,
  onImportBackup,
  onResetDemoData,
  remindersEnabled,
  onOpenReminders,
}) {
  const fileInputRef = useRef(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (!isOpen) return undefined;
    setConfirmingReset(false);
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onImportBackup(file);
    e.target.value = '';
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-sheet-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/[0.1] bg-[#111114] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <div>
            <h2 id="settings-sheet-title" className="font-display text-lg font-semibold text-[#f4f4f5]">
              Account &amp; App Settings
            </h2>
            <p className="text-xs text-[#a1a1aa]">
              Cloud sync, mobile home-screen install, and backups
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#71717a] hover:bg-white/[0.06] hover:text-[#f4f4f5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 divide-y divide-white/[0.08]">
          {/* Section 1: Cloud Sync */}
          <section className="pb-5 space-y-3">
            <h3 className="text-xs font-medium text-[#a1a1aa]">Cloud Sync</h3>
            {isCloudSynced && user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL && (
                    <img
                      src={user.photoURL}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-9 w-9 rounded-full object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#f4f4f5]">
                      {user.displayName || 'Anchor Account'}
                    </p>
                    <p className="truncate text-xs text-[#71717a]">
                      {user.email || 'Synced to Anchor Backend'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/[0.07] px-3.5 py-2 text-xs font-medium text-[#d4d4d8] hover:bg-white/[0.12] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-relaxed text-[#a1a1aa]">
                  Saving locally on this device. Sign in or create an Anchor account to sync across phone and desktop and collaborate with your life partner.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSignIn();
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#f4f4f5] px-4 py-2 text-xs font-semibold text-[#050507] hover:bg-amber-200 whitespace-nowrap shrink-0"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign In / Register</span>
                </button>
              </div>
            )}
          </section>

          {/* Section 2: Install on Phone */}
          <section className="py-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-[#a1a1aa]">Use as a Phone App</h3>
              {isInstalled && (
                <span className="text-xs font-medium text-emerald-300">Installed</span>
              )}
            </div>

            {isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400/90 via-orange-400/90 to-amber-300/90 px-4 py-2.5 text-xs font-semibold text-[#050507] transition-opacity hover:opacity-90"
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>Install Anchor App Now</span>
              </button>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs leading-relaxed text-[#a1a1aa]">
                  Open Anchor directly in your phone&apos;s browser (outside any embedded preview) to install it on your home screen:
                </p>
                <ul className="space-y-1.5 text-xs text-[#e4e4e7]">
                  <li>
                    <strong className="text-[#f4f4f5]">iPhone (Safari):</strong> Tap{' '}
                    <Share className="inline h-3.5 w-3.5 text-amber-200" aria-hidden="true" />{' '}
                    Share, then <strong className="text-[#f4f4f5]">Add to Home Screen</strong>.
                  </li>
                  <li>
                    <strong className="text-[#f4f4f5]">Android (Chrome):</strong> Tap the{' '}
                    <strong className="text-[#f4f4f5]">⋮</strong> menu, then{' '}
                    <strong className="text-[#f4f4f5]">Install app</strong> or{' '}
                    <strong className="text-[#f4f4f5]">Add to Home screen</strong>.
                  </li>
                </ul>
                {!isIOS && (
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/[0.07] px-4 py-2 text-xs font-medium text-[#f4f4f5] hover:bg-white/[0.12] whitespace-nowrap"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                        <span>App URL Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                        <span>Copy App URL for Phone</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Section 3: Daily Reminders */}
          <section className="py-5 flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-medium text-[#a1a1aa]">Daily Reminders</h3>
                <span
                  className={`text-[11px] font-medium ${
                    remindersEnabled ? 'text-amber-300' : 'text-[#71717a]'
                  }`}
                >
                  {remindersEnabled ? 'On' : 'Paused'}
                </span>
              </div>
              <p className="text-xs text-[#71717a]">
                Morning check-in, midday wins &amp; evening wrap-up schedules
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReminders();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/[0.07] px-3.5 py-2 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.12] whitespace-nowrap shrink-0"
            >
              <Bell className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
              <span>Configure</span>
            </button>
          </section>

          {/* Section 4: Backups & Demo Reset */}
          <section className="pt-5 space-y-3">
            <h3 className="text-xs font-medium text-[#a1a1aa]">Backups &amp; Data</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-white/[0.07] px-4 py-2.5 text-xs font-medium text-[#f4f4f5] hover:bg-white/[0.12] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Backup (JSON)</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-white/[0.07] px-4 py-2.5 text-xs font-medium text-[#f4f4f5] hover:bg-white/[0.12] whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Import Backup (JSON)</span>
              </button>
            </div>

            {confirmingReset ? (
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs text-[#a1a1aa]">Restore original demo data?</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoData();
                      setConfirmingReset(false);
                    }}
                    className="min-h-[36px] rounded-full bg-amber-400/20 px-3.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-400/25"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="min-h-[36px] rounded-full px-3 py-1 text-xs text-[#71717a] hover:text-[#f4f4f5]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-[#71717a] transition-colors hover:bg-white/[0.05] hover:text-[#f4f4f5]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Demo Data</span>
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
