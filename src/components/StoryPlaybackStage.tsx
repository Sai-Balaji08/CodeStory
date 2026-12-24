import { useEffect, useState } from 'react';
import { CheckCircle2, Play, Sparkles, XCircle } from 'lucide-react';
import type { SvgLayerDef } from '../data/challenges';
import type { UniqueChapter } from '../data/languageTracks';
import type { RunTestsSummary } from '../utils/testRunner';
import { buildLayeredSvg } from '../utils/svgLayers';
import { SafeSvgPreview } from './SafeSvgPreview';

interface StoryPlaybackStageProps {
  chapterId: string;
  chapterTitle: string;
  sceneTheme?: UniqueChapter['sceneTheme'];
  layers: SvgLayerDef[];
  summary: RunTestsSummary | null;
  running: boolean;
}

const CONFETTI_SEEDS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: 6 + ((i * 19) % 88),
  delay: (i % 6) * 90,
  color: ['#10B981', '#38BDF8', '#F59E0B', '#A78BFA', '#FB7185'][i % 5],
  size: 5 + (i % 4) * 2,
}));

export function StoryPlaybackStage({
  chapterId,
  chapterTitle,
  sceneTheme,
  layers,
  summary,
  running,
}: StoryPlaybackStageProps) {
  const [beatIndex, setBeatIndex] = useState<number>(-1);
  const [celebrating, setCelebrating] = useState<boolean>(false);
  const [replayKey, setReplayKey] = useState<number>(0);

  const svg = buildLayeredSvg(chapterId, layers, sceneTheme);
  const passedAll = Boolean(summary?.passedAll);
  const passCount = summary?.passedCount ?? 0;
  const totalCount = summary?.totalCount ?? 0;
  const energyRatio = totalCount > 0 ? passCount / totalCount : 0;

  // Replay beat animation when a test run finishes or user clicks Replay Scene
  useEffect(() => {
    if (!summary) {
      setBeatIndex(-1);
      setCelebrating(false);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setBeatIndex(summary.results.length - 1);
      setCelebrating(summary.passedAll);
      return;
    }

    setBeatIndex(0);
    setCelebrating(false);
    const timers: Array<ReturnType<typeof setTimeout>> = [];

    summary.results.forEach((_, idx) => {
      if (idx === 0) return;
      timers.push(setTimeout(() => setBeatIndex(idx), idx * 320));
    });

    if (summary.passedAll) {
      timers.push(
        setTimeout(() => setCelebrating(true), Math.max(200, summary.results.length * 320)),
      );
      timers.push(setTimeout(() => setCelebrating(false), 3800));
    }

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [summary, replayKey]);

  const filterBrightness = running
    ? 'brightness-105 saturate-110'
    : passedAll
      ? 'brightness-110 saturate-125'
      : summary && passCount === 0
        ? 'brightness-90 saturate-75'
        : 'brightness-100';

  return (
    <div className="relative aspect-[16/9] w-full bg-slate-900 overflow-hidden group">
      <div
        className={`w-full h-full transition-all duration-700 ease-out ${filterBrightness} ${
          running ? 'scale-[1.03]' : passedAll ? 'scale-[1.02]' : 'scale-100'
        }`}
      >
        <SafeSvgPreview svg={svg} className="w-full h-full" />
      </div>

      {/* Atmospheric pulse aura synced to test execution */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          passedAll
            ? 'opacity-100 bg-gradient-to-t from-emerald-500/25 via-transparent to-sky-400/10'
            : running
              ? 'opacity-100 bg-gradient-to-tr from-indigo-500/20 via-transparent to-teal-400/20 animate-pulse'
              : 'opacity-0'
        }`}
      />

      {/* Celebratory confetti particles on full pass */}
      {celebrating && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {CONFETTI_SEEDS.map((c) => (
            <span
              key={`${replayKey}-${c.id}`}
              style={{
                left: `${c.left}%`,
                top: '-10px',
                width: `${c.size}px`,
                height: `${c.size}px`,
                backgroundColor: c.color,
                animationDelay: `${c.delay}ms`,
              }}
              className="absolute rounded-sm opacity-90 animate-bounce"
            />
          ))}
        </div>
      )}

      {/* Top corner live badge */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/75 backdrop-blur-md text-white text-[11px] font-semibold">
          {running ? (
            <>
              <Sparkles className="w-3 h-3 text-teal-300 animate-spin" />
              <span>Simulating story...</span>
            </>
          ) : passedAll ? (
            <>
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>Scene Unlocked</span>
            </>
          ) : summary ? (
            <>
              <XCircle className="w-3 h-3 text-amber-300" />
              <span>
                {passCount}/{totalCount} beats active
              </span>
            </>
          ) : (
            <span>Live Scene: {chapterTitle}</span>
          )}
        </span>

        {summary && (
          <button
            type="button"
            onClick={() => setReplayKey((k) => k + 1)}
            className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-900 backdrop-blur-md text-white text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Play className="w-3 h-3" />
            <span>Replay</span>
          </button>
        )}
      </div>

      {/* Bottom beat timeline synced to test cases */}
      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent px-3 pb-2.5 pt-6">
        <div className="flex items-center gap-1.5">
          {summary ? (
            summary.results.map((r, idx) => {
              const reached = idx <= beatIndex || beatIndex === -1;
              return (
                <div
                  key={r.id}
                  title={`${r.label}: ${r.passed ? 'Passed' : 'Failed'}`}
                  className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                    !reached
                      ? 'bg-white/25'
                      : r.passed
                        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                        : 'bg-rose-400'
                  }`}
                />
              );
            })
          ) : (
            <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-teal-400 transition-all duration-500"
                style={{ width: `${Math.max(12, energyRatio * 100)}%` }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
