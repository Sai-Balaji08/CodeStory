import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import {
  THEME_PRESETS,
  getDefaultPresetForMode,
  type ThemePreset,
  type ThemePresetId,
} from '../utils/themes';

interface ThemePickerMenuProps {
  activePreset: ThemePreset;
  onSelectPreset: (id: ThemePresetId) => void;
  compact?: boolean;
}

export function ThemePickerMenu({
  activePreset,
  onSelectPreset,
  compact = false,
}: ThemePickerMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const lightPresets = THEME_PRESETS.filter((p) => p.mode === 'light');
  const darkPresets = THEME_PRESETS.filter((p) => p.mode === 'dark');

  const renderTile = (preset: ThemePreset) => {
    const selected = preset.id === activePreset.id;
    return (
      <button
        key={preset.id}
        type="button"
        role="menuitemradio"
        aria-checked={selected}
        onClick={() => {
          onSelectPreset(preset.id);
          setOpen(false);
        }}
        className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
          selected
            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35 ring-1 ring-emerald-500/40'
            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/80'
        }`}
      >
        <span
          aria-hidden="true"
          className="w-8 h-8 rounded-lg shrink-0 shadow-inner border border-black/10 flex items-center justify-center"
          style={{
            background: `linear-gradient(135deg, ${preset.appBgHex} 0%, ${preset.swatchHex} 58%, ${preset.accentSecondaryHex} 100%)`,
          }}
        >
          {selected && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold text-slate-900 dark:text-white truncate">
            {preset.name}
          </span>
          <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
            {preset.tagline}
          </span>
        </span>
      </button>
    );
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="Choose theme preset"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer ${
          compact ? 'px-2.5' : 'px-3'
        }`}
      >
        <span
          aria-hidden="true"
          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
          style={{
            background: `linear-gradient(135deg, ${activePreset.swatchHex}, ${activePreset.accentSecondaryHex})`,
          }}
        />
        {!compact && (
          <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
            {activePreset.name}
          </span>
        )}
        <Palette className="w-3.5 h-3.5 opacity-75 shrink-0" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Theme presets"
          className="absolute right-0 mt-2 w-[300px] sm:w-[320px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl p-3.5 space-y-3 z-50"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Workspace Theme
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Updates UI cards &amp; live 3D aurora sky
              </p>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60">
              <button
                type="button"
                aria-label="Switch to default light theme"
                onClick={() => onSelectPreset(getDefaultPresetForMode('light'))}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  activePreset.mode === 'light'
                    ? 'bg-white text-amber-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Switch to default dark theme"
                onClick={() => onSelectPreset(getDefaultPresetForMode('dark'))}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  activePreset.mode === 'dark'
                    ? 'bg-slate-900 text-teal-300 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              Light Atmospheres
            </p>
            <div className="space-y-1.5">{lightPresets.map(renderTile)}</div>
          </div>

          <div className="space-y-1.5 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              Dark Atmospheres
            </p>
            <div className="space-y-1.5">{darkPresets.map(renderTile)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
