import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { ALL_UNIQUE_CHAPTERS } from '../data/languageTracks';
import { computeLevel, type ProgressSnapshot } from '../utils/testRunner';
import type { ThemePreset } from '../utils/themes';

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: ProgressSnapshot;
  displayName: string;
  activePreset: ThemePreset;
}

export function ShareCardModal({
  isOpen,
  onClose,
  progress,
  displayName,
  activePreset,
}: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  const levelInfo = computeLevel(progress.xp);

  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 1200;
    const h = 630;
    canvas.width = w;
    canvas.height = h;

    // Rich themed backdrop gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, activePreset.appBgHex);
    bg.addColorStop(0.55, activePreset.mode === 'dark' ? '#0F172A' : '#FFFFFF');
    bg.addColorStop(1, activePreset.swatchHex + (activePreset.mode === 'dark' ? '55' : '44'));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle glowing aurora orbs
    const orb1 = ctx.createRadialGradient(980, 140, 20, 980, 140, 320);
    orb1.addColorStop(0, activePreset.swatchHex + '66');
    orb1.addColorStop(1, 'transparent');
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, w, h);

    const orb2 = ctx.createRadialGradient(180, 520, 20, 180, 520, 280);
    orb2.addColorStop(0, activePreset.accentSecondaryHex + '55');
    orb2.addColorStop(1, 'transparent');
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, w, h);

    // Outer glass frame
    ctx.strokeStyle = activePreset.mode === 'dark' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 3;
    ctx.roundRect(42, 42, w - 84, h - 84, 28);
    ctx.stroke();

    const fgPrimary = activePreset.mode === 'dark' ? '#F8FAFC' : '#0F172A';
    const fgMuted = activePreset.mode === 'dark' ? '#CBD5E1' : '#475569';

    // Brand mark
    ctx.fillStyle = activePreset.accentHex;
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('STORYCODE', 86, 118);

    ctx.fillStyle = fgMuted;
    ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${activePreset.name} Edition`, 940, 118);

    // Headline
    ctx.fillStyle = fgPrimary;
    ctx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(displayName, 86, 224);

    ctx.fillStyle = fgMuted;
    ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `Level ${levelInfo.level} Interactive Story Coder · ${progress.solvedLangs.length} Languages Explored`,
      86,
      276,
    );

    // 4 Stat Cards
    const stats = [
      { label: 'TOTAL XP', value: `${progress.xp}` },
      { label: 'CHAPTERS', value: `${progress.completedIds.length}/${ALL_UNIQUE_CHAPTERS.length}` },
      { label: 'STREAK', value: `${progress.streak}d` },
      { label: 'BEST CLARITY', value: `${progress.bestClarityPercent}%` },
    ];

    stats.forEach((st, idx) => {
      const cardX = 86 + idx * 262;
      const cardY = 340;
      ctx.fillStyle =
        activePreset.mode === 'dark' ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.82)';
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, 240, 152, 20);
      ctx.fill();
      ctx.strokeStyle =
        activePreset.mode === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = fgMuted;
      ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(st.label, cardX + 28, cardY + 54);

      ctx.fillStyle = fgPrimary;
      ctx.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(st.value, cardX + 28, cardY + 114);
    });

    // Footer badges summary
    ctx.fillStyle = fgMuted;
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `Unlocked ${progress.earnedBadgeIds.length} Badges · Mastered across JavaScript, TypeScript, Python, Rust, Go, C, C++ & Java`,
      86,
      550,
    );
  }, [isOpen, progress, displayName, activePreset, levelInfo.level]);

  if (!isOpen) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `storycode-card-${displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCopySummary = () => {
    const text = `My StoryCode progress (${activePreset.name}): Level ${levelInfo.level} · ${progress.xp} XP · ${progress.completedIds.length}/${ALL_UNIQUE_CHAPTERS.length} chapters solved · ${progress.streak}-day streak · ${progress.earnedBadgeIds.length} badges!`;
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share My Story Card"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Share My Story Card
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share card modal"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md">
            <canvas ref={canvasRef} className="w-full h-auto block" />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied summary!' : 'Copy Summary'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download PNG (1200×630)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
