import { ArrowDown, ArrowUp, Download, Eye, EyeOff, RotateCcw } from 'lucide-react';
import type { SvgLayerDef } from '../data/challenges';
import {
  LANGUAGE_TRACKS,
  type LanguageId,
  type LanguageTrack,
} from '../data/languageTracks';
import {
  buildLayeredSvg,
  moveLayerOrder,
  toggleLayerVisibility,
  updateLayerColor,
  updateLayerText,
} from '../utils/svgLayers';
import { SafeSvgPreview } from './SafeSvgPreview';

interface LayerStudioViewProps {
  activeTrack: LanguageTrack;
  selectedLanguage: LanguageId;
  onSelectLanguage: (lang: LanguageId) => void;
  selectedId: string;
  layersMap: Record<string, SvgLayerDef[]>;
  onSelectChallenge: (id: string) => void;
  onUpdateLayers: (challengeId: string, nextLayers: SvgLayerDef[]) => void;
  onSceneExported: () => void;
}

const COLOR_SWATCHES = ['#059669', '#2563EB', '#D97706', '#DC2626', '#0F766E', '#1E293B'];

export function LayerStudioView({
  activeTrack,
  selectedLanguage,
  onSelectLanguage,
  selectedId,
  layersMap,
  onSelectChallenge,
  onUpdateLayers,
  onSceneExported,
}: LayerStudioViewProps) {
  const chapter =
    activeTrack.chapters.find((c) => c.id === selectedId) ?? activeTrack.chapters[0];
  const layers = layersMap[chapter.id] ?? chapter.defaultLayers;
  const svgMarkup = buildLayeredSvg(chapter.id, layers, chapter.sceneTheme);

  const handleExport = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `storycode-${chapter.id}-scene.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onSceneExported();
  };

  const handleReset = () => {
    onUpdateLayers(chapter.id, chapter.defaultLayers);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Story Layer Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Toggle visibility, reorder SVG groups, restyle layer colors, edit banner labels live, and export clean SVG artwork for any chapter in your selected language track.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Scene</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export SVG</span>
          </button>
        </div>
      </div>

      {/* Language Track + 4-Chapter Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Track</span>
          <select
            aria-label="Select language track"
            value={selectedLanguage}
            onChange={(e) => onSelectLanguage(e.target.value as LanguageId)}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white cursor-pointer"
          >
            {LANGUAGE_TRACKS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (.{t.extension})
              </option>
            ))}
          </select>
        </label>

        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin"
          role="tablist"
          aria-label={`Select ${activeTrack.name} story scene`}
        >
          {activeTrack.chapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={ch.id === chapter.id}
              onClick={() => onSelectChallenge(ch.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                ch.id === chapter.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {ch.number}. {ch.title}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Canvas */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {activeTrack.name} · {chapter.title}
            </span>
            <span className="tabular-nums">
              {layers.filter((l) => l.visible).length} of {layers.length} layers visible
            </span>
          </div>
          <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
            <SafeSvgPreview svg={svgMarkup} className="w-full h-full" />
          </div>
        </section>

        {/* Layer Inspector */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Layers Stack
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Top rows appear in front of lower rows inside the SVG scene.
          </p>

          <div className="space-y-3">
            {[...layers].reverse().map((layer, revIdx) => {
              const actualIdx = layers.length - 1 - revIdx;
              const isFrontmost = actualIdx === layers.length - 1;
              const isBackmost = actualIdx === 0;

              return (
                <div
                  key={layer.id}
                  className={`p-3.5 rounded-xl border transition-colors space-y-3 ${
                    layer.visible
                      ? 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50'
                      : 'border-dashed border-slate-200 dark:border-slate-800 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onUpdateLayers(chapter.id, toggleLayerVisibility(layers, layer.id))}
                        aria-label={`${layer.visible ? 'Hide' : 'Show'} ${layer.name}`}
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                      >
                        {layer.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {layer.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                          {layer.kind}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={isFrontmost}
                        onClick={() => onUpdateLayers(chapter.id, moveLayerOrder(layers, layer.id, 'up'))}
                        aria-label={`Move ${layer.name} forward`}
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isBackmost}
                        onClick={() => onUpdateLayers(chapter.id, moveLayerOrder(layers, layer.id, 'down'))}
                        aria-label={`Move ${layer.name} backward`}
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Color restyle controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <span>Color</span>
                      <input
                        type="color"
                        value={layer.color}
                        onChange={(e) => onUpdateLayers(chapter.id, updateLayerColor(layers, layer.id, e.target.value))}
                        aria-label={`Pick color for ${layer.name}`}
                        className="w-7 h-7 rounded cursor-pointer border border-slate-200 dark:border-slate-700 bg-transparent"
                      />
                    </label>
                    <div className="flex items-center gap-1">
                      {COLOR_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => onUpdateLayers(chapter.id, updateLayerColor(layers, layer.id, swatch))}
                          aria-label={`Set ${layer.name} color to ${swatch}`}
                          className="w-6 h-6 rounded-md border border-black/10 cursor-pointer"
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Live caption editor */}
                  {layer.kind === 'caption' && (
                    <div>
                      <label htmlFor={`caption-${layer.id}`} className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Banner text
                      </label>
                      <input
                        id={`caption-${layer.id}`}
                        type="text"
                        maxLength={48}
                        value={layer.text ?? ''}
                        onChange={(e) => onUpdateLayers(chapter.id, updateLayerText(layers, layer.id, e.target.value))}
                        placeholder="Enter story title"
                        className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
