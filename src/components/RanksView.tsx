import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Layers,
  Lock,
  Share2,
  Sparkles,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { BADGE_DEFS, type BadgeDef, type PeerLeaderboardRow } from '../data/challenges';
import type { ProgressSnapshot } from '../utils/testRunner';

interface RanksViewProps {
  progress: ProgressSnapshot;
  userDisplayName: string | null;
  userUid: string | null;
  leaderboardRows: PeerLeaderboardRow[];
  leaderboardLoading: boolean;
  onSignIn: () => void;
  onOpenShareCard?: () => void;
}

function renderBadgeIcon(icon: BadgeDef['icon']) {
  switch (icon) {
    case 'lantern':
      return <Flame className="w-5 h-5" />;
    case 'compass':
      return <Compass className="w-5 h-5" />;
    case 'clock':
      return <Clock className="w-5 h-5" />;
    case 'layers':
      return <Layers className="w-5 h-5" />;
    case 'sparkles':
      return <Sparkles className="w-5 h-5" />;
    case 'trophy':
      return <Trophy className="w-5 h-5" />;
  }
}

export function RanksView({
  progress,
  userDisplayName,
  userUid,
  leaderboardRows,
  leaderboardLoading,
  onSignIn,
  onOpenShareCard,
}: RanksViewProps) {
  const [tab, setTab] = useState<'leaderboard' | 'badges'>('leaderboard');
  const earnedSet = new Set(progress.earnedBadgeIds);

  const currentUid = userUid ?? 'local-learner';
  const currentName = userDisplayName ?? 'You (Guest)';
  const currentInitial =
    currentName
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'YO';

  const mergedRows: PeerLeaderboardRow[] = [
    ...leaderboardRows.filter((r) => r.uid !== currentUid),
    {
      uid: currentUid,
      displayName: currentName,
      avatarInitial: currentInitial,
      xp: progress.xp,
      solvedCount: progress.completedIds.length,
      streak: progress.streak,
      badgesCount: progress.earnedBadgeIds.length,
    },
  ].sort((a, b) => b.xp - a.xp || b.solvedCount - a.solvedCount);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Leaderboard &amp; Badges
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Track your chapter XP, streaks, and unlocked achievements alongside fellow learners.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Ranks section switcher"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'leaderboard'}
            onClick={() => setTab('leaderboard')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'leaderboard'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Leaderboard
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'badges'}
            onClick={() => setTab('badges')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'badges'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Badges ({earnedSet.size}/{BADGE_DEFS.length})
          </button>
        </div>

        {onOpenShareCard && (
          <button
            type="button"
            onClick={onOpenShareCard}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Card</span>
          </button>
        )}
      </div>

      {!userUid && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <UserCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Playing as Guest
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Your progress is saved on this device. Sign in with Google to sync across devices and publish your rank to the shared leaderboard.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      )}

      {tab === 'leaderboard' ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Weekly Standings
            </h2>
            {leaderboardLoading && (
              <span className="text-xs text-slate-500 dark:text-slate-400">Refreshing...</span>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {mergedRows.map((row, idx) => {
              const isYou = row.uid === currentUid;
              return (
                <div
                  key={row.uid}
                  className={`px-5 py-3.5 flex items-center justify-between gap-4 ${
                    isYou ? 'bg-emerald-50/70 dark:bg-emerald-950/25' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-6 text-center font-mono text-sm font-bold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {idx + 1}
                    </span>
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isYou
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {row.avatarInitial}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {row.displayName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {row.solvedCount} solved · {row.badgesCount}{' '}
                        {row.badgesCount === 1 ? 'badge' : 'badges'} · {row.streak} streak
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                      {row.xp} XP
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BADGE_DEFS.map((badge) => {
            const unlocked = earnedSet.has(badge.id);
            return (
              <article
                key={badge.id}
                className={`rounded-2xl border p-5 space-y-3 transition-colors ${
                  unlocked
                    ? 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-900'
                    : 'bg-white/60 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                      unlocked
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {renderBadgeIcon(badge.icon)}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      unlocked
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {unlocked ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    {unlocked ? 'Earned' : 'Locked'}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {badge.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {badge.description}
                  </p>
                </div>

                <p className="text-xs font-medium text-amber-700 dark:text-amber-400 flex items-center gap-1.5 tabular-nums">
                  <Award className="w-3.5 h-3.5" />
                  <span>+{badge.xpBonus} XP bonus</span>
                </p>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
