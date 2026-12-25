import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';

export default function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-400/25 bg-[#111114] px-4 py-2.5 text-xs text-amber-200/90"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
      <span>Offline mode — your changes stay saved and sync automatically when reconnected.</span>
    </div>
  );
}
