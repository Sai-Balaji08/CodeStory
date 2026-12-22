import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enqueueSyncOperation,
  flushOfflineQueue,
  markSyncAttemptFailed,
  mergeProgressSnapshots,
  type QueuedSyncOperation,
} from './offlineQueue';
import type { ProgressSnapshot } from './testRunner';

const BASE_SNAPSHOT: ProgressSnapshot = {
  completedIds: ['js-lantern-gate'],
  earnedBadgeIds: ['first-light'],
  xp: 150,
  streak: 1,
  hintsUsed: 1,
  sceneEdited: false,
  bestClarityPercent: 60,
  solvedLangs: ['js'],
};

test('mergeProgressSnapshots unions lists and keeps monotonic max metrics', () => {
  const merged = mergeProgressSnapshots(BASE_SNAPSHOT, {
    completedIds: ['js-lantern-gate', 'py-greenhouse-log'],
    earnedBadgeIds: ['polyglot-coder'],
    xp: 280,
    streak: 1,
    hintsUsed: 3,
    sceneEdited: true,
    bestClarityPercent: 85,
    solvedLangs: ['py'],
  });

  assert.deepEqual(merged.completedIds, ['js-lantern-gate', 'py-greenhouse-log']);
  assert.deepEqual(merged.earnedBadgeIds, ['first-light', 'polyglot-coder']);
  assert.deepEqual(merged.solvedLangs, ['js', 'py']);
  assert.equal(merged.xp, 280);
  assert.equal(merged.hintsUsed, 3);
  assert.equal(merged.bestClarityPercent, 85);
  assert.equal(merged.sceneEdited, true);
});

test('enqueueSyncOperation coalesces multiple offline updates for the same user', () => {
  let queue: QueuedSyncOperation[] = [];
  queue = enqueueSyncOperation(queue, {
    uid: 'user-1',
    displayName: 'Maya',
    progress: BASE_SNAPSHOT,
    nowMs: 1000,
    errorMessage: 'offline',
  });
  queue = enqueueSyncOperation(queue, {
    uid: 'user-1',
    displayName: 'Maya R.',
    progress: {
      ...BASE_SNAPSHOT,
      completedIds: ['js-lantern-gate', 'js-market-basket'],
      xp: 280,
      streak: 2,
    },
    nowMs: 2000,
  });

  assert.equal(queue.length, 1);
  assert.equal(queue[0].displayName, 'Maya R.');
  assert.equal(queue[0].progress.xp, 280);
  assert.deepEqual(queue[0].progress.completedIds, ['js-lantern-gate', 'js-market-basket']);
  assert.equal(queue[0].enqueuedAt, 2000);
});

test('flushOfflineQueue removes synced items and retains transient failures', async () => {
  let queue: QueuedSyncOperation[] = [];
  queue = enqueueSyncOperation(queue, {
    uid: 'user-1',
    displayName: 'Maya',
    progress: BASE_SNAPSHOT,
    nowMs: 1000,
  });
  queue = enqueueSyncOperation(queue, {
    uid: 'user-2',
    displayName: 'Arun',
    progress: { ...BASE_SNAPSHOT, xp: 300 },
    nowMs: 1100,
  });

  const synced: string[] = [];
  const result = await flushOfflineQueue(queue, async (op) => {
    if (op.uid === 'user-2') {
      throw new Error('Network unavailable');
    }
    synced.push(op.uid);
  });

  assert.deepEqual(synced, ['user-1']);
  assert.equal(result.syncedCount, 1);
  assert.equal(result.failedCount, 1);
  assert.equal(result.remaining.length, 1);
  assert.equal(result.remaining[0].uid, 'user-2');
  assert.equal(result.remaining[0].attempts, 1);
  assert.equal(result.lastError, 'Network unavailable');
});

test('markSyncAttemptFailed drops poisoned items after maxAttempts', () => {
  const queue = enqueueSyncOperation([], {
    uid: 'user-x',
    displayName: 'Test',
    progress: BASE_SNAPSHOT,
    nowMs: 1000,
  });
  const after1 = markSyncAttemptFailed(queue, queue[0].id, 'boom', 2);
  assert.equal(after1.length, 1);
  assert.equal(after1[0].attempts, 1);

  const after2 = markSyncAttemptFailed(after1, queue[0].id, 'boom', 2);
  assert.equal(after2.length, 0);
});
