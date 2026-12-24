import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gift,
} from 'lucide-react';
import {
  STREAK_REWARD_MILESTONES,
  buildCalendarMonth,
  computeDailyStreak,
  formatReadableDate,
  getNextStreakMilestone,
  toDateKey,
  type PracticeLog,
} from '../utils/streakCalendar';

interface StreakCalendarWidgetProps {
  practiceLog: PracticeLog;
  onClaimReward: (milestoneDays: number) => void;
  onStartPractice: () => void;
}

const WEEKDAY_HEADERS = [
  { short: 'S', full: 'Sunday' },
  { short: 'M', full: 'Monday' },
  { short: 'T', full: 'Tuesday' },
  { short: 'W', full: 'Wednesday' },
  { short: 'T', full: 'Thursday' },
  { short: 'F', full: 'Friday' },
  { short: 'S', full: 'Saturday' },
];

export function StreakCalendarWidget({
  practiceLog,
  onClaimReward,
  onStartPractice,
}: StreakCalendarWidgetProps) {
  const now = new Date();
  const todayKey = toDateKey(now);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const [displayYear, setDisplayYear] = useState(currentYear);
  const [displayMonth, setDisplayMonth] = useState(currentMonth);
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const streakSummary = useMemo(
    () => computeDailyStreak(practiceLog.activeDates, todayKey),
    [practiceLog.activeDates, todayKey],
  );

  const monthData = useMemo(
    () => buildCalendarMonth(displayYear, displayMonth, practiceLog.activeDates, todayKey),
    [displayYear, displayMonth, practiceLog.activeDates, todayKey],
  );

  const nextMilestone = useMemo(
    () => getNextStreakMilestone(streakSummary.currentStreak, practiceLog.claimedRewards),
    [streakSummary.currentStreak, practiceLog.claimedRewards],
  );

  const isViewingCurrentMonth = displayYear === currentYear && displayMonth === currentMonth;
  const activeSet = useMemo(() => new Set(practiceLog.activeDates), [practiceLog.activeDates]);

  const handlePrevMonth = () => {
    if (displayMonth === 0) {
      setDisplayYear((y) => y - 1);
      setDisplayMonth(11);
    } else {
      setDisplayMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (displayMonth === 11) {
      setDisplayYear((y) => y + 1);
      setDisplayMonth(0);
    } else {
      setDisplayMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setDisplayYear(currentYear);
    setDisplayMonth(currentMonth);
    setSelectedDateKey(todayKey);
  };

  const selectedIsActive = activeSet.has(selectedDateKey);
  const selectedIsToday = selectedDateKey === todayKey;
  const selectedIsFuture = selectedDateKey > todayKey;

  const claimableCount = STREAK_REWARD_MILESTONES.filter(
    (m) =>
      streakSummary.currentStreak >= m.days && !practiceLog.claimedRewards.includes(m.days),
  ).length;

  return (
    <section
      aria-label="Daily streak calendar and bonus rewards"
      className="bg-white/72 dark:bg-slate-900/66 backdrop-blur-md border border-white/75 dark:border-slate-700/65 shadow-lg shadow-slate-900/5 dark:shadow-black/30 rounded-2xl p-5 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Daily Streak Calendar</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span className="font-semibold text-slate-900 dark:text-slate-200">
              {streakSummary.currentStreak}-day streak
            </span>
            {' · '}
            Best {streakSummary.longestStreak} {streakSummary.longestStreak === 1 ? 'day' : 'days'}
            {' · '}
            {monthData.monthActiveCount} active in {monthData.monthLabel.split(' ')[0]}
            {claimableCount > 0 && (
              <>
                {' · '}
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  {claimableCount} bonus {claimableCount === 1 ? 'reward' : 'rewards'} ready
                </span>
              </>
            )}
          </p>
        </div>

        {/* Month Navigation Controls */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          {!isViewingCurrentMonth && (
            <button
              type="button"
              onClick={handleJumpToday}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap cursor-pointer"
            >
              Today
            </button>
          )}
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="min-w-[128px] text-center font-display text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
            {monthData.monthLabel}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Split: Calendar Grid Left · Bonus Rewards Ladder Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 7-Column Calendar Grid */}
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_HEADERS.map((wd) => (
              <div
                key={wd.full}
                title={wd.full}
                aria-hidden="true"
                className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 pb-1"
              >
                {wd.short}
              </div>
            ))}

            {monthData.days.map((cell) => {
              const isSelected = cell.dateKey === selectedDateKey;
              const statusLabel = cell.isActive
                ? cell.isToday
                  ? 'Practiced today'
                  : 'Active practice day'
                : cell.isToday
                  ? 'Today, no practice yet'
                  : cell.isFuture
                    ? 'Upcoming day'
                    : 'No practice recorded';

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  aria-label={`${formatReadableDate(cell.dateKey)} — ${statusLabel}`}
                  aria-pressed={isSelected}
                  className={`min-h-[40px] sm:min-h-[44px] rounded-xl font-mono text-xs tabular-nums flex flex-col items-center justify-center relative transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    cell.isActive
                      ? cell.inCurrentStreak
                        ? 'bg-emerald-600 text-white font-bold hover:bg-emerald-700'
                        : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200 font-semibold hover:bg-emerald-200 dark:hover:bg-emerald-900/70'
                      : cell.inCurrentMonth
                        ? cell.isFuture
                          ? 'bg-slate-50 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                          : 'bg-slate-100/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                        : 'bg-transparent text-slate-300 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/30'
                  } ${
                    cell.isToday
                      ? 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900'
                      : isSelected
                        ? 'ring-2 ring-slate-400 dark:ring-slate-500 ring-offset-1 ring-offset-white dark:ring-offset-slate-900'
                        : ''
                  }`}
                >
                  <span>{cell.dayNumber}</span>
                </button>
              );
            })}
          </div>

          {/* Legend & Selected Day Summary */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <p className="text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-900 dark:text-white">
                {formatReadableDate(selectedDateKey)}
              </span>
              {' · '}
              {selectedIsActive
                ? 'Completed a coding challenge'
                : selectedIsToday
                  ? 'Pass a chapter today to mark it active'
                  : selectedIsFuture
                    ? 'Upcoming practice day'
                    : 'No practice logged'}
            </p>

            <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" aria-hidden="true" />
                Streak
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-200 dark:bg-emerald-900" aria-hidden="true" />
                Active
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm ring-2 ring-emerald-500 bg-transparent" aria-hidden="true" />
                Today
              </span>
            </div>
          </div>
        </div>

        {/* Bonus Streak Rewards Ladder */}
        <div className="lg:col-span-5 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-6 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Streak Bonus Rewards</span>
              </h3>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {streakSummary.currentStreak}
                {nextMilestone.milestone ? ` / ${nextMilestone.milestone.days} days` : ' days'}
              </span>
            </div>

            {nextMilestone.milestone ? (
              <>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${nextMilestone.progressPct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {nextMilestone.daysRemaining === 0
                    ? `Ready to claim ${nextMilestone.milestone.title} (+${nextMilestone.milestone.xpBonus} XP).`
                    : `${nextMilestone.daysRemaining} more ${nextMilestone.daysRemaining === 1 ? 'day' : 'days'} to unlock +${nextMilestone.milestone.xpBonus} bonus XP.`}
                </p>
              </>
            ) : (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                All streak bonus rewards claimed.
              </p>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {STREAK_REWARD_MILESTONES.map((milestone) => {
              const claimed = practiceLog.claimedRewards.includes(milestone.days);
              const unlocked = streakSummary.currentStreak >= milestone.days;
              const remaining = Math.max(0, milestone.days - streakSummary.currentStreak);

              return (
                <div
                  key={milestone.days}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {milestone.days}-Day: {milestone.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      +{milestone.xpBonus} XP bonus
                    </p>
                  </div>

                  {claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Claimed
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onClaimReward(milestone.days)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Claim +{milestone.xpBonus}
                    </button>
                  ) : (
                    <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                      {remaining}d left
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {!streakSummary.practicedToday && (
            <button
              type="button"
              onClick={onStartPractice}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
              <span>Practice Today to Extend Streak</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
