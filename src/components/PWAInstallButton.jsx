import { useEffect, useState } from 'react';
import { Smartphone, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.js';

export default function PWAInstallButton({ compact = false }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-amber-400/15 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/25 whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[38px] px-3 py-1.5' : 'min-h-[40px] px-4 py-2'
        }`}
      >
        <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.06] text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.12] whitespace-nowrap shrink-0 ${
            compact ? 'min-h-[38px] px-3 py-1.5' : 'min-h-[40px] px-4 py-2'
          }`}
        >
          <Smartphone className="h-3.5 w-3.5 text-amber-200/90" aria-hidden="true" />
          <span>Add to Home</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-t-3xl border border-white/[0.1] bg-[#111114] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-2xl sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden="true" />
              <div className="flex items-start justify-between gap-3">
                <h3 id="ios-install-title" className="font-display text-base font-semibold text-[#f4f4f5]">
                  Install Anchor on iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full text-[#71717a] hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#a1a1aa]">
                <li className="flex items-center gap-2">
                  <span className="font-mono-num text-[#f4f4f5]">1.</span>
                  <span>
                    Tap the <strong className="text-[#f4f4f5]">Share</strong>{' '}
                    <Share className="inline h-3.5 w-3.5 text-amber-200" aria-hidden="true" /> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="font-mono-num text-[#f4f4f5]">2.</span>
                  <span>
                    Scroll down and tap <strong className="text-[#f4f4f5]">Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-full bg-[#f4f4f5] py-2.5 text-xs font-semibold text-[#050507] hover:bg-amber-200 transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
