export type DiffLineKind = 'same' | 'added' | 'removed';

export interface DiffLine {
  kind: DiffLineKind;
  text: string;
  leftLine?: number;
  rightLine?: number;
}

export interface CodeDiffResult {
  lines: DiffLine[];
  addedCount: number;
  removedCount: number;
  similarityPct: number;
}

/**
 * Pure LCS-based line diff comparing learner code against the idiomatic solution.
 */
export function computeCodeDiff(beforeCode: string, afterCode: string): CodeDiffResult {
  const a = beforeCode.replace(/\r\n/g, '\n').split('\n');
  const b = afterCode.replace(/\r\n/g, '\n').split('\n');
  const m = a.length;
  const n = b.length;

  // Build DP table for Longest Common Subsequence
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i].trim() === b[j].trim()) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let sameCount = 0;
  let addedCount = 0;
  let removedCount = 0;

  while (i < m && j < n) {
    if (a[i].trim() === b[j].trim()) {
      lines.push({ kind: 'same', text: b[j], leftLine: i + 1, rightLine: j + 1 });
      sameCount += 1;
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ kind: 'removed', text: a[i], leftLine: i + 1 });
      removedCount += 1;
      i += 1;
    } else {
      lines.push({ kind: 'added', text: b[j], rightLine: j + 1 });
      addedCount += 1;
      j += 1;
    }
  }

  while (i < m) {
    lines.push({ kind: 'removed', text: a[i], leftLine: i + 1 });
    removedCount += 1;
    i += 1;
  }
  while (j < n) {
    lines.push({ kind: 'added', text: b[j], rightLine: j + 1 });
    addedCount += 1;
    j += 1;
  }

  const totalUnique = Math.max(1, sameCount + addedCount + removedCount);
  const similarityPct = Math.round((sameCount / totalUnique) * 100);
  return { lines, addedCount, removedCount, similarityPct };
}
