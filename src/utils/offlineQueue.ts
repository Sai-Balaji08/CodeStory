import type { ProgressSnapshot } from './testRunner';

export interface QueuedSyncOperation {
  id: string;
  uid: string;
  displayName: string | null;
  progress: ProgressSnapshot;
  enqueuedAt: number;
  attempts: number;
  lastError?: string;
}

export interface FlushQueueResult {
  remaining: QueuedSyncOperation[];
  syncedCount: number;
  failedCount: number;
  lastError: string | null;
}

export const OFFLINE_QUEUE_KEY = 'storycode_offline_sync_queue_v1';
export const MAX_QUEUE_ITEMS = 25;
export const DEFAULT_MAX_ATTEMPTS = 5;

export function mergeProgressSnapshots(
  base: ProgressSnapshot,
  incoming: ProgressSnapshot,
): ProgressSnapshot {
  return {
    completedIds: Array.from(new Set([...base.completedIds, ...incoming.completedIds])),
    earnedBadgeIds: Array.from(new Set([...base.earnedBadgeIds, ...incoming.earnedBadgeIds])),
    solvedLangs: Array.from(new Set([...base.solvedLangs, ...incoming.solvedLangs])),
    xp: Math.max(base.xp, incoming.xp),
    streak: Math.max(base.streak, incoming.streak),
    hintsUsed: Math.max(base.hintsUsed, incoming.hintsUsed),
    bestClarityPercent: Math.max(base.bestClarityPercent, incoming.bestClarityPercent),
    sceneEdited: base.sceneEdited || incoming.sceneEdited,
  };
}

function isValidSnapshot(value: unknown): value is ProgressSnapshot {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<ProgressSnapshot>;
  return (
    Array.isArray(v.completedIds) &&
    Array.isArray(v.earnedBadgeIds) &&
    Array.isArray(v.solvedLangs) &&
    typeof v.xp === 'number' &&
    typeof v.streak === 'number' &&
    typeof v.hintsUsed === 'number' &&
    typeof v.bestClarityPercent === 'number' &&
    typeof v.sceneEdited === 'boolean'
  );
}

export function loadOfflineQueue(): QueuedSyncOperation[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is QueuedSyncOperation =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.uid === 'string' &&
          item.uid.length > 0 &&
          typeof item.enqueuedAt === 'number' &&
          typeof item.attempts === 'number' &&
          isValidSnapshot(item.progress),
      )
      .slice(-MAX_QUEUE_ITEMS);
  } catch {
    return [];
  }
}

export function saveOfflineQueue(queue: QueuedSyncOperation[]): void {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue.slice(-MAX_QUEUE_ITEMS)));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function enqueueSyncOperation(
  queue: QueuedSyncOperation[],
  input: {
    uid: string;
    displayName: string | null;
    progress: ProgressSnapshot;
    nowMs?: number;
    errorMessage?: string;
  },
): QueuedSyncOperation[] {
  const nowMs = input.nowMs ?? Date.now();
  const existingIdx = queue.findIndex((item) => item.uid === input.uid);

  if (existingIdx >= 0) {
    const existing = queue[existingIdx];
    const updated: QueuedSyncOperation = {
      ...existing,
      displayName: input.displayName ?? existing.displayName,
      progress: mergeProgressSnapshots(existing.progress, input.progress),
      enqueuedAt: nowMs,
      lastError: input.errorMessage ?? existing.lastError,
    };
    const next = [...queue];
    next[existingIdx] = updated;
    return next;
  }

  const nextOp: QueuedSyncOperation = {
    id: `sync_${input.uid}_${nowMs}`,
    uid: input.uid,
    displayName: input.displayName,
    progress: {
      ...input.progress,
      completedIds: [...input.progress.completedIds],
      earnedBadgeIds: [...input.progress.earnedBadgeIds],
      solvedLangs: [...input.progress.solvedLangs],
    },
    enqueuedAt: nowMs,
    attempts: 0,
    ...(input.errorMessage ? { lastError: input.errorMessage } : {}),
  };

  return [...queue, nextOp].slice(-MAX_QUEUE_ITEMS);
}

export function markSyncAttemptFailed(
  queue: QueuedSyncOperation[],
  id: string,
  errorMessage: string,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
): QueuedSyncOperation[] {
  return queue
    .map((item) =>
      item.id === id
        ? {
            ...item,
            attempts: item.attempts + 1,
            lastError: errorMessage,
          }
        : item,
    )
    .filter((item) => item.attempts < maxAttempts);
}

export async function flushOfflineQueue(
  queue: QueuedSyncOperation[],
  syncFn: (op: QueuedSyncOperation) => Promise<void>,
  options?: { uidFilter?: string; maxAttempts?: number },
): Promise<FlushQueueResult> {
  const maxAttempts = options?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  let remaining: QueuedSyncOperation[] = [];
  let syncedCount = 0;
  let failedCount = 0;
  let lastError: string | null = null;

  for (const op of queue) {
    if (options?.uidFilter && op.uid !== options.uidFilter) {
      remaining.push(op);
      continue;
    }

    try {
      await syncFn(op);
      syncedCount += 1;
    } catch (err) {
      failedCount += 1;
      const msg = err instanceof Error ? err.message : String(err);
      lastError = msg;
      const updated = markSyncAttemptFailed([op], op.id, msg, maxAttempts);
      remaining = [...remaining, ...updated];
    }
  }

  return { remaining, syncedCount, failedCount, lastError };
}
