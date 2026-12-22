import type { ChallengeTestCase } from '../data/challenges';
import { LANGUAGE_TRACKS } from '../data/languageTracks';

export interface TestCaseResult {
  id: string;
  label: string;
  passed: boolean;
  argsText: string;
  expectedText: string;
  actualText: string;
  error?: string;
}

export interface RunTestsSummary {
  passedAll: boolean;
  passedCount: number;
  totalCount: number;
  durationMs: number;
  results: TestCaseResult[];
  syntaxError?: string;
}

export interface ProgressSnapshot {
  completedIds: string[];
  earnedBadgeIds: string[];
  xp: number;
  streak: number;
  hintsUsed: number;
  sceneEdited: boolean;
  bestClarityPercent: number;
  solvedLangs: string[];
}

export function formatValue(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value === undefined) return 'undefined';
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, i) => deepEqual(item, b[i]));
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a as Record<string, unknown>);
    const keysB = Object.keys(b as Record<string, unknown>);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) =>
      deepEqual(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
      ),
    );
  }
  return false;
}

export function evaluateChallengeSync(
  userCode: string,
  functionName: string,
  tests: ChallengeTestCase[],
): RunTestsSummary {
  const start = performance.now();
  let fn: (...args: unknown[]) => unknown;

  try {
    const wrapped = `"use strict";\n${userCode}\nreturn typeof ${functionName} === "function" ? ${functionName} : null;`;
    const candidate = new Function(wrapped)();
    if (typeof candidate !== 'function') {
      return {
        passedAll: false,
        passedCount: 0,
        totalCount: tests.length,
        durationMs: Math.max(1, Math.round(performance.now() - start)),
        syntaxError: `Could not find a function named "${functionName}". Keep the function signature intact.`,
        results: tests.map((t) => ({
          id: t.id,
          label: t.label,
          passed: false,
          argsText: t.args.map(formatValue).join(', '),
          expectedText: formatValue(t.expected),
          actualText: 'missing function',
          error: `Function "${functionName}" not defined`,
        })),
      };
    }
    fn = candidate;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      passedAll: false,
      passedCount: 0,
      totalCount: tests.length,
      durationMs: Math.max(1, Math.round(performance.now() - start)),
      syntaxError: msg,
      results: tests.map((t) => ({
        id: t.id,
        label: t.label,
        passed: false,
        argsText: t.args.map(formatValue).join(', '),
        expectedText: formatValue(t.expected),
        actualText: 'syntax error',
        error: msg,
      })),
    };
  }

  const results: TestCaseResult[] = tests.map((t) => {
    try {
      const clonedArgs = JSON.parse(JSON.stringify(t.args));
      const actual = fn(...clonedArgs);
      const passed = deepEqual(actual, t.expected);
      return {
        id: t.id,
        label: t.label,
        passed,
        argsText: t.args.map(formatValue).join(', '),
        expectedText: formatValue(t.expected),
        actualText: formatValue(actual),
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        id: t.id,
        label: t.label,
        passed: false,
        argsText: t.args.map(formatValue).join(', '),
        expectedText: formatValue(t.expected),
        actualText: 'runtime error',
        error: msg,
      };
    }
  });

  const passedCount = results.filter((r) => r.passed).length;
  return {
    passedAll: passedCount === results.length && results.length > 0,
    passedCount,
    totalCount: results.length,
    durationMs: Math.max(1, Math.round(performance.now() - start)),
    results,
  };
}

export function runChallengeInWorker(
  userCode: string,
  challenge: { functionName: string; tests: ChallengeTestCase[] },
  timeoutMs = 1200,
  functionNameOverride?: string,
): Promise<RunTestsSummary> {
  const targetFnName = functionNameOverride ?? challenge.functionName;
  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return Promise.resolve(evaluateChallengeSync(userCode, targetFnName, challenge.tests));
  }

  const workerSource = `
    function deepEqual(a, b) {
      if (Object.is(a, b)) return true;
      if (typeof a !== typeof b || a === null || b === null) return false;
      if (Array.isArray(a) && Array.isArray(b)) {
        if (a.length !== b.length) return false;
        return a.every((item, i) => deepEqual(item, b[i]));
      }
      if (typeof a === 'object' && typeof b === 'object') {
        const ka = Object.keys(a), kb = Object.keys(b);
        if (ka.length !== kb.length) return false;
        return ka.every((k) => deepEqual(a[k], b[k]));
      }
      return false;
    }
    function formatValue(v) {
      if (typeof v === 'string') return JSON.stringify(v);
      if (v === undefined) return 'undefined';
      try { return JSON.stringify(v); } catch { return String(v); }
    }
    self.onmessage = function(e) {
      const { userCode, functionName, tests } = e.data;
      const start = performance.now();
      let fn;
      try {
        const wrapped = '"use strict";\\n' + userCode + '\\nreturn typeof ' + functionName + ' === "function" ? ' + functionName + ' : null;';
        fn = new Function(wrapped)();
        if (typeof fn !== 'function') {
          self.postMessage({
            passedAll: false,
            passedCount: 0,
            totalCount: tests.length,
            durationMs: Math.max(1, Math.round(performance.now() - start)),
            syntaxError: 'Could not find a function named "' + functionName + '".',
            results: tests.map((t) => ({
              id: t.id, label: t.label, passed: false,
              argsText: t.args.map(formatValue).join(', '),
              expectedText: formatValue(t.expected),
              actualText: 'missing function',
              error: 'Function not defined'
            }))
          });
          return;
        }
      } catch (err) {
        const msg = err && err.message ? err.message : String(err);
        self.postMessage({
          passedAll: false,
          passedCount: 0,
          totalCount: tests.length,
          durationMs: Math.max(1, Math.round(performance.now() - start)),
          syntaxError: msg,
          results: tests.map((t) => ({
            id: t.id, label: t.label, passed: false,
            argsText: t.args.map(formatValue).join(', '),
            expectedText: formatValue(t.expected),
            actualText: 'syntax error',
            error: msg
          }))
        });
        return;
      }
      const results = tests.map((t) => {
        try {
          const cloned = JSON.parse(JSON.stringify(t.args));
          const actual = fn(...cloned);
          return {
            id: t.id,
            label: t.label,
            passed: deepEqual(actual, t.expected),
            argsText: t.args.map(formatValue).join(', '),
            expectedText: formatValue(t.expected),
            actualText: formatValue(actual)
          };
        } catch (err) {
          const msg = err && err.message ? err.message : String(err);
          return {
            id: t.id,
            label: t.label,
            passed: false,
            argsText: t.args.map(formatValue).join(', '),
            expectedText: formatValue(t.expected),
            actualText: 'runtime error',
            error: msg
          };
        }
      });
      const passedCount = results.filter((r) => r.passed).length;
      self.postMessage({
        passedAll: passedCount === results.length && results.length > 0,
        passedCount,
        totalCount: results.length,
        durationMs: Math.max(1, Math.round(performance.now() - start)),
        results
      });
    };
  `;

  return new Promise((resolve) => {
    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    let settled = false;

    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        passedAll: false,
        passedCount: 0,
        totalCount: challenge.tests.length,
        durationMs: timeoutMs,
        syntaxError: `Execution timed out after ${timeoutMs}ms. Check for an infinite loop.`,
        results: challenge.tests.map((t) => ({
          id: t.id,
          label: t.label,
          passed: false,
          argsText: t.args.map(formatValue).join(', '),
          expectedText: formatValue(t.expected),
          actualText: 'timeout',
          error: 'Timed out',
        })),
      });
    }, timeoutMs);

    worker.onmessage = (event) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve(event.data as RunTestsSummary);
    };

    worker.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      resolve(evaluateChallengeSync(userCode, targetFnName, challenge.tests));
    };

    worker.postMessage({
      userCode,
      functionName: targetFnName,
      tests: challenge.tests,
    });
  });
}

export function computeLevel(xp: number): { level: number; currentXp: number; nextLevelXp: number; progressPct: number } {
  const step = 250;
  const level = Math.floor(Math.max(0, xp) / step) + 1;
  const currentXp = Math.max(0, xp) % step;
  return {
    level,
    currentXp,
    nextLevelXp: step,
    progressPct: Math.min(100, Math.round((currentXp / step) * 100)),
  };
}

export function evaluateNewlyEarnedBadges(snapshot: ProgressSnapshot): string[] {
  const already = new Set(snapshot.earnedBadgeIds);
  const newlyEarned: string[] = [];

  const check = (id: string, condition: boolean) => {
    if (condition && !already.has(id)) {
      newlyEarned.push(id);
    }
  };

  const completedSet = new Set(snapshot.completedIds);
  const completedAnyTrack = LANGUAGE_TRACKS.some(
    (track) => track.chapters.length > 0 && track.chapters.every((ch) => completedSet.has(ch.id)),
  );

  check('first-light', snapshot.completedIds.length >= 1);
  check('logic-explorer', snapshot.completedIds.length >= 4);
  check('track-master', completedAnyTrack);
  check('clean-thinker', snapshot.bestClarityPercent >= 75);
  check('scene-artist', snapshot.sceneEdited);
  check('streak-keeper', snapshot.streak >= 2);
  check('harbor-captain', snapshot.completedIds.length >= 10);
  check('polyglot-coder', snapshot.solvedLangs.length >= 2);

  return newlyEarned;
}
