import { CloudOff, RefreshCw, UploadCloud } from 'lucide-react';

interface OfflineSyncBannerProps {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  onRetrySync: () => void;
}

export function OfflineSyncBanner({
  isOnline,
  pendingCount,
  isSyncing,
  onRetrySync,
}: OfflineSyncBannerProps) {
  if (isOnline && pendingCount === 0 && !isSyncing) {
    return null;
  }

  if (!isOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mb-5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-950 dark:text-amber-200"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <CloudOff className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
          <p className="font-medium">
            Offline mode — cached chapters are available
            {pendingCount > 0 && (
              <span className="font-normal">
                {' '}· {pendingCount} progress {pendingCount === 1 ? 'update' : 'updates'} queued
              </span>
            )}
          </p>
        </div>
        <span className="text-xs font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0">
          Will sync automatically
        </span>
      </div>
    );
  }

  if (isSyncing) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200"
      >
        <RefreshCw className="w-4 h-4 text-emerald-700 dark:text-emerald-400 animate-spin shrink-0" />
        <p className="font-medium">Syncing queued progress...</p>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-slate-800 dark:text-slate-200"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <UploadCloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <p className="font-medium">
          {pendingCount} progress {pendingCount === 1 ? 'update' : 'updates'} waiting to sync
        </p>
      </div>
      <button
        type="button"
        onClick={onRetrySync}
        className="min-h-[34px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        Sync now
      </button>
    </div>
  );
}
