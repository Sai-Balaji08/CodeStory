export interface StreakRewardMilestone {
  days: number;
  title: string;
  description: string;
  xpBonus: number;
}

export interface PracticeLog {
  activeDates: string[]; // Sorted unique YYYY-MM-DD keys (local calendar dates)
  claimedRewards: number[]; // Milestone day thresholds already claimed
}

export interface CalendarDayCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  isActive: boolean;
  inCurrentStreak: boolean;
}

export interface CalendarMonthData {
  year: number;
  monthIndex: number; // 0-11
  monthLabel: string;
  monthActiveCount: number;
  days: CalendarDayCell[];
}

export interface DailyStreakSummary {
  currentStreak: number;
  longestStreak: number;
  practicedToday: boolean;
  totalActiveDays: number;
  streakDateSet: Set<string>;
}

export const PRACTICE_LOG_KEY = 'storycode_practice_calendar_v1';
const MAX_STORED_DAYS = 400;

export const STREAK_REWARD_MILESTONES: StreakRewardMilestone[] = [
  {
    days: 3,
    title: 'Consistent Starter',
    description: 'Practice 3 consecutive days.',
    xpBonus: 50,
  },
  {
    days: 7,
    title: 'Week Warrior',
    description: 'Keep a 7-day daily streak.',
    xpBonus: 120,
  },
  {
    days: 14,
    title: 'Fortnight Builder',
    description: 'Code for 14 days in a row.',
    xpBonus: 250,
  },
  {
    days: 30,
    title: 'Monthly Master',
    description: 'Sustain a 30-day practice streak.',
    xpBonus: 500,
  },
];

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function isValidDateKey(value: string): boolean {
  if (!DATE_KEY_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function formatReadableDate(dateKey: string): string {
  if (!isValidDateKey(dateKey)) return dateKey;
  const dt = parseDateKey(dateKey);
  return `${MONTH_NAMES[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
}

export function normalizeDates(dates: string[]): string[] {
  const unique = Array.from(new Set(dates.filter(isValidDateKey))).sort();
  return unique.length > MAX_STORED_DAYS
    ? unique.slice(unique.length - MAX_STORED_DAYS)
    : unique;
}

export function loadPracticeLog(): PracticeLog {
  try {
    const raw = localStorage.getItem(PRACTICE_LOG_KEY);
    if (!raw) return { activeDates: [], claimedRewards: [] };
    const parsed = JSON.parse(raw) as Partial<PracticeLog>;
    const validMilestones = new Set(STREAK_REWARD_MILESTONES.map((m) => m.days));
    return {
      activeDates: Array.isArray(parsed.activeDates)
        ? normalizeDates(parsed.activeDates.filter((d): d is string => typeof d === 'string'))
        : [],
      claimedRewards: Array.isArray(parsed.claimedRewards)
        ? Array.from(
            new Set(
              parsed.claimedRewards.filter(
                (n): n is number => typeof n === 'number' && validMilestones.has(n),
              ),
            ),
          ).sort((a, b) => a - b)
        : [],
    };
  } catch {
    return { activeDates: [], claimedRewards: [] };
  }
}

export function savePracticeLog(log: PracticeLog): void {
  try {
    localStorage.setItem(PRACTICE_LOG_KEY, JSON.stringify(log));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordPracticeDay(log: PracticeLog, dateInput: Date | string = new Date()): PracticeLog {
  const key = typeof dateInput === 'string' ? dateInput : toDateKey(dateInput);
  if (!isValidDateKey(key)) return log;
  if (log.activeDates.includes(key)) return log;
  return {
    ...log,
    activeDates: normalizeDates([...log.activeDates, key]),
  };
}

export function computeDailyStreak(
  activeDates: string[],
  todayInput: Date | string = new Date(),
): DailyStreakSummary {
  const todayKey = typeof todayInput === 'string' ? todayInput : toDateKey(todayInput);
  const normalized = normalizeDates(activeDates);
  const activeSet = new Set(normalized);

  const practicedToday = activeSet.has(todayKey);
  const yesterdayKey = addDays(todayKey, -1);

  // Compute current active streak (preserve unbroken streak from yesterday until day ends)
  let currentStreak = 0;
  const streakDateSet = new Set<string>();
  const anchor = practicedToday ? todayKey : activeSet.has(yesterdayKey) ? yesterdayKey : null;
  if (anchor) {
    let cursor = anchor;
    while (activeSet.has(cursor)) {
      streakDateSet.add(cursor);
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }
  }

  // Compute longest historical streak
  let longestStreak = 0;
  let running = 0;
  let prevKey: string | null = null;
  for (const key of normalized) {
    if (prevKey && addDays(prevKey, 1) === key) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevKey = key;
  }

  return {
    currentStreak,
    longestStreak,
    practicedToday,
    totalActiveDays: normalized.length,
    streakDateSet,
  };
}

export function buildCalendarMonth(
  year: number,
  monthIndex: number,
  activeDates: string[],
  todayInput: Date | string = new Date(),
): CalendarMonthData {
  const todayKey = typeof todayInput === 'string' ? todayInput : toDateKey(todayInput);
  const normalized = normalizeDates(activeDates);
  const activeSet = new Set(normalized);
  const { streakDateSet } = computeDailyStreak(normalized, todayKey);

  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  // Keep grid neatly aligned to 5 or 6 full rows (35 or 42 cells)
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;
  const startDate = new Date(year, monthIndex, 1 - startWeekday);

  const days: CalendarDayCell[] = [];
  let monthActiveCount = 0;

  for (let i = 0; i < totalCells; i++) {
    const dt = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    const key = toDateKey(dt);
    const inCurrentMonth = dt.getMonth() === monthIndex && dt.getFullYear() === year;
    const isActive = activeSet.has(key);
    if (inCurrentMonth && isActive) monthActiveCount += 1;
    days.push({
      dateKey: key,
      dayNumber: dt.getDate(),
      inCurrentMonth,
      isToday: key === todayKey,
      isFuture: key > todayKey,
      isActive,
      inCurrentStreak: streakDateSet.has(key),
    });
  }

  return {
    year,
    monthIndex,
    monthLabel: `${MONTH_NAMES[monthIndex]} ${year}`,
    monthActiveCount,
    days,
  };
}

export function getNextStreakMilestone(currentStreak: number, claimedRewards: number[]): {
  milestone: StreakRewardMilestone | null;
  progressPct: number;
  daysRemaining: number;
} {
  const claimedSet = new Set(claimedRewards);
  const next = STREAK_REWARD_MILESTONES.find((m) => !claimedSet.has(m.days)) ?? null;
  if (!next) {
    return { milestone: null, progressPct: 100, daysRemaining: 0 };
  }
  const progressPct = Math.min(100, Math.round((Math.min(currentStreak, next.days) / next.days) * 100));
  return {
    milestone: next,
    progressPct,
    daysRemaining: Math.max(0, next.days - currentStreak),
  };
}

export function claimStreakReward(
  log: PracticeLog,
  milestoneDays: number,
  currentStreak: number,
): { log: PracticeLog; xpAwarded: number; milestone: StreakRewardMilestone | null } {
  const milestone = STREAK_REWARD_MILESTONES.find((m) => m.days === milestoneDays) ?? null;
  if (!milestone) return { log, xpAwarded: 0, milestone: null };
  if (log.claimedRewards.includes(milestoneDays)) return { log, xpAwarded: 0, milestone: null };
  if (currentStreak < milestoneDays) return { log, xpAwarded: 0, milestone: null };

  return {
    log: {
      ...log,
      claimedRewards: [...log.claimedRewards, milestoneDays].sort((a, b) => a - b),
    },
    xpAwarded: milestone.xpBonus,
    milestone,
  };
}
