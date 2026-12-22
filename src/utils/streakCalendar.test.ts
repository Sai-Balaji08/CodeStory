import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  buildCalendarMonth,
  claimStreakReward,
  computeDailyStreak,
  getNextStreakMilestone,
  isValidDateKey,
  recordPracticeDay,
  type PracticeLog,
} from './streakCalendar';

test('isValidDateKey accepts real dates and rejects invalid calendar dates', () => {
  assert.equal(isValidDateKey('2026-12-21'), true);
  assert.equal(isValidDateKey('2026-02-28'), true);
  assert.equal(isValidDateKey('2026-02-29'), false);
  assert.equal(isValidDateKey('2026-13-01'), false);
  assert.equal(isValidDateKey('not-a-date'), false);
});

test('recordPracticeDay deduplicates and sorts recorded practice days', () => {
  let log: PracticeLog = { activeDates: [], claimedRewards: [] };
  log = recordPracticeDay(log, '2026-12-21');
  log = recordPracticeDay(log, '2026-12-19');
  log = recordPracticeDay(log, '2026-12-21');
  assert.deepEqual(log.activeDates, ['2026-12-19', '2026-12-21']);
});

test('computeDailyStreak calculates active, preserved-from-yesterday, and longest streaks', () => {
  // Active today across 3 days
  const s1 = computeDailyStreak(['2026-12-19', '2026-12-20', '2026-12-21'], '2026-12-21');
  assert.equal(s1.currentStreak, 3);
  assert.equal(s1.longestStreak, 3);
  assert.equal(s1.practicedToday, true);

  // Not practiced today yet, yesterday ends a 2-day unbroken run
  const s2 = computeDailyStreak(['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-19', '2026-12-20'], '2026-12-21');
  assert.equal(s2.currentStreak, 2);
  assert.equal(s2.longestStreak, 4);
  assert.equal(s2.practicedToday, false);

  // Gap of 2+ days breaks current streak while preserving longest
  const s3 = computeDailyStreak(['2026-12-14', '2026-12-15', '2026-12-16'], '2026-12-21');
  assert.equal(s3.currentStreak, 0);
  assert.equal(s3.longestStreak, 3);
});

test('buildCalendarMonth creates aligned Sunday-Saturday grid with active & streak flags', () => {
  const month = buildCalendarMonth(2026, 11, ['2026-12-19', '2026-12-20', '2026-12-21'], '2026-12-21');
  assert.equal(month.monthLabel, 'December 2026');
  assert.equal(month.monthActiveCount, 3);
  assert.ok(month.days.length === 35 || month.days.length === 42);

  const todayCell = month.days.find((d) => d.dateKey === '2026-12-21');
  assert.ok(todayCell);
  assert.equal(todayCell.isToday, true);
  assert.equal(todayCell.isActive, true);
  assert.equal(todayCell.inCurrentStreak, true);

  const futureCell = month.days.find((d) => d.dateKey === '2026-12-25');
  assert.ok(futureCell);
  assert.equal(futureCell.isFuture, true);
});

test('claimStreakReward awards bonus XP once when milestone threshold is met', () => {
  const log: PracticeLog = {
    activeDates: ['2026-12-19', '2026-12-20', '2026-12-21'],
    claimedRewards: [],
  };
  const streak = computeDailyStreak(log.activeDates, '2026-12-21').currentStreak;
  assert.equal(streak, 3);

  // Cannot claim 7-day reward at 3 days
  const locked = claimStreakReward(log, 7, streak);
  assert.equal(locked.xpAwarded, 0);

  // Claims 3-day reward for +50 XP
  const claimed = claimStreakReward(log, 3, streak);
  assert.equal(claimed.xpAwarded, 50);
  assert.deepEqual(claimed.log.claimedRewards, [3]);

  // Prevents double claiming
  const repeat = claimStreakReward(claimed.log, 3, streak);
  assert.equal(repeat.xpAwarded, 0);

  // Next milestone moves cleanly to 7 days
  const next = getNextStreakMilestone(streak, claimed.log.claimedRewards);
  assert.equal(next.milestone?.days, 7);
  assert.equal(next.daysRemaining, 4);
  assert.equal(addDays('2026-12-21', -1), '2026-12-20');
});
