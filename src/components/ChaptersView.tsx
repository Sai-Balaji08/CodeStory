import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, CheckCircle2, Flame, Moon, Share2, Sparkles, Sun, Trophy } from 'lucide-react';
import {
  ALL_UNIQUE_CHAPTERS,
  LANGUAGE_TRACKS,
  getTrackForLanguage,
  type LanguageId,
  type UniqueChapter,
} from '../data/languageTracks';
import { computeLevel, type ProgressSnapshot } from '../utils/testRunner';
import type { PracticeLog } from '../utils/streakCalendar';
import type { ThemePreset } from '../utils/themes';
import { buildLayeredSvg } from '../utils/svgLayers';
import { SafeSvgPreview } from './SafeSvgPreview';
import { StreakCalendarWidget } from './StreakCalendarWidget';
import { SkillRadarPanel } from './SkillRadarPanel';
import { SyllabusRoadmapPanel } from './SyllabusRoadmapPanel';

interface ChaptersViewProps {
  progress: ProgressSnapshot;
  practiceLog: PracticeLog;
  selectedLanguage: LanguageId;
  onSelectLanguage: (lang: LanguageId) => void;
  isDark: boolean;
  activePreset: ThemePreset;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onOpenShareCard: () => void;
  onToggleTheme: () => void;
  onOpenChallenge: (challengeId: string) => void;
  onOpenStudio: (challengeId: string) => void;
  onClaimStreakReward: (milestoneDays: number) => void;
}

type DifficultyFilter = 'All' | 'Beginner' | 'Easy' | 'Intermediate';

const FROSTED_CARD =
  'bg-white/72 dark:bg-slate-900/66 backdrop-blur-md border border-white/75 dark:border-slate-700/65 shadow-lg shadow-slate-900/5 dark:shadow-black/30';

function RevealSection({
  children,
  className = '',
  delayMs = 0,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    if (immediate) {
      const raf = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [immediate, visible]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible && delayMs > 0 ? `${delayMs}ms` : '0ms' }}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-7 scale-[0.985]'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function ChaptersView({
  progress,
  practiceLog,
  selectedLanguage,
  onSelectLanguage,
  isDark,
  activePreset,
  demoMode,
  onToggleDemoMode,
  onOpenShareCard,
  onToggleTheme,
  onOpenChallenge,
  onOpenStudio,
  onClaimStreakReward,
}: ChaptersViewProps) {
  const [filter, setFilter] = useState<DifficultyFilter>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const levelInfo = computeLevel(progress.xp);
  const completedSet = new Set(progress.completedIds);
  const activeTrack = getTrackForLanguage(selectedLanguage);

  const trackSolvedCount = activeTrack.chapters.filter((ch) => completedSet.has(ch.id)).length;
  const trackTotalCount = activeTrack.chapters.length;
  const trackProgressPct = Math.round((trackSolvedCount / Math.max(1, trackTotalCount)) * 100);

  const nextChapter: UniqueChapter =
    activeTrack.chapters.find((c) => !completedSet.has(c.id)) ?? activeTrack.chapters[0];

  const filtered =
    filter === 'All'
      ? activeTrack.chapters
      : activeTrack.chapters.filter((c) => c.difficulty === filter);

  const handleTrackSwitch = (lang: LanguageId) => {
    setFilter('All');
    onSelectLanguage(lang);
  };

  return (
    <div className="space-y-10 sm:space-y-12 pb-10">
      {/* Hero Split — Left frosted workspace card, Right open live 3D Aurora Observatory window */}
      <RevealSection immediate>
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch lg:min-h-[420px]">
          <div
            className={`lg:col-span-6 ${FROSTED_CARD} rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6 transition-shadow duration-300 hover:shadow-xl`}
          >
          <div className="space-y-3">
            <p className="text-sm font-semibold text-indigo-700 dark:text-teal-300">
              8 Unique Language Tracks · {ALL_UNIQUE_CHAPTERS.length} Original Chapters
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Every language teaches its own unique approach
            </h1>
            <p className="text-base text-slate-700 dark:text-slate-200 max-w-xl leading-relaxed">
              No recycled problems. Each of the 8 languages has 4 original story chapters crafted around its signature idioms, from Python comprehensions and Rust enums to C pointers and Go error returns.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenChallenge(nextChapter.id)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <span>
                {trackSolvedCount === 0
                  ? `Start ${activeTrack.name} Track`
                  : trackSolvedCount === trackTotalCount
                    ? `Replay ${activeTrack.name} Track`
                    : `Continue: ${nextChapter.title}`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenStudio(nextChapter.id)}
              className="min-h-[48px] inline-flex items-center justify-center px-5 py-3 rounded-xl border border-slate-300/80 dark:border-slate-600/80 bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Layer Studio
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-xl border border-slate-300/80 dark:border-slate-600/80 bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
            <button
              type="button"
              onClick={onToggleDemoMode}
              className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                demoMode
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'border border-indigo-200 dark:border-indigo-800 bg-indigo-50/75 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100/80'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{demoMode ? 'Exit Demo Mode' : 'Try Demo Showcase'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenShareCard}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300/70 dark:border-slate-600/70 bg-white/75 dark:bg-slate-800/70 hover:bg-white dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Story Card</span>
            </button>
          </div>
        </div>

        {/* Unobstructed live window straight onto the animated 3D Aurora Observatory */}
        <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-full rounded-2xl bg-transparent flex items-end justify-between p-1 sm:p-2">
          <div className="bg-white/75 dark:bg-slate-900/70 backdrop-blur-md border border-white/75 dark:border-slate-700/60 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-4 w-full shadow-sm">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-indigo-700 dark:text-teal-300">
                Aurora Observatory
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300 truncate">
                Scroll to glide through 3D portals &amp; aurora skies
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                document.getElementById('workspace-tracks')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span>Explore</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
      </RevealSection>

      {/* Language Track Selector + Approach Card */}
      <RevealSection delayMs={80}>
      <section id="workspace-tracks" className="space-y-4 scroll-mt-20" aria-label="Choose programming language track">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white drop-shadow-sm">
            Choose Your Language Track
          </h2>
          <p className="text-xs font-medium text-slate-700 dark:text-slate-200 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border border-slate-200/60 dark:border-slate-700/60">
            {activeTrack.name} · {activeTrack.executionLabel}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Programming language tracks"
          className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin"
        >
          {LANGUAGE_TRACKS.map((track) => {
            const active = track.id === selectedLanguage;
            const solvedCount = track.chapters.filter((ch) => completedSet.has(ch.id)).length;
            const trackDone = solvedCount === track.chapters.length;
            return (
              <button
                key={track.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTrackSwitch(track.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                    : 'bg-white/84 dark:bg-slate-900/78 backdrop-blur-md border border-white/80 dark:border-slate-700/70 text-slate-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <span className="font-mono text-xs opacity-65">.{track.extension}</span>
                <span>{track.name}</span>
                {trackDone ? (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${active ? 'text-emerald-400 dark:text-emerald-600' : 'text-emerald-600 dark:text-emerald-400'}`}
                  />
                ) : (
                  <span className="font-mono text-[11px] opacity-60 tabular-nums">
                    {solvedCount}/{track.chapters.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Track Approach Banner */}
        <div
          className={`${FROSTED_CARD} rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 transition-colors duration-300`}
        >
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <span>{activeTrack.approachTitle}</span>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <span className="text-slate-600 dark:text-slate-400">{activeTrack.tagline}</span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {activeTrack.approachSummary}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-0.5">
              Focus: {activeTrack.keyStrengths.join(' · ')}
            </p>
          </div>

          <div className="lg:min-w-[220px] space-y-2 shrink-0">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                {activeTrack.name} track progress
              </span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                {trackSolvedCount} / {trackTotalCount}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${trackProgressPct}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeTrack.executionLabel}
            </p>
            <button
              type="button"
              onClick={() => {
                document.getElementById('open-syllabus')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="text-xs font-semibold text-indigo-700 dark:text-teal-300 hover:underline cursor-pointer"
            >
              View full {activeTrack.name} syllabus ↓
            </button>
          </div>
        </div>
      </section>
      </RevealSection>

      {/* Progress Strip */}
      <RevealSection delayMs={90}>
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Learning progress summary">
        <div
          className={`${FROSTED_CARD} rounded-2xl p-4 sm:p-5 transition-transform duration-300 hover:-translate-y-0.5`}
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Current Level</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            Level {levelInfo.level}
          </p>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {levelInfo.currentXp} / {levelInfo.nextLevelXp} XP to next
          </p>
        </div>

        <div
          className={`${FROSTED_CARD} rounded-2xl p-4 sm:p-5 transition-transform duration-300 hover:-translate-y-0.5`}
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total XP</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {progress.xp}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {progress.earnedBadgeIds.length} {progress.earnedBadgeIds.length === 1 ? 'badge' : 'badges'} · {progress.solvedLangs.length} {progress.solvedLangs.length === 1 ? 'language' : 'languages'}
          </p>
        </div>

        <div
          className={`${FROSTED_CARD} rounded-2xl p-4 sm:p-5 transition-transform duration-300 hover:-translate-y-0.5`}
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Unique Chapters Solved</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {progress.completedIds.length} / {ALL_UNIQUE_CHAPTERS.length}
          </p>
          <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5" />
            <span>
              {progress.completedIds.length === ALL_UNIQUE_CHAPTERS.length
                ? 'All tracks complete'
                : 'Keep exploring'}
            </span>
          </p>
        </div>

        <div
          className={`${FROSTED_CARD} rounded-2xl p-4 sm:p-5 transition-transform duration-300 hover:-translate-y-0.5`}
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Winning Streak</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums flex items-center gap-2">
            <span>{progress.streak}</span>
            <Flame className="w-5 h-5 text-amber-500" />
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Consecutive unique chapters
          </p>
        </div>
      </section>
      </RevealSection>

      {/* Daily Streak Calendar & Bonus Rewards */}
      <RevealSection delayMs={100}>
        <StreakCalendarWidget
          practiceLog={practiceLog}
          onClaimReward={onClaimStreakReward}
          onStartPractice={() => onOpenChallenge(nextChapter.id)}
        />
      </RevealSection>

      {/* Adaptive Skill Radar & AI Mentor Path */}
      <RevealSection delayMs={110}>
        <SkillRadarPanel
          progress={progress}
          activePreset={activePreset}
          onJumpToLanguage={(lang) => {
            onSelectLanguage(lang);
            document.getElementById('workspace-tracks')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      </RevealSection>

      {/* Active Track's 4 Unique Story Chapters */}
      <RevealSection delayMs={100}>
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white drop-shadow-sm">
              {activeTrack.name} Story Chapters
            </h2>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {trackTotalCount} unique chapters written specifically for {activeTrack.name}.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter chapters by difficulty"
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl self-start sm:self-auto"
          >
            {(['All', 'Beginner', 'Easy', 'Intermediate'] as DifficultyFilter[]).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={filter === item}
                onClick={() => setFilter(item)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === item
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className={`${FROSTED_CARD} rounded-2xl p-8 text-center space-y-2`}>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No {filter.toLowerCase()} chapters in the {activeTrack.name} track.
            </p>
            <button
              type="button"
              onClick={() => setFilter('All')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Show all {trackTotalCount} chapters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((ch) => {
              const solved = completedSet.has(ch.id);
              const showFallbackSvg = !ch.imageUrl || Boolean(failedImages[ch.id]);

              return (
                <article
                  key={ch.id}
                  className={`${FROSTED_CARD} rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-md`}
                >
                  <div>
                    <div className="aspect-[16/9] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
                      {!showFallbackSvg && ch.imageUrl ? (
                        <img
                          src={ch.imageUrl}
                          alt={`Illustration for ${ch.title}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [ch.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <SafeSvgPreview
                          svg={buildLayeredSvg(ch.id, ch.defaultLayers, ch.sceneTheme)}
                          className="w-full h-full"
                        />
                      )}
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="truncate">
                          Chapter {ch.number} · {ch.concept}
                        </span>
                        {solved && (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Solved
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        {ch.title}
                      </h3>

                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {ch.storyText}
                      </p>

                      <p className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 rounded-xl px-3.5 py-2 leading-relaxed">
                        <span className="font-semibold">{activeTrack.name} approach:</span>{' '}
                        {ch.languageApproach}
                      </p>

                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums pt-0.5">
                        {ch.difficulty} · {ch.xp} XP · {ch.estimatedMinutes} min
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenChallenge(ch.id)}
                      className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        solved
                          ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      <span>{solved ? 'Review Code' : 'Play Chapter'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      </RevealSection>

      {/* Open Learning Syllabus & Free Reference Guides */}
      <RevealSection delayMs={100}>
        <SyllabusRoadmapPanel
          selectedLanguage={selectedLanguage}
          activePreset={activePreset}
        />
      </RevealSection>
    </div>
  );
}
