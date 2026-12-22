import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  Code2,
  Layers,
  Lightbulb,
  Trophy,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { BADGE_DEFS, COMMUNITY_PEERS } from '../data/challenges';
import { ALL_UNIQUE_CHAPTERS, LANGUAGE_TRACKS, type LanguageId } from '../data/languageTracks';
import { Landing3DScene } from './Landing3DScene';
import type { AuthMode } from './AuthModal';

interface LandingPageViewProps {
  user: User | null;
  onOpenAuth: (mode: AuthMode) => void;
  onEnterApp: (lang?: LanguageId) => void;
}

const TOTAL_TEST_CASES = ALL_UNIQUE_CHAPTERS.reduce((sum, ch) => sum + ch.tests.length, 0);

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Android-first code editor',
    body: 'Quick-insert symbol rails, tailored snippets per chapter, and crisp non-ligature monospace fonts keep phone coding fast and accurate.',
    icon: Code2,
  },
  {
    num: '02',
    title: 'Instant test validation',
    body: 'JavaScript runs safely in a sandboxed browser worker, TypeScript transpiles on demand, and 6 more languages trace strictly through Gemini Helium.',
    icon: ArrowRight,
  },
  {
    num: '03',
    title: 'Tailored AI hints & rubric checks',
    body: 'Pick gentle, guided, or walkthrough hints when stuck, then run calibrated Decision 2 clarity checks to sharpen your coding style.',
    icon: Lightbulb,
  },
  {
    num: '04',
    title: 'Interactive Story Layer Studio',
    body: 'Customize, reorder, recolor, and export clean SVG scene artwork for any chapter across all 8 language tracks.',
    icon: Layers,
  },
];

const RUNTIME_ROWS = [
  {
    group: 'JavaScript',
    engine: 'Sandboxed Web Worker',
    speed: 'Instant local run',
  },
  {
    group: 'TypeScript',
    engine: 'On-demand esbuild + Worker',
    speed: 'Type-stripped local run',
  },
  {
    group: 'Python, Java, C++, C, Go, Rust',
    engine: 'Gemini Helium trace check',
    speed: 'Case-by-case feedback',
  },
];

const FAQ_ITEMS = [
  {
    id: 'faq-install',
    q: 'Do I need to install compilers or editors first?',
    a: 'No. Everything opens directly in your browser on Android or desktop—start writing code in seconds without local SDKs or terminal setup.',
  },
  {
    id: 'faq-unique',
    q: 'Are chapters recycled across different languages?',
    a: 'Never. Every one of the 8 languages has 4 completely original chapters built around its own real idioms—from JS array chaining and TS discriminated unions to C bitwise masks and Rust Result matching.',
  },
  {
    id: 'faq-android',
    q: 'How is the editor tailored for Android phones?',
    a: 'Each chapter ships with tap-friendly symbol buttons, chapter-specific quick snippets, large touch targets, and non-ligature monospace code formatting so typing braces and operators stays effortless.',
  },
  {
    id: 'faq-account',
    q: 'Do I need an account to try StoryCode?',
    a: 'You can explore every chapter and save local drafts as a guest right away. Creating a free account syncs your completed chapters, XP, badges, and leaderboard ranking across devices via Firebase.',
  },
  {
    id: 'faq-hints',
    q: 'How do AI hints and clarity checks work?',
    a: 'When stuck, request a gentle nudge, a guided step, or a full walkthrough without giving up immediately. Passing solutions can also be scored with a clarity rubric to help you write cleaner code.',
  },
  {
    id: 'faq-studio',
    q: 'What is the Story Layer Studio inside the app?',
    a: 'It is a built-in visual scene editor for every chapter where you can toggle layers, tweak sky and character colors, reorder elements, and export clean SVG artwork—unlocking the Scene Artist badge.',
  },
];

export function LandingPageView({ user, onOpenAuth, onEnterApp }: LandingPageViewProps) {
  const scrollProgressRef = useRef<number>(0);
  const [scrollPct, setScrollPct] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [selectedTrackId, setSelectedTrackId] = useState<LanguageId>('js');
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);

  const selectedTrack =
    LANGUAGE_TRACKS.find((track) => track.id === selectedTrackId) ?? LANGUAGE_TRACKS[0];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onMqChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onMqChange);
    return () => mq.removeEventListener('change', onMqChange);
  }, []);

  useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      scrollProgressRef.current = progress;
      setScrollPct(Math.round(progress * 100));
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  const isTwilight = scrollPct >= 66;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-clip">
      {/* Persistent 3D WebGL World reacting continuously to scroll */}
      <Landing3DScene scrollProgressRef={scrollProgressRef} reducedMotion={reducedMotion} />

      {/* Top Scroll Bar Header (Solid high-contrast backing — no backdrop-filter over WebGL) */}
      <header
        className={`fixed top-0 left-0 right-0 z-30 h-16 border-b transition-colors duration-300 ${
          isTwilight
            ? 'bg-[#0E1B33]/95 border-white/15 text-white'
            : 'bg-white/95 border-slate-200/90 text-slate-900'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('hero');
            }}
            className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
          >
            StoryCode
          </a>

          <nav
            aria-label="Landing navigation"
            className={`hidden md:flex items-center gap-6 text-sm font-medium ${
              isTwilight ? 'text-slate-200' : 'text-slate-600'
            }`}
          >
            <button
              type="button"
              onClick={() => scrollToSection('tracks')}
              className="hover:text-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tracks
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('workflow')}
              className="hover:text-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Workflow
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('rewards')}
              className="hover:text-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Badges
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="hover:text-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              FAQ
            </button>
            <button
              type="button"
              onClick={() => onEnterApp()}
              className="hover:text-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => onEnterApp()}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open App
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isTwilight
                      ? 'text-white hover:bg-white/10'
                      : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign up
                </button>
              </>
            )}
          </div>
        </div>

        {/* Hairline scroll progress indicator */}
        <div
          aria-hidden="true"
          className="h-[2px] bg-emerald-500 transition-[transform] duration-150 origin-left"
          style={{ transform: `scaleX(${scrollPct / 100})` }}
        />
      </header>

      {/* Scrollable Semantic DOM Overlay */}
      <main className="relative z-10">
        {/* Beat 1: Hero — Text Left, Unobstructed 3D Lantern Gate Right */}
        <section
          id="hero"
          className="min-h-screen flex items-center pt-20 pb-14 px-4 sm:px-6 max-w-7xl mx-auto"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 bg-white/94 border border-slate-200 rounded-2xl p-6 sm:p-9 shadow-sm space-y-6">
              <p className="text-sm font-medium text-emerald-700">
                8 Language Tracks · {ALL_UNIQUE_CHAPTERS.length} Original Chapters · Built for Android
              </p>

              <h1
                className="font-display font-bold tracking-tight text-slate-900 leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.6rem)' }}
              >
                Learn coding by guiding living stories forward
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Every programming language has its own chapter arc and signature style. Write code in your browser, validate every move instantly, earn badges, and climb the shared leaderboard.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {user ? (
                  <button
                    type="button"
                    onClick={() => onEnterApp()}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Continue Learning</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('signup')}
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Create Free Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login')}
                      className="min-h-[48px] inline-flex items-center justify-center px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Log in
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onEnterApp()}
                  className="min-h-[48px] px-3 text-sm font-semibold text-slate-700 hover:text-emerald-700 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Explore as guest
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-4">
                <div>
                  <p className="font-display text-xl font-bold text-slate-900 tabular-nums">
                    {LANGUAGE_TRACKS.length}
                  </p>
                  <p className="text-xs text-slate-500">Languages</p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-slate-900 tabular-nums">
                    {ALL_UNIQUE_CHAPTERS.length}
                  </p>
                  <p className="text-xs text-slate-500">Unique chapters</p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-slate-900 tabular-nums">
                    {TOTAL_TEST_CASES}
                  </p>
                  <p className="text-xs text-slate-500">Test cases</p>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between text-xs text-slate-500">
                <span>Scroll to travel through the 3D world</span>
                <button
                  type="button"
                  onClick={() => scrollToSection('tracks')}
                  aria-label="Scroll to language tracks"
                  className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-emerald-700 cursor-pointer whitespace-nowrap"
                >
                  <span>Begin journey</span>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Open Viewport Window for the 3D Lantern Gate */}
            <div className="hidden lg:block lg:col-span-6 min-h-[420px]" aria-hidden="true" />
          </div>
        </section>

        {/* Beat 2: 8 Unique Language Tracks — Open 3D Bridge Left, Track Grid Right */}
        <section
          id="tracks"
          className="min-h-[92vh] flex items-center py-20 px-4 sm:px-6 max-w-7xl mx-auto"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="hidden lg:block lg:col-span-5 min-h-[380px]" aria-hidden="true" />

            <div className="lg:col-span-7 bg-white/95 border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-blue-700">
                  No recycled prompts · 8 specialized tracks
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                  Every language solves its own world
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Pick a language below to preview all 4 original chapters, core concepts, and XP rewards before jumping in.
                </p>
              </div>

              {/* Interactive Language Selector Tabs */}
              <div
                role="tablist"
                aria-label="Preview language tracks"
                className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl"
              >
                {LANGUAGE_TRACKS.map((track) => {
                  const active = track.id === selectedTrack.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedTrackId(track.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {track.name}
                    </button>
                  );
                })}
              </div>

              {/* Active Track Chapter Breakdown */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {selectedTrack.name} Track
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {selectedTrack.tagline} · .{selectedTrack.extension} files
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnterApp(selectedTrack.id)}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Start {selectedTrack.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-slate-200">
                  {selectedTrack.chapters.map((chapter, idx) => (
                    <button
                      key={chapter.id}
                      type="button"
                      onClick={() => onEnterApp(selectedTrack.id)}
                      className="w-full text-left py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4 hover:bg-slate-50/80 transition-colors rounded-lg px-1.5 -mx-1.5 cursor-pointer"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-display text-sm font-bold text-slate-900 truncate">
                          0{idx + 1}. {chapter.title}
                        </p>
                        <p className="text-xs text-slate-600">
                          {chapter.concept} · {chapter.difficulty} · {chapter.estimatedMinutes} min
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums whitespace-nowrap shrink-0 pt-0.5">
                        +{chapter.xp} XP
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Beat 3: Workflow & Execution Engine — Numbered Steps Left, 3D Clockwork Vault Right */}
        <section
          id="workflow"
          className="min-h-[92vh] flex items-center py-20 px-4 sm:px-6 max-w-7xl mx-auto"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 bg-white/95 border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-amber-700">
                  Instant feedback loop · Zero setup
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                  Practice with precision on phone or desktop
                </h2>
              </div>

              <div className="divide-y divide-slate-200">
                {WORKFLOW_STEPS.map((step) => (
                  <div key={step.num} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                        {step.num}.
                      </span>
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {step.title}
                      </h3>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed pl-6">
                      {step.body}
                    </p>
                  </div>
                ))}
              </div>

              {/* Execution Engine Breakdown */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  How your code is validated
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3 font-medium">Language</th>
                        <th className="py-2 pr-3 font-medium">Validation path</th>
                        <th className="py-2 font-medium">Feedback</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {RUNTIME_ROWS.map((row) => (
                        <tr key={row.group}>
                          <td className="py-2 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                            {row.group}
                          </td>
                          <td className="py-2 pr-3">{row.engine}</td>
                          <td className="py-2 whitespace-nowrap text-slate-500">{row.speed}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-6 min-h-[400px]" aria-hidden="true" />
          </div>
        </section>

        {/* Beat 4: Badges, XP & Leaderboard — Open 3D Compass Trophy Left, Rewards Panel Right */}
        <section
          id="rewards"
          className="min-h-[94vh] flex items-center py-20 px-4 sm:px-6 max-w-7xl mx-auto"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="hidden lg:block lg:col-span-5 min-h-[380px]" aria-hidden="true" />

            <div className="lg:col-span-7 bg-white/95 border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-medium text-amber-700">
                  Achievements · Streaks · Shared Ranks
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                  Earn badges as your coding range grows
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Every chapter grants XP and every milestone awards a bonus badge—from finishing your first prompt to mastering full tracks across multiple languages.
                </p>
              </div>

              {/* 8 Real Unlockable Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 pt-1">
                {BADGE_DEFS.map((badge) => (
                  <div
                    key={badge.id}
                    className="py-2.5 border-b border-slate-200/80 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-slate-900">
                        {badge.title}
                      </p>
                      <p className="text-xs text-slate-600 leading-snug mt-0.5">
                        {badge.description}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums whitespace-nowrap shrink-0 pt-0.5">
                      +{badge.xpBonus}
                    </span>
                  </div>
                ))}
              </div>

              {/* Sample Community Leaderboard Snapshot */}
              <div className="pt-2 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Sample community leaderboard
                  </h3>
                  <span className="text-xs text-slate-500">Top 3 sample learners</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {COMMUNITY_PEERS.slice(0, 3).map((peer, i) => (
                    <div key={peer.uid} className="py-2 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-slate-400 tabular-nums w-4">
                          #{i + 1}
                        </span>
                        <span className="font-semibold text-slate-900 truncate">
                          {peer.displayName}
                        </span>
                        <span className="text-slate-500 hidden sm:inline">
                          {peer.solvedCount} solved · {peer.streak} streak
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-emerald-700 tabular-nums shrink-0">
                        {peer.xp} XP
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Beat 5: Dusk Archive FAQ — Accessible Accordion Left, 3D Story Archive Pavilion Right */}
        <section
          id="faq"
          className="min-h-[92vh] flex items-center py-20 px-4 sm:px-6 max-w-7xl mx-auto"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 bg-[#14233F]/95 border border-white/15 rounded-2xl p-6 sm:p-8 text-white shadow-xl space-y-5">
              <div className="space-y-2">
                <p className="text-sm font-medium text-emerald-300">
                  Good to know before you begin
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                  Frequently asked questions
                </h2>
              </div>

              <div className="divide-y divide-white/15">
                {FAQ_ITEMS.map((item) => {
                  const isOpen = openFaqId === item.id;
                  return (
                    <div key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`${item.id}-panel`}
                        onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                        className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                      >
                        <span className="font-display text-sm sm:text-base font-semibold text-white group-hover:text-emerald-300 transition-colors">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-300 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-emerald-300' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p
                          id={`${item.id}-panel`}
                          className="text-sm text-slate-200 leading-relaxed pt-2.5 pr-6"
                        >
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-6 min-h-[380px]" aria-hidden="true" />
          </div>
        </section>

        {/* Beat 6: Twilight Lighthouse Finale & Signup/Login Conversion */}
        <section
          id="community"
          className="min-h-[88vh] flex items-center py-20 px-4 sm:px-6 max-w-7xl mx-auto"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 bg-[#14233F]/95 border border-white/15 rounded-2xl p-7 sm:p-10 text-white shadow-xl space-y-6">
              <div className="space-y-3">
                <p className="text-sm font-medium text-emerald-300 flex items-center gap-2">
                  <Trophy className="w-4 h-4" />
                  <span>Badges · Shared Leaderboard · Cloud Sync</span>
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                  Start your first chapter tonight
                </h2>
                <p className="text-base text-slate-200 leading-relaxed max-w-xl">
                  Save your drafts, unlock Track Master badges, and compare your progress against learners around the world.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-white/15">
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
                    {LANGUAGE_TRACKS.length}
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">Language tracks</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
                    {ALL_UNIQUE_CHAPTERS.length}
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">Unique chapters</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
                    {BADGE_DEFS.length}
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">Unlockable badges</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
                    {TOTAL_TEST_CASES}
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">Built-in tests</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {user ? (
                  <button
                    type="button"
                    onClick={() => onEnterApp()}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Open StoryCode App</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('signup')}
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Sign up Free</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login')}
                      className="min-h-[48px] inline-flex items-center justify-center px-5 py-3 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Log in
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onEnterApp()}
                  className="min-h-[48px] px-3 text-sm font-semibold text-slate-200 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Continue as guest
                </button>
              </div>
            </div>

            {/* Open Viewport Window for the Twilight Lighthouse */}
            <div className="hidden lg:block lg:col-span-5 min-h-[380px]" aria-hidden="true" />
          </div>
        </section>

        {/* Quiet 3-Column Footer */}
        <footer className="bg-[#0A1324] border-t border-white/10 text-slate-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8 text-xs">
            <div className="space-y-2">
              <span className="font-display text-base font-bold text-white">StoryCode</span>
              <p className="text-slate-400 leading-relaxed max-w-xs">
                Interactive story-based coding platform for Android and desktop across 8 programming languages.
              </p>
            </div>
            <div className="space-y-2.5">
              <p className="font-semibold text-white">Explore</p>
              <div className="flex flex-col items-start gap-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('tracks')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Language Tracks
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('workflow')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  How It Works
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('rewards')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Badges &amp; Ranks
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('faq')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  FAQ
                </button>
              </div>
            </div>
            <div className="space-y-2.5">
              <p className="font-semibold text-white">Account</p>
              <div className="flex flex-col items-start gap-2">
                <button
                  type="button"
                  onClick={() => onEnterApp()}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Open App as Guest
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Sign up Free
                </button>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
