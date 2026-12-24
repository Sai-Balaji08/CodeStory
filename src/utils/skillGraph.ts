import {
  ALL_UNIQUE_CHAPTERS,
  LANGUAGE_TRACKS,
  type LanguageId,
} from '../data/languageTracks';
import type { ProgressSnapshot } from './testRunner';

export interface LanguageMasteryNode {
  id: LanguageId;
  name: string;
  extension: string;
  solved: number;
  total: number;
  masteryPct: number;
}

export interface ConceptMasteryBar {
  concept: string;
  solved: number;
  total: number;
  masteryPct: number;
}

export interface SkillProfile {
  languages: LanguageMasteryNode[];
  concepts: ConceptMasteryBar[];
  overallPct: number;
  weakestLanguage: LanguageMasteryNode;
  weakestConcept: ConceptMasteryBar;
}

export interface AdaptiveChallengeCard {
  title: string;
  languageName: string;
  concept: string;
  prompt: string;
  starterSnippet: string;
  hint: string;
  xpBonus: number;
  source: 'gemini' | 'local';
}

function classifyConceptBucket(concept: string): string {
  const c = concept.toLowerCase();
  if (/pointer|memory|reference|borrow|owner|slice/.test(c)) return 'Memory & Safety';
  if (/enum|struct|type|generic|class|interface|option|result/.test(c)) return 'Types & Models';
  if (/loop|iter|comprehension|stream|map|filter|reduce|recursion/.test(c)) return 'Iteration & Flow';
  if (/error|guard|branch|match|condition/.test(c)) return 'Control & Errors';
  if (/string|text|format|parse|regex/.test(c)) return 'Text & Parsing';
  return 'Core Logic';
}

export function computeSkillProfile(progress: ProgressSnapshot): SkillProfile {
  const completed = new Set(progress.completedIds);

  const languages: LanguageMasteryNode[] = LANGUAGE_TRACKS.map((track) => {
    const solved = track.chapters.filter((ch) => completed.has(ch.id)).length;
    const total = Math.max(1, track.chapters.length);
    return {
      id: track.id,
      name: track.name,
      extension: track.extension,
      solved,
      total,
      masteryPct: Math.round((solved / total) * 100),
    };
  });

  const conceptOrder = [
    'Core Logic',
    'Iteration & Flow',
    'Control & Errors',
    'Types & Models',
    'Memory & Safety',
    'Text & Parsing',
  ];
  const bucketMap = new Map<string, { solved: number; total: number }>();
  for (const name of conceptOrder) {
    bucketMap.set(name, { solved: 0, total: 0 });
  }

  for (const ch of ALL_UNIQUE_CHAPTERS) {
    const bucket = classifyConceptBucket(ch.concept);
    const entry = bucketMap.get(bucket) ?? { solved: 0, total: 0 };
    entry.total += 1;
    if (completed.has(ch.id)) entry.solved += 1;
    bucketMap.set(bucket, entry);
  }

  const concepts: ConceptMasteryBar[] = conceptOrder
    .map((concept) => {
      const entry = bucketMap.get(concept) ?? { solved: 0, total: 0 };
      const denom = Math.max(1, entry.total);
      return {
        concept,
        solved: entry.solved,
        total: entry.total,
        masteryPct: entry.total === 0 ? 0 : Math.round((entry.solved / denom) * 100),
      };
    })
    .filter((b) => b.total > 0);

  const totalSolved = progress.completedIds.length;
  const overallPct = Math.round((totalSolved / Math.max(1, ALL_UNIQUE_CHAPTERS.length)) * 100);

  const weakestLanguage = [...languages].sort((a, b) => a.masteryPct - b.masteryPct)[0];
  const weakestConcept = [...concepts].sort((a, b) => a.masteryPct - b.masteryPct)[0];

  return {
    languages,
    concepts,
    overallPct,
    weakestLanguage,
    weakestConcept,
  };
}

export function buildLocalAdaptiveChallenge(
  profile: SkillProfile,
): AdaptiveChallengeCard {
  const lang = profile.weakestLanguage;
  const concept = profile.weakestConcept.concept;

  const snippets: Record<LanguageId, string> = {
    js: `function pulseEnergy(readings) {\n  return readings.filter((n) => n > 0).reduce((a, b) => a + b, 0);\n}`,
    ts: `function summarizeSignals(values: number[]): { count: number; total: number } {\n  return { count: values.length, total: values.reduce((a, b) => a + b, 0) };\n}`,
    py: `def boost_levels(scores):\n    return [s + 10 for s in scores if s >= 50]`,
    rs: `fn safe_peak(values: &[i32]) -> Option<i32> {\n    values.iter().copied().max()\n}`,
    go: `func safeRatio(a, b float64) (float64, error) {\n    if b == 0 { return 0, errors.New("divide by zero") }\n    return a / b, nil\n}`,
    c: `int sum_positive(const int* arr, int len) {\n    int total = 0;\n    for (int i = 0; i < len; i++) if (arr[i] > 0) total += arr[i];\n    return total;\n}`,
    cpp: `int countActive(const std::vector<int>& flags) {\n    return std::count_if(flags.begin(), flags.end(), [](int x){ return x > 0; });\n}`,
    java: `static List<String> trimAll(List<String> items) {\n    return items.stream().map(String::trim).toList();\n}`,
  };

  return {
    title: `${lang.name} Sprint: ${concept}`,
    languageName: lang.name,
    concept,
    prompt: `Write a concise ${lang.name} helper focused on ${concept.toLowerCase()} to unlock your weakest mastery zone (${lang.masteryPct}% complete in ${lang.name}).`,
    starterSnippet: snippets[lang.id],
    hint: `Start by handling an empty or zero-value edge case first, then keep the transformation to a single clear pass.`,
    xpBonus: 75,
    source: 'local',
  };
}
