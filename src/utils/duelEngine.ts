import { ALL_UNIQUE_CHAPTERS, LANGUAGE_TRACKS } from '../data/languageTracks';
import { toDateKey, type PracticeLog } from './streakCalendar';
import type { ProgressSnapshot } from './testRunner';

export type RivalTier = 'beginner' | 'intermediate' | 'pro';

export interface RivalProfile {
  tier: RivalTier;
  name: string;
  title: string;
  speedPerTickPct: number;
  baseAccuracyPct: number;
  avatarInitial: string;
}

export const RIVAL_PROFILES: Record<RivalTier, RivalProfile> = {
  beginner: {
    tier: 'beginner',
    name: 'Nova Bot',
    title: 'Steady Explorer',
    speedPerTickPct: 3.1,
    baseAccuracyPct: 82,
    avatarInitial: 'NB',
  },
  intermediate: {
    tier: 'intermediate',
    name: 'Atlas AI',
    title: 'Pattern Architect',
    speedPerTickPct: 5.2,
    baseAccuracyPct: 91,
    avatarInitial: 'AA',
  },
  pro: {
    tier: 'pro',
    name: 'Helios Core',
    title: 'Speedrun Grandmaster',
    speedPerTickPct: 7.4,
    baseAccuracyPct: 97,
    avatarInitial: 'HC',
  },
};

export interface DuelParticipant {
  uid: string;
  displayName: string;
  progressPct: number;
  testsPassed: number;
  testsTotal: number;
  finishedAtMs: number | null;
}

export interface DuelRoomState {
  roomId: string;
  hostUid: string;
  chapterId: string;
  languageId: string;
  status: 'waiting' | 'racing' | 'finished';
  players: Record<string, DuelParticipant>;
  updatedAtMs: number;
}

export function generateRoomCode(randomFn: () => number = Math.random): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(randomFn() * chars.length) % chars.length];
  }
  return `SC-${suffix}`;
}

export function advanceRivalProgress(
  currentPct: number,
  tier: RivalTier,
  randomFn: () => number = Math.random,
): number {
  const profile = RIVAL_PROFILES[tier];
  const jitter = 0.55 + randomFn() * 0.9;
  const next = currentPct + profile.speedPerTickPct * jitter;
  return Math.min(100, Math.round(next * 10) / 10);
}

export function computeDuelOutcome(
  playerPct: number,
  rivalPct: number,
  playerFinishedMs: number | null,
  rivalFinishedMs: number | null,
): 'racing' | 'victory' | 'defeat' | 'draw' {
  const pDone = playerPct >= 100;
  const rDone = rivalPct >= 100;
  if (!pDone && !rDone) return 'racing';
  if (pDone && !rDone) return 'victory';
  if (!pDone && rDone) return 'defeat';
  if (playerFinishedMs !== null && rivalFinishedMs !== null) {
    if (playerFinishedMs < rivalFinishedMs) return 'victory';
    if (rivalFinishedMs < playerFinishedMs) return 'defeat';
  }
  return 'draw';
}

export function createDemoShowcaseState(now: Date = new Date()): {
  progress: ProgressSnapshot;
  practiceLog: PracticeLog;
} {
  // Showcase 18 / 32 unique chapters across 6 languages with strong radar variety
  const showcaseIds: string[] = [];
  const takePerTrack = [4, 4, 3, 3, 2, 2, 0, 0];
  LANGUAGE_TRACKS.forEach((track, idx) => {
    const count = takePerTrack[idx] ?? 0;
    for (let i = 0; i < count && i < track.chapters.length; i += 1) {
      showcaseIds.push(track.chapters[i].id);
    }
  });

  const activeDates: string[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - offset);
    activeDates.push(toDateKey(d));
  }

  return {
    progress: {
      completedIds: showcaseIds.filter((id) => ALL_UNIQUE_CHAPTERS.some((c) => c.id === id)),
      earnedBadgeIds: [
        'first-light',
        'logic-explorer',
        'clean-thinker',
        'scene-artist',
        'polyglot-coder',
      ],
      xp: 2840,
      streak: 14,
      hintsUsed: 4,
      sceneEdited: true,
      bestClarityPercent: 88,
      solvedLangs: ['js', 'ts', 'py', 'rs', 'go', 'c'],
    },
    practiceLog: {
      activeDates,
      claimedRewards: [3, 7],
    },
  };
}
