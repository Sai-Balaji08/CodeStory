import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, CheckCircle2, Flame, Moon, Sun, Trophy } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/challenges';
import {
  ALL_UNIQUE_CHAPTERS,
  LANGUAGE_TRACKS,
  getTrackForLanguage,
  type LanguageId,
  type UniqueChapter,
} from '../data/languageTracks';
import { computeLevel, type ProgressSnapshot } from '../utils/testRunner';
import type { PracticeLog } from '../utils/streakCalendar';
import { buildLayeredSvg } from '../utils/svgLayers';
import { SafeSvgPreview } from './SafeSvgPreview';
import { StreakCalendarWidget } from './StreakCalendarWidget';

interface ChaptersViewProps {
  progress: ProgressSnapshot;
  practiceLog: PracticeLog;
  selectedLanguage: LanguageId;
  onSelectLanguage: (lang: LanguageId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenChallenge: (challengeId: string) => void;
  onOpenStudio: (challengeId: string) => void;
  onClaimStreakReward: (milestoneDays: number) => void;
}

type DifficultyFilter = 'All' | 'Beginner' | 'Easy' | 'Intermediate';

const FROSTED_CARD =
  'bg-white/88 dark:bg-slate-900/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-700/70 shadow-sm';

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
    if (immediate) return true;
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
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
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible && delayMs > 0 ? `${delayMs}ms` : '0ms' }}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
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
    <div className="space-y-8 pb-8">
      {/* Hero Split */}
      <RevealSection immediate>
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div
            className={`lg:col-span-7 ${FROSTED_CARD} rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6 transition-shadow duration-300 hover:shadow-md`}
          >
          <div className="space-y-3">
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
              8 Unique Language Tracks · {ALL_UNIQUE_CHAPTERS.length} Original Chapters
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Every language teaches its own unique approach
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              No recycled problems. Each of the 8 languages has 4 original story chapters crafted around its signature idioms, from Python comprehensions and Rust enums to C pointers and Go error returns.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenChallenge(nextChapter.id)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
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
              className="min-h-[48px] inline-flex items-center justify-center px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Layer Studio
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 relative min-h-[220px]">
          {!failedImages.hero ? (
            <img
              src={HERO_IMAGE_URL}
              alt="A young traveler holding a glowing emerald lantern along a winding path toward a floating lighthouse"
              referrerPolicy="no-referrer"
              onError={() => setFailedImages((prev) => ({ ...prev, hero: true }))}
              className="w-full h-full object-cover lg:h-full"
            />
          ) : (
            <SafeSvgPreview
              svg={buildLayeredSvg(
                activeTrack.chapters[0].id,
                activeTrack.chapters[0].defaultLayers,
                activeTrack.chapters[0].sceneTheme,
              )}
              className="w-full h-full"
            />
          )}
        </div>
      </section>
      </RevealSection>

      {/* Language Track Selector + Approach Card */}
      <RevealSection delayMs={60}>
      <section className="space-y-4" aria-label="Choose programming language track">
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
                    : 'bg-white/88 dark:bg-slate-900/86 backdrop-blur-md border border-slate-200/85 dark:border-slate-700/70 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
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
    </div>
  );
}
