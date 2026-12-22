import type { ProgressSnapshot } from './testRunner';

const PROGRESS_KEY = 'storycode_progress_v1';
const DRAFT_PREFIX = 'storycode_draft_v2_';

export const EMPTY_PROGRESS: ProgressSnapshot = {
  completedIds: [],
  earnedBadgeIds: [],
  xp: 0,
  streak: 0,
  hintsUsed: 0,
  sceneEdited: false,
  bestClarityPercent: 0,
  solvedLangs: [],
};

export function loadLocalProgress(): ProgressSnapshot {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...EMPTY_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<ProgressSnapshot>;
    return {
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds.filter((x) => typeof x === 'string') : [],
      earnedBadgeIds: Array.isArray(parsed.earnedBadgeIds) ? parsed.earnedBadgeIds.filter((x) => typeof x === 'string') : [],
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, Math.floor(parsed.xp)) : 0,
      streak: typeof parsed.streak === 'number' && Number.isFinite(parsed.streak) ? Math.max(0, Math.floor(parsed.streak)) : 0,
      hintsUsed: typeof parsed.hintsUsed === 'number' && Number.isFinite(parsed.hintsUsed) ? Math.max(0, Math.floor(parsed.hintsUsed)) : 0,
      sceneEdited: Boolean(parsed.sceneEdited),
      bestClarityPercent:
        typeof parsed.bestClarityPercent === 'number' && Number.isFinite(parsed.bestClarityPercent)
          ? Math.max(0, Math.min(100, Math.round(parsed.bestClarityPercent)))
          : 0,
      solvedLangs: Array.isArray(parsed.solvedLangs)
        ? parsed.solvedLangs.filter((x) => typeof x === 'string')
        : [],
    };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function saveLocalProgress(progress: ProgressSnapshot): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function getDraftKey(challengeId: string, lang: string): string {
  return `${DRAFT_PREFIX}${challengeId}_${lang}`;
}

export function loadDraftCode(challengeId: string, lang: string, fallback: string): string {
  try {
    const saved = localStorage.getItem(getDraftKey(challengeId, lang));
    return typeof saved === 'string' && saved.length > 0 ? saved : fallback;
  } catch {
    return fallback;
  }
}

export function saveDraftCode(challengeId: string, lang: string, code: string): void {
  try {
    localStorage.setItem(getDraftKey(challengeId, lang), code);
  } catch {
    // Ignore storage errors
  }
}
