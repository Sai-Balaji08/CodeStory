import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { traceCodeExecution, type TraceVariable } from '../utils/stepTracer';

interface StepDebuggerPanelProps {
  code: string;
  languageId: string;
  languageName: string;
  functionName: string;
  firstTestInput: readonly unknown[];
}

function getBadgeClass(badge: TraceVariable['badge']): string {
  switch (badge) {
    case '&mut':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300/60 dark:border-amber-800';
    case '&borrow':
      return 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-300/60 dark:border-sky-800';
    case 'move':
      return 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 border-violet-300/60 dark:border-violet-800';
    case 'ptr':
    case 'ref':
      return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300/60 dark:border-rose-800';
    default:
      return '';
  }
}

export function StepDebuggerPanel({
  code,
  languageId,
  languageName,
  functionName,
  firstTestInput,
}: StepDebuggerPanelProps) {
  const trace = useMemo(
    () => traceCodeExecution(code, languageId, firstTestInput, functionName),
    [code, languageId, firstTestInput, functionName],
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [code, languageId, functionName]);

  useEffect(() => {
    if (!playing || trace.steps.length <= 1) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= trace.steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 950);
    return () => clearInterval(timer);
  }, [playing, trace.steps.length]);

  const current = trace.steps[Math.min(stepIdx, Math.max(0, trace.steps.length - 1))];
  if (!current) return null;

  return (
    <section
      aria-label="Visual step-by-step code debugger"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Step-by-Step Memory Tracer
          </h2>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {trace.mode === 'live-sim' ? 'Live JS/TS Watch' : `${languageName} Memory Walk`} · Step{' '}
          {stepIdx + 1}/{trace.steps.length}
        </span>
      </div>

      {/* Controls & Timeline Scrubber */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setStepIdx(0);
          }}
          aria-label="Restart trace"
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setStepIdx((i) => Math.max(0, i - 1));
          }}
          disabled={stepIdx === 0}
          aria-label="Previous step"
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            if (stepIdx >= trace.steps.length - 1) setStepIdx(0);
            setPlaying((p) => !p);
          }}
          className="min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{playing ? 'Pause' : 'Play Trace'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setStepIdx((i) => Math.min(trace.steps.length - 1, i + 1));
          }}
          disabled={stepIdx >= trace.steps.length - 1}
          aria-label="Next step"
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <input
          type="range"
          min={0}
          max={Math.max(0, trace.steps.length - 1)}
          value={stepIdx}
          onChange={(e) => {
            setPlaying(false);
            setStepIdx(Number(e.target.value));
          }}
          aria-label="Trace step timeline"
          className="flex-1 min-w-[120px] accent-indigo-600 cursor-pointer"
        />
      </div>

      {/* Active Line Banner */}
      <div className="rounded-xl bg-[#0F172A] text-slate-100 p-3.5 space-y-1.5 border border-slate-800">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-indigo-300">
          <span>Line {current.line}</span>
          {trace.truncated && <span className="text-amber-300">Capped at 40 steps</span>}
        </div>
        <pre className="text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all">
          {current.codeText}
        </pre>
        <p className="text-xs text-slate-300 leading-relaxed pt-1 border-t border-slate-800">
          {current.explanation}
        </p>
      </div>

      {/* Memory / Variable Watch Grid */}
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Memory &amp; Variables
        </p>
        {current.variables.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No local variables bound yet at this step.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {current.variables.map((v) => {
              const changed = current.changedNames.includes(v.name);
              return (
                <div
                  key={v.name}
                  className={`rounded-xl border p-3 transition-colors ${
                    changed
                      ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white truncate">
                      {v.name}
                    </span>
                    {v.badge && (
                      <span
                        className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${getBadgeClass(v.badge)}`}
                      >
                        {v.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-xs text-indigo-700 dark:text-teal-300 break-all">
                    {v.value}
                  </p>
                  {v.note && (
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {v.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
