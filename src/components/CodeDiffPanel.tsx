import { useMemo } from 'react';
import { GitCompareArrows } from 'lucide-react';
import { computeCodeDiff } from '../utils/codeDiff';

interface CodeDiffPanelProps {
  userCode: string;
  solutionCode: string;
  languageName: string;
  onApplySolution?: () => void;
}

export function CodeDiffPanel({
  userCode,
  solutionCode,
  languageName,
  onApplySolution,
}: CodeDiffPanelProps) {
  const diff = useMemo(
    () => computeCodeDiff(userCode, solutionCode),
    [userCode, solutionCode],
  );

  return (
    <section
      aria-label="Before and after idiomatic code diff"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitCompareArrows className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Idiomatic {languageName} Diff
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
            {diff.similarityPct}% match
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-emerald-600 dark:text-emerald-400">+{diff.addedCount}</span>
          <span className="text-rose-600 dark:text-rose-400">-{diff.removedCount}</span>
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#0F172A] text-xs font-mono max-h-[260px] overflow-y-auto">
        {diff.lines.map((line, idx) => {
          const rowClass =
            line.kind === 'added'
              ? 'bg-emerald-950/70 text-emerald-200'
              : line.kind === 'removed'
                ? 'bg-rose-950/65 text-rose-200'
                : 'text-slate-300';
          const prefix = line.kind === 'added' ? '+' : line.kind === 'removed' ? '-' : ' ';
          return (
            <div key={`${idx}-${line.kind}`} className={`flex gap-3 px-3 py-0.5 ${rowClass}`}>
              <span className="select-none text-slate-500 w-6 text-right shrink-0 tabular-nums">
                {line.leftLine ?? ''}
              </span>
              <span className="select-none text-slate-500 w-6 text-right shrink-0 tabular-nums">
                {line.rightLine ?? ''}
              </span>
              <span className="select-none opacity-70 w-3 shrink-0">{prefix}</span>
              <span className="whitespace-pre-wrap break-all flex-1">{line.text || ' '}</span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>Red lines are in your draft; green lines show the reference {languageName} idiom.</span>
        {onApplySolution && diff.similarityPct < 100 && (
          <button
            type="button"
            onClick={onApplySolution}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
          >
            Load reference solution
          </button>
        )}
      </div>
    </section>
  );
}
