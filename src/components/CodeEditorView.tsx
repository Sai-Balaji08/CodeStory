import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Gauge,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { SvgLayerDef } from '../data/challenges';
import {
  LANGUAGE_TRACKS,
  type LanguageId,
  type LanguageTrack,
  type UniqueChapter,
} from '../data/languageTracks';
import {
  runChallengeInWorker,
  type RunTestsSummary,
} from '../utils/testRunner';
import { loadDraftCode, saveDraftCode } from '../utils/progress';
import { StoryPlaybackStage } from './StoryPlaybackStage';
import { StepDebuggerPanel } from './StepDebuggerPanel';
import { CodeDiffPanel } from './CodeDiffPanel';
import { VoiceToCodeBar } from './VoiceToCodeBar';

export type HintLevel = 'gentle' | 'guided' | 'walkthrough';

interface HintResponse {
  title: string;
  hint: string;
  nextStep: string;
  conceptTip: string;
  level: HintLevel;
}

export interface RubricScoreResponse {
  hardcoded: {
    probability: number;
    confidence: number;
    flagged: boolean;
  } | null;
  approach: {
    choice: string;
    confidence: number;
    probabilities: Record<string, number>;
  } | null;
  clarity: {
    score: number;
    maxScore: number;
    percent: number;
    label: string;
    confidence: number;
    topLevelProbability: number;
  } | null;
}

interface CodeEditorViewProps {
  chapter: UniqueChapter;
  track: LanguageTrack;
  selectedLanguage: LanguageId;
  onSelectLanguage: (lang: LanguageId) => void;
  layers: SvgLayerDef[];
  isSolved: boolean;
  onBack: () => void;
  onSelectChallenge: (id: string) => void;
  onChallengePassed: (chapter: UniqueChapter, lang: LanguageId) => void;
  onHintUsed: () => void;
  onRubricScored: (clarityPercent: number) => void;
}

const APPROACH_LABELS: Record<string, string> = {
  direct_expression: 'Direct Expression',
  conditional_branch: 'Conditional Branch',
  loop_iteration: 'Loop Iteration',
  array_helper: 'Helper / Method',
  other: 'Draft / Other',
};

export function CodeEditorView({
  chapter,
  track,
  selectedLanguage,
  onSelectLanguage,
  layers,
  isSolved,
  onBack,
  onSelectChallenge,
  onChallengePassed,
  onHintUsed,
  onRubricScored,
}: CodeEditorViewProps) {
  const [code, setCode] = useState(() =>
    loadDraftCode(chapter.id, selectedLanguage, chapter.starterCode),
  );
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<RunTestsSummary | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [showStoryMobile, setShowStoryMobile] = useState(true);

  const [hintLevel, setHintLevel] = useState<HintLevel>('gentle');
  const [hintLoading, setHintLoading] = useState(false);
  const [hintData, setHintData] = useState<HintResponse | null>(null);
  const [hintError, setHintError] = useState<string | null>(null);

  const [rubricLoading, setRubricLoading] = useState(false);
  const [rubricData, setRubricData] = useState<RubricScoreResponse | null>(null);
  const [rubricError, setRubricError] = useState<string | null>(null);

  const editorRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setCode(loadDraftCode(chapter.id, selectedLanguage, chapter.starterCode));
    setSummary(null);
    setRunError(null);
    setHintData(null);
    setHintError(null);
    setRubricData(null);
    setRubricError(null);
  }, [chapter.id, selectedLanguage, chapter.starterCode]);

  useEffect(() => {
    saveDraftCode(chapter.id, selectedLanguage, code);
  }, [chapter.id, selectedLanguage, code]);

  const currentIdx = track.chapters.findIndex((c) => c.id === chapter.id);
  const nextChapter = track.chapters[currentIdx + 1] ?? null;

  const insertSnippet = (snippet: string) => {
    const el = editorRef.current;
    if (!el) {
      setCode((prev) => `${prev}${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const updated = code.slice(0, start) + snippet + code.slice(end);
    setCode(updated);
    requestAnimationFrame(() => {
      el.focus();
      const caret = start + snippet.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const handleRunTests = async () => {
    setRunning(true);
    setRunError(null);
    try {
      let result: RunTestsSummary;
      if (track.executionMode === 'browser') {
        result = await runChallengeInWorker(code, chapter, 1200, chapter.functionName);
      } else if (track.executionMode === 'transpile') {
        const res = await fetch('/api/transpile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        });
        const payload = (await res.json()) as { jsCode?: string; error?: string };
        if (!res.ok || !payload.jsCode) {
          throw new Error(payload.error || 'TypeScript compilation failed.');
        }
        result = await runChallengeInWorker(payload.jsCode, chapter, 1200, chapter.functionName);
      } else {
        const res = await fetch('/api/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            languageName: track.name,
            challengeTitle: chapter.title,
            storyGoal: `${chapter.storyText} Objective: ${chapter.objective} Idiomatic approach: ${chapter.languageApproach}`,
            functionName: chapter.functionName,
            userCode: code,
            tests: chapter.tests,
          }),
        });
        const payload = (await res.json()) as RunTestsSummary & { error?: string };
        if (!res.ok) {
          throw new Error(payload.error || `Could not evaluate ${track.name} code.`);
        }
        result = payload;
      }

      setSummary(result);
      if (result.passedAll) {
        onChallengePassed(chapter, selectedLanguage);
      }
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Unable to run tests right now.');
    } finally {
      setRunning(false);
    }
  };

  const handleReset = () => {
    setCode(chapter.starterCode);
    setSummary(null);
    setRunError(null);
    setHintData(null);
    setHintError(null);
    setRubricData(null);
    setRubricError(null);
  };

  const handleShowSolution = () => {
    setCode(chapter.solutionCode);
    setSummary(null);
    setRunError(null);
  };

  const handleRequestHint = async () => {
    setHintLoading(true);
    setHintError(null);
    try {
      const failedTests = summary
        ? summary.results
            .filter((r) => !r.passed)
            .map((r) => ({
              label: r.label,
              expected: r.expectedText,
              actual: r.actualText,
            }))
        : [];

      const response = await fetch('/api/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          languageName: track.name,
          challengeTitle: chapter.title,
          storyGoal: `${chapter.storyText} Objective: ${chapter.objective} Idiomatic approach: ${chapter.languageApproach}`,
          functionName: chapter.functionName,
          userCode: code,
          level: hintLevel,
          failedTests,
        }),
      });
      const payload = (await response.json()) as HintResponse & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || 'Could not load AI hint.');
      }
      setHintData(payload);
      onHintUsed();
    } catch (err) {
      setHintError(err instanceof Error ? err.message : 'Unable to reach AI hint service.');
    } finally {
      setHintLoading(false);
    }
  };

  const handleScoreCode = async () => {
    setRubricLoading(true);
    setRubricError(null);
    try {
      const response = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          languageName: track.name,
          challengeTitle: chapter.title,
          storyGoal: `${chapter.storyText} Objective: ${chapter.objective}`,
          functionName: chapter.functionName,
          userCode: code,
          passedAll: Boolean(summary?.passedAll),
        }),
      });
      const payload = (await response.json()) as RubricScoreResponse & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || 'Could not score code right now.');
      }
      setRubricData(payload);
      if (payload.clarity) {
        onRubricScored(payload.clarity.percent);
      }
    } catch (err) {
      setRubricError(err instanceof Error ? err.message : 'Unable to reach rubric scoring service.');
    } finally {
      setRubricLoading(false);
    }
  };

  const lineNumbers = code.split('\n').map((_, idx) => idx + 1);

  return (
    <div className="space-y-5 pb-10">
      {/* Top Workspace Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chapters"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {track.name} · Chapter {chapter.number} · {chapter.concept} · {chapter.xp} XP
              {isSolved ? ' · Solved' : ''}
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">
              {chapter.title}
            </h1>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="sr-only">Switch {track.name} chapter</span>
          <select
            aria-label={`Switch ${track.name} chapter`}
            value={chapter.id}
            onChange={(e) => onSelectChallenge(e.target.value)}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            {track.chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.number}. {c.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Horizontal Language Track Switcher */}
      <div
        role="tablist"
        aria-label="Switch language track"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin"
      >
        {LANGUAGE_TRACKS.map((t) => {
          const active = t.id === selectedLanguage;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectLanguage(t.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {t.name}
            </button>
          );
        })}
      </div>

      {/* Main Two-Zone Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Zone: Story Brief, Live Scene, AI Hint & Rubric */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowStoryMobile((v) => !v)}
              className="lg:hidden w-full min-h-[48px] px-4 py-3 flex items-center justify-between text-left font-semibold text-sm text-slate-900 dark:text-white cursor-pointer"
              aria-expanded={showStoryMobile}
            >
              <span>Story Mission</span>
              {showStoryMobile ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            <div className={`${showStoryMobile ? 'block' : 'hidden'} lg:block`}>
              <StoryPlaybackStage
                chapterId={chapter.id}
                chapterTitle={chapter.title}
                sceneTheme={chapter.sceneTheme}
                layers={layers}
                summary={summary}
                running={running}
              />
              <div className="p-5 space-y-3">
                <h2 className="hidden lg:block font-display text-lg font-bold text-slate-900 dark:text-white">
                  Story Mission
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {chapter.storyText}
                </p>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Goal
                    </p>
                    <p className="mt-0.5 text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                      {chapter.objective}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 px-3.5 py-2.5">
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      Why {track.name} does it this way
                    </p>
                    <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {chapter.languageApproach}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* AI Hint Card */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {track.name} AI Hint
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Gemini Helium</span>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {(['gentle', 'guided', 'walkthrough'] as HintLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setHintLevel(lvl)}
                  className={`min-h-[36px] flex-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    hintLevel === lvl
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRequestHint}
              disabled={hintLoading}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {hintLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lightbulb className="w-4 h-4" />}
              <span>{hintLoading ? 'Thinking...' : 'Get Hint'}</span>
            </button>

            {hintError && (
              <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{hintError}</span>
              </div>
            )}

            {hintData && (
              <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 space-y-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{hintData.title}</p>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {hintData.hint}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-semibold">Next step:</span> {hintData.nextStep}
                </p>
                <p className="text-xs text-blue-700 dark:text-blue-300">
                  <span className="font-semibold">Takeaway:</span> {hintData.conceptTip}
                </p>
              </div>
            )}
          </section>

          {/* Rubric Scoring Card (Gemini Decision 2) */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Rubric Check
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Decision 2</span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Calibrated check for general logic, coding style, and readability in {track.name}.
            </p>

            <button
              type="button"
              onClick={handleScoreCode}
              disabled={rubricLoading}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-900 dark:text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {rubricLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
              <span>{rubricLoading ? 'Scoring...' : 'Score My Code'}</span>
            </button>

            {rubricError && (
              <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{rubricError}</span>
              </div>
            )}

            {rubricData && (
              <div className="space-y-3 pt-1">
                {rubricData.clarity && (
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Code Clarity
                      </span>
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {rubricData.clarity.percent}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all"
                        style={{ width: `${rubricData.clarity.percent}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {rubricData.clarity.label}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {rubricData.approach && (
                    <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                      <p className="text-slate-500 dark:text-slate-400">Approach</p>
                      <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                        {APPROACH_LABELS[rubricData.approach.choice] ?? rubricData.approach.choice}
                      </p>
                      <p className="mt-0.5 text-slate-500 dark:text-slate-400 tabular-nums">
                        {Math.round(rubricData.approach.confidence * 100)}% confidence
                      </p>
                    </div>
                  )}

                  {rubricData.hardcoded && (
                    <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                      <p className="text-slate-500 dark:text-slate-400">General Logic</p>
                      <p
                        className={`mt-0.5 font-semibold ${
                          rubricData.hardcoded.flagged
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {rubricData.hardcoded.flagged ? 'May be hardcoded' : 'General solution'}
                      </p>
                      <p className="mt-0.5 text-slate-500 dark:text-slate-400 tabular-nums">
                        {Math.round((1 - rubricData.hardcoded.probability) * 100)}% general score
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Zone: Code Editor & Instant Tests */}
        <div className="lg:col-span-7 space-y-5">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {chapter.id}.{track.extension} · {chapter.functionSignature}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {track.executionLabel}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={handleShowSolution}
                  className="min-h-[36px] inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                >
                  Show Solution
                </button>
              </div>
            </div>

            {/* Monospace Code Surface */}
            <div className="bg-[#0F172A] text-slate-100 flex font-mono text-sm leading-6">
              <div
                aria-hidden="true"
                className="select-none py-4 px-3 text-right text-slate-500 border-r border-slate-800 min-w-[44px] tabular-nums"
              >
                {lineNumbers.map((num) => (
                  <div key={num}>{num}</div>
                ))}
              </div>
              <label htmlFor="code-editor" className="sr-only">
                {track.name} code editor for {chapter.title}
              </label>
              <textarea
                ref={editorRef}
                id="code-editor"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    insertSnippet('  ');
                  }
                }}
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                rows={11}
                className="flex-1 w-full bg-transparent p-4 text-slate-100 focus:outline-none resize-y min-h-[250px]"
              />
            </div>

            {/* Voice-to-Code & Plain-English Accessibility Bar */}
            <VoiceToCodeBar
              languageName={track.name}
              languageId={selectedLanguage}
              functionName={chapter.functionName}
              onInsertCode={insertSnippet}
            />

            {/* Android Quick-Insert Keyboard Rail */}
            <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin" aria-label="Quick insert symbols">
                {track.universalKeys.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => insertSnippet(key)}
                    className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-semibold text-slate-800 dark:text-slate-100 active:scale-95 transition-transform shrink-0 cursor-pointer"
                  >
                    {key === '  ' ? 'Tab' : key}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin" aria-label="Chapter helper snippets">
                {chapter.quickSnippets.map((snip) => (
                  <button
                    key={snip}
                    type="button"
                    onClick={() => insertSnippet(snip)}
                    className="min-h-[38px] px-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-xs font-mono font-medium text-emerald-800 dark:text-emerald-300 active:scale-95 transition-transform whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {snip.trim()}
                  </button>
                ))}
              </div>
            </div>

            {/* Run Tests Primary Bar */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleRunTests}
                  disabled={running}
                  className="min-h-[48px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  <span>
                    {running
                      ? track.executionMode === 'ai-trace'
                        ? `Checking ${track.name}...`
                        : 'Running...'
                      : `Run ${track.shortName} Tests`}
                  </span>
                </button>

                {summary?.passedAll && nextChapter && (
                  <button
                    type="button"
                    onClick={() => onSelectChallenge(nextChapter.id)}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Next: {nextChapter.title}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {summary?.passedAll && !nextChapter && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Back to Tracks</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              {runError && (
                <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{runError}</span>
                </div>
              )}
            </div>
          </section>

          {/* Instant Test Validation Panel */}
          <section
            aria-label="Test validation results"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Test Results · {track.name}
              </h2>
              {summary ? (
                <span
                  className={`text-xs font-semibold tabular-nums inline-flex items-center gap-1.5 ${
                    summary.passedAll
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {summary.passedAll ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  <span>
                    {summary.passedCount}/{summary.totalCount} passed · {summary.durationMs} ms
                  </span>
                </span>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {chapter.tests.length} tests ready
                </span>
              )}
            </div>

            {summary?.syntaxError && (
              <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs font-mono text-rose-700 dark:text-rose-300">
                {summary.syntaxError}
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {chapter.tests.map((testCase) => {
                const res = summary?.results.find((r) => r.id === testCase.id);
                const passed = res?.passed === true;
                const failed = res?.passed === false;

                return (
                  <div key={testCase.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {passed && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            PASS
                          </span>
                        )}
                        {failed && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400">
                            <XCircle className="w-4 h-4 shrink-0" />
                            FAIL
                          </span>
                        )}
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {testCase.label}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400 break-all">
                        Input: ({res ? res.argsText : testCase.args.map((a) => JSON.stringify(a)).join(', ')})
                      </p>
                      <p className="text-xs font-mono text-slate-600 dark:text-slate-300 break-all">
                        Expected: {res ? res.expectedText : JSON.stringify(testCase.expected)}
                      </p>
                      {res && (
                        <p
                          className={`text-xs font-mono break-all ${
                            passed
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          Actual: {res.actualText}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Visual Step-by-Step Code Debugger & Memory Tracer */}
          <StepDebuggerPanel
            code={code}
            languageId={selectedLanguage}
            languageName={track.name}
            functionName={chapter.functionName}
            firstTestInput={chapter.tests[0]?.args ?? []}
          />

          {/* Before / After Idiomatic Code Diff */}
          <CodeDiffPanel
            userCode={code}
            solutionCode={chapter.solutionCode}
            languageName={track.name}
            onApplySolution={handleShowSolution}
          />
        </div>
      </div>
    </div>
  );
}
