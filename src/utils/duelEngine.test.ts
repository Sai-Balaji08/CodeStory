import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceRivalProgress,
  computeDuelOutcome,
  createDemoShowcaseState,
  generateRoomCode,
} from './duelEngine';

test('generateRoomCode produces SC-XXXX format', () => {
  const code = generateRoomCode(() => 0.1);
  assert.match(code, /^SC-[A-Z0-9]{4}$/);
});

test('advanceRivalProgress stays bounded at 100%', () => {
  const next = advanceRivalProgress(98, 'pro', () => 0.9);
  assert.equal(next, 100);
});

test('computeDuelOutcome resolves winner accurately', () => {
  assert.equal(computeDuelOutcome(50, 40, null, null), 'racing');
  assert.equal(computeDuelOutcome(100, 80, 1000, null), 'victory');
  assert.equal(computeDuelOutcome(70, 100, null, 900), 'defeat');
  assert.equal(computeDuelOutcome(100, 100, 800, 950), 'victory');
});

test('createDemoShowcaseState populates 18 chapters, 6 languages, and 14 active days', () => {
  const demo = createDemoShowcaseState(new Date('2026-12-23T12:00:00Z'));
  assert.equal(demo.progress.completedIds.length, 18);
  assert.equal(demo.progress.solvedLangs.length, 6);
  assert.equal(demo.practiceLog.activeDates.length, 14);
  assert.equal(demo.progress.streak, 14);
  assert.equal(demo.progress.bestClarityPercent, 88);
});
