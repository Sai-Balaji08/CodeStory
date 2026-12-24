import { useMemo, useState } from 'react';
import { ArrowRight, Compass, Loader2, Sparkles, Target } from 'lucide-react';
import type { LanguageId } from '../data/languageTracks';
import {
  buildLocalAdaptiveChallenge,
  computeSkillProfile,
  type AdaptiveChallengeCard,
} from '../utils/skillGraph';
import type { ProgressSnapshot } from '../utils/testRunner';
import type { ThemePreset } from '../utils/themes';

interface SkillRadarPanelProps {
  progress: ProgressSnapshot;
  activePreset: ThemePreset;
  onJumpToLanguage: (lang: LanguageId) => void;
}

const FROSTED_CARD =
  'bg-white/76 dark:bg-slate-900/70 backdrop-blur-md border border-white/75 dark:border-slate-700/65 shadow-lg shadow-slate-900/5 dark:shadow-black/30';

export function SkillRadarPanel({
  progress,
  activePreset,
  onJumpToLanguage,
}: SkillRadarPanelProps) {
  const profile = useMemo(() => computeSkillProfile(progress), [progress]);
  const [challenge, setChallenge] = useState<AdaptiveChallengeCard | null>(null);
  const [loading, setLoading] = useState(false);

  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 92;
  const levels = [0.25, 0.5, 0.75, 1.0];
  const axes = profile.languages;

  const pointFor = (idx: number, ratio: number): [number, number] => {
    const angle = (idx / axes.length) * Math.PI * 2 - Math.PI / 2;
    return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
  };

  const polygonPoints = axes
    .map((axis, idx) => {
      // Show a slight minimum visual radius so empty state still forms a legible core
      const r = Math.max(0.08, axis.masteryPct / 100);
      const [x, y] = pointFor(idx, r);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const handleGenerateChallenge = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/adaptive-challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weakestLanguage: profile.weakestLanguage.name,
          weakestConcept: profile.weakestConcept.concept,
          masteryPct: profile.overallPct,
        }),
      });
      if (!res.ok) throw new Error('Use local challenge fallback');
      const data = (await res.json()) as Partial<AdaptiveChallengeCard>;
      if (!data.title || !data.prompt) throw new Error('Incomplete AI payload');
      setChallenge({
        title: data.title,
        languageName: data.languageName ?? profile.weakestLanguage.name,
        concept: data.concept ?? profile.weakestConcept.concept,
        prompt: data.prompt,
        starterSnippet: data.starterSnippet ?? '',
        hint: data.hint ?? 'Break the goal into one small testable helper first.',
        xpBonus: typeof data.xpBonus === 'number' ? data.xpBonus : 75,
        source: 'gemini',
      });
    } catch {
      setChallenge(buildLocalAdaptiveChallenge(profile));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Adaptive Skill Radar and AI Mentor Path"
      className={`${FROSTED_CARD} rounded-2xl p-5 sm:p-7 space-y-6`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-teal-300">
            <Compass className="w-4 h-4" />
            <span>Adaptive Skill Radar &amp; Mentor Path</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Your 8-Language Mastery Map
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void handleGenerateChallenge()}
          disabled={loading}
          className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer shadow-sm"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{loading ? 'Crafting Challenge...' : 'Generate Mini-Challenge'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* SVG 8-axis Radar Chart */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full max-w-[290px] h-auto overflow-visible"
            role="img"
            aria-label={`Radar chart showing ${profile.overallPct}% overall mastery across 8 programming languages`}
          >
            {/* Concentric rings */}
            {levels.map((lvl) => {
              const pts = axes
                .map((_, idx) => {
                  const [x, y] = pointFor(idx, lvl);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={lvl}
                  points={pts}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={0.14}
                  strokeWidth={1}
                  className="text-slate-500 dark:text-slate-400"
                />
              );
            })}

            {/* Axis spokes */}
            {axes.map((axis, idx) => {
              const [x, y] = pointFor(idx, 1);
              return (
                <line
                  key={axis.id}
                  x1={cx}
                  y1={cy}
                  x2={x}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity={0.14}
                  strokeWidth={1}
                  className="text-slate-500 dark:text-slate-400"
                />
              );
            })}

            {/* Mastery fill polygon */}
            <polygon
              points={polygonPoints}
              fill={activePreset.accentHex}
              fillOpacity={0.26}
              stroke={activePreset.accentHex}
              strokeWidth={2.25}
              strokeLinejoin="round"
            />

            {/* Data points & clickable labels */}
            {axes.map((axis, idx) => {
              const r = Math.max(0.08, axis.masteryPct / 100);
              const [px, py] = pointFor(idx, r);
              const [lx, ly] = pointFor(idx, 1.24);
              return (
                <g key={axis.id}>
                  <circle
                    cx={px}
                    cy={py}
                    r={4}
                    fill={activePreset.accentSecondaryHex}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-slate-800 dark:fill-slate-200 text-[10px] font-semibold cursor-pointer"
                    onClick={() => onJumpToLanguage(axis.id)}
                  >
                    {axis.name}
                  </text>
                  <text
                    x={lx}
                    y={ly + 11}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono tabular-nums"
                  >
                    {axis.masteryPct}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Concept Mastery Bars + Recommended Focus */}
        <div className="lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {profile.concepts.map((c) => (
              <div
                key={c.concept}
                className="rounded-xl border border-slate-200/75 dark:border-slate-700/70 bg-white/60 dark:bg-slate-800/50 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {c.concept}
                  </span>
                  <span className="font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                    {c.masteryPct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200/80 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(c.solved > 0 ? 10 : 0, c.masteryPct)}%`,
                      background: `linear-gradient(90deg, ${activePreset.accentHex}, ${activePreset.accentSecondaryHex})`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {c.solved} / {c.total} chapters
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Target className="w-4 h-4 text-indigo-600 dark:text-teal-300 mt-0.5 shrink-0" />
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-slate-900 dark:text-white">
                  Mentor Recommendation: Focus on {profile.weakestLanguage.name}
                </p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Your next biggest unlock is <span className="font-semibold">{profile.weakestConcept.concept}</span> ({profile.weakestLanguage.solved}/{profile.weakestLanguage.total} chapters solved in {profile.weakestLanguage.name}).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onJumpToLanguage(profile.weakestLanguage.id)}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
            >
              <span>Open {profile.weakestLanguage.name}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Generated Adaptive Mini-Challenge Card */}
      {challenge && (
        <div className="rounded-2xl border border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/75 dark:bg-emerald-950/35 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {challenge.source === 'gemini' ? 'Personalized by Gemini' : 'Instant Local Mentor Drill'} · +{challenge.xpBonus} XP Bonus
              </p>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {challenge.title}
              </h3>
            </div>
            <span className="text-xs font-mono font-semibold text-emerald-800 dark:text-emerald-300">
              {challenge.languageName} · {challenge.concept}
            </span>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            {challenge.prompt}
          </p>

          {challenge.starterSnippet && (
            <pre className="rounded-xl bg-[#0F172A] text-emerald-300 font-mono text-xs p-3.5 overflow-x-auto">
              {challenge.starterSnippet}
            </pre>
          )}

          <p className="text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Hint:</span> {challenge.hint}
          </p>
        </div>
      )}
    </section>
  );
}
