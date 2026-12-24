import { useEffect, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ExternalLink,
} from 'lucide-react';
import type { LanguageId } from '../data/languageTracks';
import { getSyllabusForLanguage } from '../data/syllabus';
import {
  computeModuleSyllabusProgress,
  computeTrackSyllabusProgress,
  loadCheckedSyllabusTopics,
  saveCheckedSyllabusTopics,
  toggleSyllabusTopic,
} from '../utils/syllabusProgress';
import type { ThemePreset } from '../utils/themes';

interface SyllabusRoadmapPanelProps {
  selectedLanguage: LanguageId;
  activePreset: ThemePreset;
}

const FROSTED_CARD =
  'bg-white/76 dark:bg-slate-900/70 backdrop-blur-md border border-white/75 dark:border-slate-700/65 shadow-lg shadow-slate-900/5 dark:shadow-black/30';

export function SyllabusRoadmapPanel({
  selectedLanguage,
  activePreset,
}: SyllabusRoadmapPanelProps) {
  const syllabus = getSyllabusForLanguage(selectedLanguage);
  const [checkedIds, setCheckedIds] = useState<string[]>(() => loadCheckedSyllabusTopics());
  const [expandedModuleId, setExpandedModuleId] = useState<string>(syllabus.modules[0].id);

  useEffect(() => {
    setExpandedModuleId(syllabus.modules[0].id);
  }, [selectedLanguage, syllabus.modules]);

  useEffect(() => {
    saveCheckedSyllabusTopics(checkedIds);
  }, [checkedIds]);

  const trackStats = computeTrackSyllabusProgress(syllabus, checkedIds);
  const checkedSet = new Set(checkedIds);

  const handleToggleTopic = (topicId: string) => {
    setCheckedIds((prev) => toggleSyllabusTopic(prev, topicId));
  };

  return (
    <section
      id="open-syllabus"
      aria-label={`${syllabus.title} and free study guides`}
      className={`${FROSTED_CARD} rounded-2xl p-5 sm:p-7 space-y-6 scroll-mt-20`}
    >
      {/* Header + overall track progress */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-teal-300">
            <BookMarked className="w-4 h-4" />
            <span>Open Learning Syllabus · Mapped to Free Docs</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {syllabus.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {syllabus.description}
          </p>
        </div>

        <div className="lg:min-w-[230px] space-y-2 shrink-0">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Syllabus Checklist
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {trackStats.done} / {trackStats.total} ({trackStats.pct}%)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${trackStats.pct}%`,
                background: `linear-gradient(90deg, ${activePreset.accentHex}, ${activePreset.accentSecondaryHex})`,
              }}
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Check off topics as you learn (saved on this device)
          </p>
        </div>
      </div>

      {/* Verified Free External Reference Links */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Free study guides:
        </span>
        {syllabus.references.map((ref) => (
          <a
            key={ref.url}
            href={ref.url}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-300/80 dark:border-slate-600/80 bg-white/80 dark:bg-slate-800/75 hover:bg-white dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap"
          >
            <span>{ref.label}</span>
            <span className="text-slate-500 dark:text-slate-400 font-normal">({ref.source})</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70" />
          </a>
        ))}
      </div>

      {/* Balanced Master-Detail Module Layout */}
      {(() => {
        const activeModule =
          syllabus.modules.find((m) => m.id === expandedModuleId) ?? syllabus.modules[0];
        const activeStats = computeModuleSyllabusProgress(activeModule, checkedIds);
        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div
              role="tablist"
              aria-label={`${syllabus.title} modules`}
              className="lg:col-span-5 flex flex-col gap-2.5"
            >
              {syllabus.modules.map((mod) => {
                const stats = computeModuleSyllabusProgress(mod, checkedIds);
                const isSelected = mod.id === activeModule.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setExpandedModuleId(mod.id)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition-all cursor-pointer overflow-hidden ${
                      isSelected
                        ? 'border-indigo-400/70 dark:border-teal-400/60 bg-white/90 dark:bg-slate-800/80 shadow-sm'
                        : 'border-slate-200/80 dark:border-slate-700/70 bg-white/55 dark:bg-slate-800/35 hover:bg-white/80 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5 flex-1">
                        <div className="flex items-center gap-2 text-[11px] font-semibold">
                          <span className="text-indigo-700 dark:text-teal-300">
                            Module {mod.number} · {mod.level}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                            {stats.done}/{stats.total}
                          </span>
                        </div>
                        <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                          {mod.title}
                        </h3>
                      </div>
                      <span
                        className={`mt-1 transition-transform shrink-0 ${
                          isSelected
                            ? 'text-indigo-600 dark:text-teal-300 translate-x-0.5'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        <ChevronDown className="w-4 h-4 -rotate-90 hidden lg:block" />
                        {isSelected ? (
                          <ChevronUp className="w-4 h-4 lg:hidden" />
                        ) : (
                          <ChevronDown className="w-4 h-4 lg:hidden" />
                        )}
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-200/75 dark:bg-slate-700/65 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${stats.pct}%`,
                          backgroundColor: activePreset.accentHex,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              aria-label={`Topics in Module ${activeModule.number}: ${activeModule.title}`}
              className="lg:col-span-7 rounded-2xl border border-slate-200/85 dark:border-slate-700/75 bg-white/75 dark:bg-slate-800/50 p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200/70 dark:border-slate-700/60">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-indigo-700 dark:text-teal-300">
                      Module {activeModule.number} · {activeModule.level}
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {activeModule.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeModule.summary}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                      {activeStats.done} / {activeStats.total}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      completed
                    </div>
                  </div>
                </div>

                <ul className="space-y-2">
                  {activeModule.topics.map((topic) => {
                    const done = checkedSet.has(topic.id);
                    return (
                      <li key={topic.id}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={done}
                          onClick={() => handleToggleTopic(topic.id)}
                          className={`w-full min-h-[42px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-left text-xs sm:text-sm transition-colors cursor-pointer border ${
                            done
                              ? 'bg-emerald-50/85 dark:bg-emerald-950/35 border-emerald-200/70 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200'
                              : 'bg-white/60 dark:bg-slate-900/35 border-transparent hover:border-slate-200/90 dark:hover:border-slate-700/80 hover:bg-white/90 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                          )}
                          <span className={done ? 'line-through opacity-80' : ''}>
                            {topic.label}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        );
      })()}

      <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
        StoryCode chapters are original interactive coding stories. Syllabus checklists summarize standard public learning topics and link directly to free official docs and tutorials without copying third-party lesson text.
      </p>
    </section>
  );
}
