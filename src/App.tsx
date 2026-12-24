import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BookOpen, Code2, Layers, LogIn, LogOut, MailCheck, Sparkles, Swords, Trophy, Volume2, VolumeX } from 'lucide-react';
import {
  BADGE_DEFS,
  COMMUNITY_PEERS,
  type PeerLeaderboardRow,
  type SvgLayerDef,
} from './data/challenges';
import {
  ALL_UNIQUE_CHAPTERS,
  LANGUAGE_TRACKS,
  getTrackForLanguage,
  type LanguageId,
  type UniqueChapter,
} from './data/languageTracks';
import {
  auth,
  fetchLeaderboard,
  loadUserProgress,
  resendVerificationEmail,
  saveUserProgressAndLeaderboard,
  signOutUser,
  testConnection,
} from './lib/firebase';
import { registerServiceWorker, requestBackgroundSync } from './lib/registerSW';
import {
  enqueueSyncOperation,
  flushOfflineQueue,
  loadOfflineQueue,
  saveOfflineQueue,
  type QueuedSyncOperation,
} from './utils/offlineQueue';
import { loadLocalProgress, saveLocalProgress } from './utils/progress';
import {
  claimStreakReward,
  computeDailyStreak,
  loadPracticeLog,
  recordPracticeDay,
  savePracticeLog,
  type PracticeLog,
} from './utils/streakCalendar';
import {
  loadSoundPreference,
  playSoundCue,
  playSoundCueWithDelay,
  saveSoundPreference,
  type SoundCue,
} from './utils/soundEffects';
import { evaluateNewlyEarnedBadges, type ProgressSnapshot } from './utils/testRunner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ChaptersView } from './components/ChaptersView';
import { CodeEditorView } from './components/CodeEditorView';
import { LayerStudioView } from './components/LayerStudioView';
import { RanksView } from './components/RanksView';
import { LandingPageView } from './components/LandingPageView';
import { AuthModal, type AuthMode } from './components/AuthModal';
import { OfflineSyncBanner } from './components/OfflineSyncBanner';
import { Workspace3DScene } from './components/Workspace3DScene';
import { ThemePickerMenu } from './components/ThemePickerMenu';
import { DuelArenaView } from './components/DuelArenaView';
import { ShareCardModal } from './components/ShareCardModal';
import { clamp01 } from './utils/workspaceTheme3D';
import {
  getDefaultPresetForMode,
  getThemePreset,
  loadThemePreset,
  saveThemePreset,
  type ThemePresetId,
} from './utils/themes';
import { createDemoShowcaseState } from './utils/duelEngine';

type ViewId = 'landing' | 'chapters' | 'editor' | 'duel' | 'studio' | 'ranks';

function buildInitialLayersMap(): Record<string, SvgLayerDef[]> {
  const map: Record<string, SvgLayerDef[]> = {};
  for (const ch of ALL_UNIQUE_CHAPTERS) {
    map[ch.id] = ch.defaultLayers.map((l) => ({ ...l }));
  }
  return map;
}

function StoryCodeApp() {
  const [view, setView] = useState<ViewId>(() =>
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1'
      ? 'chapters'
      : 'landing',
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('signup');
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageId>('js');
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(
    LANGUAGE_TRACKS[0].chapters[0].id,
  );
  const [progress, setProgress] = useState<ProgressSnapshot>(() => loadLocalProgress());
  const [practiceLog, setPracticeLog] = useState<PracticeLog>(() => loadPracticeLog());
  const [layersMap, setLayersMap] = useState<Record<string, SvgLayerDef[]>>(buildInitialLayersMap);
  const [themePresetId, setThemePresetId] = useState<ThemePresetId>(() => loadThemePreset());
  const activePreset = getThemePreset(themePresetId);
  const isDark = activePreset.mode === 'dark';
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundPreference());
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [shareCardOpen, setShareCardOpen] = useState<boolean>(false);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [syncQueue, setSyncQueue] = useState<QueuedSyncOperation[]>(() => loadOfflineQueue());
  const [isSyncingQueue, setIsSyncingQueue] = useState(false);
  const [leaderboardRows, setLeaderboardRows] = useState<PeerLeaderboardRow[]>(COMMUNITY_PEERS);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const userRef = useRef<User | null>(null);
  const progressRef = useRef<ProgressSnapshot>(progress);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const soundTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const syncQueueRef = useRef<QueuedSyncOperation[]>(syncQueue);
  const isFlushingRef = useRef(false);
  const demoSnapshotRef = useRef<{ progress: ProgressSnapshot; practiceLog: PracticeLog } | null>(null);
  const demoModeRef = useRef<boolean>(false);
  const chaptersScrollRef = useRef<number>(0);
  const chaptersScrollBarRef = useRef<HTMLDivElement | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    saveSoundPreference(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      for (const id of soundTimersRef.current) {
        clearTimeout(id);
      }
      soundTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    syncQueueRef.current = syncQueue;
    saveOfflineQueue(syncQueue);
  }, [syncQueue]);

  const activeTrack = getTrackForLanguage(selectedLanguage);
  const activeChapter =
    activeTrack.chapters.find((c) => c.id === selectedChallengeId) ?? activeTrack.chapters[0];

  const handleSelectLanguage = (lang: LanguageId) => {
    setSelectedLanguage(lang);
    const nextTrack = getTrackForLanguage(lang);
    const firstUnsolved =
      nextTrack.chapters.find((c) => !progress.completedIds.includes(c.id)) ??
      nextTrack.chapters[0];
    setSelectedChallengeId(firstUnsolved.id);
  };

  // Apply Tailwind v4 dark class & persist active theme preset
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    saveThemePreset(themePresetId);
  }, [isDark, themePresetId]);

  useEffect(() => {
    demoModeRef.current = demoMode;
  }, [demoMode]);

  useEffect(() => {
    if (view !== 'landing') {
      window.scrollTo({ top: 0 });
    }
  }, [view]);

  // Respect prefers-reduced-motion for post-login 3D scroll scene
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onMqChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onMqChange);
    return () => mq.removeEventListener('change', onMqChange);
  }, []);

  // Track scroll progress smoothly without React re-renders on Chapters view
  useEffect(() => {
    if (view !== 'chapters') {
      chaptersScrollRef.current = 0;
      if (chaptersScrollBarRef.current) {
        chaptersScrollBarRef.current.style.transform = 'scaleX(0)';
      }
      return;
    }

    const updateScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const next = clamp01(window.scrollY / maxScroll);
      chaptersScrollRef.current = next;
      if (chaptersScrollBarRef.current) {
        chaptersScrollBarRef.current.style.transform = `scaleX(${next})`;
      }
    };

    chaptersScrollRef.current = 0;
    updateScroll();
    const raf = window.requestAnimationFrame(updateScroll);
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [view, selectedLanguage]);

  // Persist local guest copy whenever progress changes (skip while previewing Demo Showcase)
  useEffect(() => {
    if (!demoModeRef.current) {
      saveLocalProgress(progress);
    }
  }, [progress]);

  // Persist daily practice calendar log whenever updated (skip while previewing Demo Showcase)
  useEffect(() => {
    if (!demoModeRef.current) {
      savePracticeLog(practiceLog);
    }
  }, [practiceLog]);

  // Flush queued progress updates to Firestore when online and signed in
  const flushQueuedSyncs = useCallback(async (manual = false) => {
    const activeUser = userRef.current;
    const pending = syncQueueRef.current;
    if (!activeUser || !activeUser.emailVerified || pending.length === 0 || isFlushingRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (manual) setToast('Still offline — will sync automatically when reconnected.');
      return;
    }

    isFlushingRef.current = true;
    setIsSyncingQueue(true);
    try {
      const result = await flushOfflineQueue(
        pending,
        async (op) => {
          await saveUserProgressAndLeaderboard(op.uid, op.displayName, op.progress);
        },
        { uidFilter: activeUser.uid },
      );
      setSyncQueue(result.remaining);
      if (result.syncedCount > 0) {
        setToast(
          `Synced ${result.syncedCount} queued progress ${result.syncedCount === 1 ? 'update' : 'updates'}.`,
        );
      } else if (manual && result.failedCount > 0) {
        setToast('Sync failed — will retry when connection stabilizes.');
      }
    } finally {
      isFlushingRef.current = false;
      setIsSyncingQueue(false);
    }
  }, []);

  // Register Service Worker & track online/offline connectivity
  useEffect(() => {
    const unregisterSw = registerServiceWorker(() => {
      void flushQueuedSyncs(false);
    });

    const handleOnline = () => {
      setIsOnline(true);
      void flushQueuedSyncs(false);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      unregisterSw();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [flushQueuedSyncs]);

  // Toast auto-dismiss
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Startup connection check & Auth state gate
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const remote = await loadUserProgress(nextUser.uid);
          if (remote) {
            setProgress((local) => {
              const mergedCompleted = Array.from(
                new Set([...local.completedIds, ...(remote.completedIds ?? [])]),
              );
              const mergedBadges = Array.from(
                new Set([...local.earnedBadgeIds, ...(remote.earnedBadgeIds ?? [])]),
              );
              const merged: ProgressSnapshot = {
                ...local,
                completedIds: mergedCompleted,
                earnedBadgeIds: mergedBadges,
                xp: Math.max(local.xp, remote.xp ?? 0),
                streak: Math.max(local.streak, remote.streak ?? 0),
                hintsUsed: Math.max(local.hintsUsed, remote.hintsUsed ?? 0),
              };
              progressRef.current = merged;
              return merged;
            });
          }
        } catch (err) {
          console.error('Could not load synced progress:', err);
        }
        // Flush any queued offline progress for this verified user right after sign-in
        if (nextUser.emailVerified && syncQueueRef.current.some((op) => op.uid === nextUser.uid)) {
          void flushQueuedSyncs(false);
        }
      }
    });
    return () => unsub();
  }, [flushQueuedSyncs]);

  // Load shared leaderboard when authenticated and viewing Ranks
  useEffect(() => {
    if (!authReady || view !== 'ranks') return;
    if (!user) {
      setLeaderboardRows(COMMUNITY_PEERS);
      setLeaderboardLoading(false);
      return;
    }
    let active = true;
    setLeaderboardLoading(true);
    fetchLeaderboard()
      .then((rows) => {
        if (!active) return;
        const combined = [...rows];
        for (const peer of COMMUNITY_PEERS) {
          if (!combined.some((r) => r.uid === peer.uid)) {
            combined.push(peer);
          }
        }
        setLeaderboardRows(combined);
      })
      .catch(() => {
        if (active) setLeaderboardRows(COMMUNITY_PEERS);
      })
      .finally(() => {
        if (active) setLeaderboardLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, user, view]);

  // Sync progress to Firestore whenever signed in; queue offline or on network failure
  const syncProgressRemote = (next: ProgressSnapshot) => {
    if (demoModeRef.current) return;
    const activeUser = userRef.current;
    if (!activeUser || !activeUser.emailVerified) return;

    const enqueue = (errorMessage?: string) => {
      setSyncQueue((prevQueue) =>
        enqueueSyncOperation(prevQueue, {
          uid: activeUser.uid,
          displayName: activeUser.displayName,
          progress: next,
          errorMessage,
        }),
      );
      void requestBackgroundSync();
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      enqueue('Offline — queued for automatic sync');
      return;
    }

    void saveUserProgressAndLeaderboard(activeUser.uid, activeUser.displayName, next).catch(
      (err) => {
        console.warn('Sync failed, queuing offline retry:', err);
        enqueue(err instanceof Error ? err.message : String(err));
      },
    );
  };

  const triggerCue = (cue: SoundCue, delayMs = 0) => {
    if (!soundEnabledRef.current) return;
    if (delayMs <= 0) {
      playSoundCue(cue, { enabled: true });
      return;
    }
    const timer = playSoundCueWithDelay(cue, delayMs, { enabled: true });
    if (timer !== null) {
      soundTimersRef.current.push(timer);
    }
  };

  const applyProgressUpdate = (
    updater: (prev: ProgressSnapshot) => ProgressSnapshot,
    customMessage?: string,
    primaryCue?: Extract<SoundCue, 'challenge_complete' | 'streak_claim'>,
  ) => {
    const prev = progressRef.current;
    const candidate = updater(prev);
    const newlyEarned = evaluateNewlyEarnedBadges(candidate);
    let bonusXp = 0;
    for (const badgeId of newlyEarned) {
      const def = BADGE_DEFS.find((b) => b.id === badgeId);
      if (def) bonusXp += def.xpBonus;
    }
    const next: ProgressSnapshot = {
      ...candidate,
      earnedBadgeIds: [...candidate.earnedBadgeIds, ...newlyEarned],
      xp: candidate.xp + bonusXp,
    };

    progressRef.current = next;
    setProgress(next);

    if (primaryCue) {
      triggerCue(primaryCue);
    }

    if (newlyEarned.length > 0) {
      const title = BADGE_DEFS.find((b) => b.id === newlyEarned[0])?.title ?? 'Badge';
      setToast(`Unlocked "${title}" badge (+${bonusXp} XP)!`);
      triggerCue('badge_unlock', primaryCue ? 340 : 0);
    } else if (customMessage) {
      setToast(customMessage);
    }

    syncProgressRemote(next);
  };

  const handleChallengePassed = (chapter: UniqueChapter, lang: LanguageId) => {
    setPracticeLog((prevLog) => recordPracticeDay(prevLog));
    const trackName = getTrackForLanguage(lang).name;
    applyProgressUpdate(
      (prev) => {
        const alreadySolvedChapter = prev.completedIds.includes(chapter.id);
        const alreadySolvedLang = prev.solvedLangs.includes(lang);
        if (alreadySolvedChapter && alreadySolvedLang) {
          return prev;
        }
        return {
          ...prev,
          completedIds: alreadySolvedChapter ? prev.completedIds : [...prev.completedIds, chapter.id],
          solvedLangs: alreadySolvedLang ? prev.solvedLangs : [...prev.solvedLangs, lang],
          xp: prev.xp + (alreadySolvedChapter ? 30 : chapter.xp),
          streak: alreadySolvedChapter ? prev.streak : prev.streak + 1,
        };
      },
      `Passed "${chapter.title}" in ${trackName}!`,
      'challenge_complete',
    );
  };

  const handleClaimStreakReward = (milestoneDays: number) => {
    const { currentStreak } = computeDailyStreak(practiceLog.activeDates);
    const result = claimStreakReward(practiceLog, milestoneDays, currentStreak);
    if (result.xpAwarded <= 0 || !result.milestone) return;
    setPracticeLog(result.log);
    applyProgressUpdate(
      (prev) => ({
        ...prev,
        xp: prev.xp + result.xpAwarded,
      }),
      `Claimed "${result.milestone.title}" (+${result.xpAwarded} bonus XP)!`,
      'streak_claim',
    );
  };

  const handleHintUsed = () => {
    applyProgressUpdate((prev) => ({
      ...prev,
      hintsUsed: prev.hintsUsed + 1,
    }));
  };

  const handleRubricScored = (clarityPercent: number) => {
    applyProgressUpdate((prev) => ({
      ...prev,
      bestClarityPercent: Math.max(prev.bestClarityPercent, clarityPercent),
    }));
  };

  const handleSceneEdited = (notify = false) => {
    applyProgressUpdate(
      (prev) => ({
        ...prev,
        sceneEdited: true,
      }),
      notify ? 'Exported layered SVG scene.' : undefined,
    );
  };

  const handleUpdateLayers = (challengeId: string, nextLayers: SvgLayerDef[]) => {
    setLayersMap((prev) => ({ ...prev, [challengeId]: nextLayers }));
    if (!progress.sceneEdited) {
      handleSceneEdited(false);
    }
  };

  const openAuthModal = (mode: AuthMode) => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleEnterApp = (lang?: LanguageId) => {
    if (lang) {
      handleSelectLanguage(lang);
    }
    setView('chapters');
    window.scrollTo({ top: 0 });
  };

  const handleAuthSuccess = (message: string) => {
    setToast(message);
    if (view === 'landing') {
      setView('chapters');
      window.scrollTo({ top: 0 });
    }
  };

  const handleSignIn = () => {
    openAuthModal('login');
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setToast('Signed out.');
    } catch {
      setToast('Could not sign out.');
    }
  };

  const handleResendVerification = async () => {
    const activeUser = userRef.current;
    if (!activeUser || verificationBusy) return;
    setVerificationBusy(true);
    try {
      await resendVerificationEmail(activeUser);
      setToast('Verification email sent. Check your inbox.');
    } catch {
      setToast('Could not send email right now. Try again in a moment.');
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    const activeUser = userRef.current;
    if (!activeUser || verificationBusy) return;
    setVerificationBusy(true);
    try {
      await activeUser.reload();
      await activeUser.getIdToken(true);
      const refreshed = auth.currentUser;
      setUser(refreshed);
      userRef.current = refreshed;
      if (refreshed?.emailVerified) {
        setToast('Email verified! Syncing your progress now.');
        syncProgressRemote(progressRef.current);
      } else {
        setToast('Email not verified yet. Open the link in your inbox first.');
      }
    } catch {
      setToast('Could not check verification status right now.');
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleToggleDemoMode = () => {
    if (!demoMode) {
      demoSnapshotRef.current = {
        progress: progressRef.current,
        practiceLog,
      };
      const demo = createDemoShowcaseState();
      demoModeRef.current = true;
      setDemoMode(true);
      progressRef.current = demo.progress;
      setProgress(demo.progress);
      setPracticeLog(demo.practiceLog);
      setToast('Demo Mode active — showcasing a 14-day, 18-chapter profile.');
    } else {
      const snap = demoSnapshotRef.current;
      demoModeRef.current = false;
      setDemoMode(false);
      if (snap) {
        progressRef.current = snap.progress;
        setProgress(snap.progress);
        setPracticeLog(snap.practiceLog);
      }
      demoSnapshotRef.current = null;
      setToast('Exited Demo Mode — your real progress is restored.');
    }
  };

  const handleToggleQuickTheme = () => {
    setThemePresetId(getDefaultPresetForMode(isDark ? 'light' : 'dark'));
  };

  const handleDuelVictory = (chapter: UniqueChapter) => {
    setPracticeLog((prevLog) => recordPracticeDay(prevLog));
    applyProgressUpdate(
      (prev) => ({
        ...prev,
        xp: prev.xp + 80,
      }),
      `Duel victory on "${chapter.title}" (+80 XP)!`,
      'challenge_complete',
    );
  };

  const navItems: { id: Exclude<ViewId, 'landing'>; label: string; icon: typeof BookOpen }[] = [
    { id: 'chapters', label: 'Chapters', icon: BookOpen },
    { id: 'editor', label: 'Code', icon: Code2 },
    { id: 'duel', label: 'Duel', icon: Swords },
    { id: 'studio', label: 'Studio', icon: Layers },
    { id: 'ranks', label: 'Ranks', icon: Trophy },
  ];

  if (view === 'landing') {
    return (
      <>
        <LandingPageView
          user={user}
          onOpenAuth={openAuthModal}
          onEnterApp={handleEnterApp}
        />
        <AuthModal
          isOpen={authModalOpen}
          initialMode={authModalMode}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
          onContinueGuest={() => handleEnterApp()}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold shadow-lg whitespace-nowrap max-w-[92vw] truncate"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div
      style={view === 'chapters' ? undefined : { backgroundColor: activePreset.appBgHex }}
      className={`relative min-h-screen flex flex-col overflow-x-clip text-slate-900 dark:text-slate-100 transition-colors duration-500 ${
        view === 'chapters' ? 'bg-transparent' : ''
      }`}
    >
      {view === 'chapters' && (
        <Workspace3DScene
          scrollProgressRef={chaptersScrollRef}
          isDark={isDark}
          themePreset={activePreset}
          reducedMotion={prefersReducedMotion}
        />
      )}
      {/* Top App Bar (Strict 3-zone contract on desktop, compact 56px on Android) */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 transition-colors duration-300">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setView('landing');
              window.scrollTo({ top: 0 });
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            StoryCode
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === item.id
                    ? 'border-emerald-600 text-slate-900 dark:text-white font-semibold'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemePickerMenu
              activePreset={activePreset}
              onSelectPreset={(id) => {
                setThemePresetId(id);
                setToast(`Switched theme to ${getThemePreset(id).name}`);
              }}
            />
            <button
              type="button"
              onClick={() => setSoundEnabled((enabled) => !enabled)}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              aria-pressed={!soundEnabled}
              title={soundEnabled ? 'Sound effects on' : 'Sound effects muted'}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="max-w-[110px] truncate">{user.displayName || 'Sign out'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-xs font-semibold text-white dark:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in</span>
              </button>
            )}
          </div>
        </div>
        {view === 'chapters' && (
          <div
            ref={chaptersScrollBarRef}
            aria-hidden="true"
            className={`absolute left-0 right-0 bottom-0 h-[2px] bg-gradient-to-r ${activePreset.progressBarGradient} origin-left pointer-events-none`}
            style={{ transform: 'scaleX(0)' }}
          />
        )}
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-10">
        <OfflineSyncBanner
          isOnline={isOnline}
          pendingCount={syncQueue.length}
          isSyncing={isSyncingQueue}
          onRetrySync={() => void flushQueuedSyncs(true)}
        />
        {user && !user.emailVerified && (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-950 dark:text-amber-200"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <MailCheck className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <p className="font-medium">
                Verify your email ({user.email}) to enable cloud sync and leaderboard ranking. Your progress is saved locally until then.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={verificationBusy}
                onClick={() => void handleResendVerification()}
                className="min-h-[34px] px-3 py-1.5 rounded-lg border border-amber-400/70 dark:border-amber-700 bg-white dark:bg-slate-900 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 text-amber-950 dark:text-amber-200 text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                Resend link
              </button>
              <button
                type="button"
                disabled={verificationBusy}
                onClick={() => void handleRefreshVerification()}
                className="min-h-[34px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                Refresh status
              </button>
            </div>
          </div>
        )}
        {demoMode && (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 rounded-xl border border-amber-400/70 bg-amber-100/90 dark:bg-amber-950/60 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-amber-950 dark:text-amber-200"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Hackathon Demo Mode active — viewing a 14-day, 18-chapter sample profile (your real data is safe).</span>
            </div>
            <button
              type="button"
              onClick={handleToggleDemoMode}
              className="min-h-[32px] px-3 py-1 rounded-lg bg-amber-900 dark:bg-amber-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              Exit Demo
            </button>
          </div>
        )}
        {view === 'chapters' && (
          <ChaptersView
            progress={progress}
            practiceLog={practiceLog}
            selectedLanguage={selectedLanguage}
            onSelectLanguage={handleSelectLanguage}
            isDark={isDark}
            activePreset={activePreset}
            demoMode={demoMode}
            onToggleDemoMode={handleToggleDemoMode}
            onOpenShareCard={() => setShareCardOpen(true)}
            onToggleTheme={handleToggleQuickTheme}
            onOpenChallenge={(id) => {
              setSelectedChallengeId(id);
              setView('editor');
            }}
            onOpenStudio={(id) => {
              setSelectedChallengeId(id);
              setView('studio');
            }}
            onClaimStreakReward={handleClaimStreakReward}
          />
        )}

        {view === 'editor' && (
          <CodeEditorView
            chapter={activeChapter}
            track={activeTrack}
            selectedLanguage={selectedLanguage}
            onSelectLanguage={handleSelectLanguage}
            layers={layersMap[activeChapter.id] ?? activeChapter.defaultLayers}
            isSolved={progress.completedIds.includes(activeChapter.id)}
            onBack={() => setView('chapters')}
            onSelectChallenge={(id) => setSelectedChallengeId(id)}
            onChallengePassed={handleChallengePassed}
            onHintUsed={handleHintUsed}
            onRubricScored={handleRubricScored}
          />
        )}

        {view === 'duel' && (
          <DuelArenaView
            selectedLanguage={selectedLanguage}
            activeChapter={activeChapter}
            userUid={user?.uid ?? null}
            userDisplayName={user?.displayName ?? null}
            isVerified={Boolean(user?.emailVerified)}
            onDuelVictory={handleDuelVictory}
          />
        )}

        {view === 'studio' && (
          <LayerStudioView
            activeTrack={activeTrack}
            selectedLanguage={selectedLanguage}
            onSelectLanguage={handleSelectLanguage}
            selectedId={activeChapter.id}
            layersMap={layersMap}
            onSelectChallenge={(id) => setSelectedChallengeId(id)}
            onUpdateLayers={handleUpdateLayers}
            onSceneExported={() => handleSceneEdited(true)}
          />
        )}

        {view === 'ranks' && (
          <RanksView
            progress={progress}
            userDisplayName={user?.displayName ?? null}
            userUid={user?.uid ?? null}
            leaderboardRows={leaderboardRows}
            leaderboardLoading={leaderboardLoading}
            onSignIn={handleSignIn}
            onOpenShareCard={() => setShareCardOpen(true)}
          />
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold shadow-lg whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}

      {/* Mobile Android Bottom Tab Bar (64px + safe area <= 15% cap with 56px header) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="text-[11px] font-semibold leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
      <ShareCardModal
        isOpen={shareCardOpen}
        onClose={() => setShareCardOpen(false)}
        progress={progress}
        displayName={demoMode ? 'Judge Showcase' : user?.displayName || 'StoryCode Learner'}
        activePreset={activePreset}
      />
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
        onContinueGuest={() => setAuthModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoryCodeApp />
    </ErrorBoundary>
  );
}
