import type { SyllabusModule, TrackSyllabus } from '../data/syllabus';

export const SYLLABUS_STORAGE_KEY = 'storycode_syllabus_checked_v1';

export function loadCheckedSyllabusTopics(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(SYLLABUS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveCheckedSyllabusTopics(topicIds: string[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SYLLABUS_STORAGE_KEY, JSON.stringify(topicIds));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleSyllabusTopic(currentIds: string[], topicId: string): string[] {
  const set = new Set(currentIds);
  if (set.has(topicId)) {
    set.delete(topicId);
  } else {
    set.add(topicId);
  }
  return Array.from(set);
}

export function computeModuleSyllabusProgress(
  mod: SyllabusModule,
  checkedIds: readonly string[],
): { done: number; total: number; pct: number } {
  const set = new Set(checkedIds);
  const total = mod.topics.length;
  const done = mod.topics.filter((t) => set.has(t.id)).length;
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export function computeTrackSyllabusProgress(
  syllabus: TrackSyllabus,
  checkedIds: readonly string[],
): { done: number; total: number; pct: number } {
  const set = new Set(checkedIds);
  let total = 0;
  let done = 0;
  for (const mod of syllabus.modules) {
    for (const t of mod.topics) {
      total += 1;
      if (set.has(t.id)) done += 1;
    }
  }
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}
