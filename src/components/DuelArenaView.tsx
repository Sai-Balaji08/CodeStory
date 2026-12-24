import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Play, Swords, Trophy, Users, Zap } from 'lucide-react';
import {
  getTrackForLanguage,
  type LanguageId,
  type UniqueChapter,
} from '../data/languageTracks';
import {
  RIVAL_PROFILES,
  advanceRivalProgress,
  computeDuelOutcome,
  generateRoomCode,
  type DuelRoomState,
  type RivalTier,
} from '../utils/duelEngine';
import {
  createOrUpdateDuelRoom,
  subscribeDuelRoom,
} from '../lib/firebase';
import { runChallengeInWorker } from '../utils/testRunner';

interface DuelArenaViewProps {
  selectedLanguage: LanguageId;
  activeChapter: UniqueChapter;
  userUid: string | null;
  userDisplayName: string | null;
  isVerified: boolean;
  onDuelVictory: (chapter: UniqueChapter) => void;
}

const FROSTED_CARD =
  'bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-sm';

export function DuelArenaView({
  selectedLanguage,
  activeChapter,
  userUid,
  userDisplayName,
  isVerified,
  onDuelVictory,
}: DuelArenaViewProps) {
  const [mode, setMode] = useState<'rival' | 'room'>('rival');
  const [rivalTier, setRivalTier] = useState<RivalTier>('intermediate');
  const [status, setStatus] = useState<'idle' | 'countdown' | 'racing' | 'finished'>('idle');
  const [countdown, setCountdown] = useState(3);
  const [code, setCode] = useState(activeChapter.starterCode);
  const [playerPct, setPlayerPct] = useState(0);
  const [rivalPct, setRivalPct] = useState(0);
  const [playerTestsPassed, setPlayerTestsPassed] = useState(0);
  const [playerFinishedMs, setPlayerFinishedMs] = useState<number | null>(null);
  const [rivalFinishedMs, setRivalFinishedMs] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<'racing' | 'victory' | 'defeat' | 'draw'>('racing');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [testing, setTesting] = useState(false);

  // Room mode state
  const [roomCode, setRoomCode] = useState('');
  const [joinInput, setJoinInput] = useState('');
  const [roomState, setRoomState] = useState<DuelRoomState | null>(null);
  const [roomNotice, setRoomNotice] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const track = getTrackForLanguage(selectedLanguage);
  const rival = RIVAL_PROFILES[rivalTier];
  const startedAtRef = useRef<number>(0);
  const victoryAwardedRef = useRef<boolean>(false);
  const bcRef = useRef<BroadcastChannel | null>(null);
  const localPlayerId = userUid ?? 'guest-racer';
  const localPlayerName = userDisplayName ?? 'You';

  useEffect(() => {
    setCode(activeChapter.starterCode);
    setPlayerPct(0);
    setRivalPct(0);
    setPlayerTestsPassed(0);
    setPlayerFinishedMs(null);
    setRivalFinishedMs(null);
    setOutcome('racing');
    setStatus('idle');
    victoryAwardedRef.current = false;
  }, [activeChapter.id, activeChapter.starterCode]);

  // Countdown tick
  useEffect(() => {
    if (status !== 'countdown') return;
    if (countdown <= 0) {
      startedAtRef.current = Date.now();
      setStatus('racing');
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 700);
    return () => clearTimeout(timer);
  }, [status, countdown]);

  // Live Rival AI pacing & stopwatch during active race
  useEffect(() => {
    if (status !== 'racing') return;
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setElapsedSec(elapsed);
      if (mode === 'rival') {
        setRivalPct((prev) => {
          const next = advanceRivalProgress(prev, rivalTier);
          if (next >= 100 && rivalFinishedMs === null) {
            setRivalFinishedMs(Date.now() - startedAtRef.current);
          }
          return next;
        });
      }
    }, 950);
    return () => clearInterval(interval);
  }, [status, mode, rivalTier, rivalFinishedMs]);

  // Resolve outcome
  useEffect(() => {
    if (status !== 'racing') return;
    if (mode !== 'rival') return;
    const nextOutcome = computeDuelOutcome(playerPct, rivalPct, playerFinishedMs, rivalFinishedMs);
    if (nextOutcome !== 'racing') {
      setOutcome(nextOutcome);
      setStatus('finished');
      if (nextOutcome === 'victory' && !victoryAwardedRef.current) {
        victoryAwardedRef.current = true;
        onDuelVictory(activeChapter);
      }
    }
  }, [playerPct, rivalPct, playerFinishedMs, rivalFinishedMs, status, mode, onDuelVictory, activeChapter]);

  // Live Firestore / BroadcastChannel room subscription
  useEffect(() => {
    if (mode !== 'room' || !roomCode) return;
    let unsubFirestore: (() => void) | null = null;

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`storycode_duel_${roomCode}`);
      bc.onmessage = (ev) => {
        const incoming = ev.data as DuelRoomState | undefined;
        if (incoming && incoming.roomId === roomCode) {
          setRoomState(incoming);
        }
      };
      bcRef.current = bc;
    }

    if (userUid && isVerified) {
      unsubFirestore = subscribeDuelRoom(roomCode, (remote) => {
        if (remote) {
          setRoomState(remote);
        }
      });
    }

    return () => {
      if (unsubFirestore) unsubFirestore();
      if (bcRef.current) {
        bcRef.current.close();
        bcRef.current = null;
      }
    };
  }, [mode, roomCode, userUid, isVerified]);

  const startRace = () => {
    setPlayerPct(0);
    setRivalPct(0);
    setPlayerTestsPassed(0);
    setPlayerFinishedMs(null);
    setRivalFinishedMs(null);
    setElapsedSec(0);
    setOutcome('racing');
    victoryAwardedRef.current = false;
    setCountdown(3);
    setStatus('countdown');
  };

  const broadcastProgress = async (nextPct: number, passedCount: number, finishedMs: number | null) => {
    if (mode !== 'room' || !roomCode) return;
    const baseState: DuelRoomState = roomState ?? {
      roomId: roomCode,
      hostUid: localPlayerId,
      chapterId: activeChapter.id,
      languageId: selectedLanguage,
      status: 'racing',
      players: {},
      updatedAtMs: Date.now(),
    };
    const nextState: DuelRoomState = {
      ...baseState,
      status: finishedMs !== null ? 'finished' : 'racing',
      updatedAtMs: Date.now(),
      players: {
        ...baseState.players,
        [localPlayerId]: {
          uid: localPlayerId,
          displayName: localPlayerName,
          progressPct: nextPct,
          testsPassed: passedCount,
          testsTotal: activeChapter.tests.length,
          finishedAtMs: finishedMs,
        },
      },
    };
    setRoomState(nextState);
    bcRef.current?.postMessage(nextState);
    if (userUid && isVerified) {
      try {
        await createOrUpdateDuelRoom(roomCode, nextState);
      } catch {
        setRoomNotice('Synced locally via browser tab channel (cloud room unavailable right now).');
      }
    }
  };

  const handleRunCheck = async () => {
    if (testing) return;
    setTesting(true);
    try {
      let passedCount = 0;
      const total = Math.max(1, activeChapter.tests.length);
      if (track.executionMode === 'browser') {
        const res = await runChallengeInWorker(code, activeChapter, 1200, activeChapter.functionName);
        passedCount = res.passedCount;
      } else {
        // Quick heuristic check for AI-evaluated tracks inside live race sprint
        const lines = code.trim().split('\n').length;
        const hasReturn = /return|=>|println!|fmt\.|System\.out/.test(code);
        passedCount =
          code.trim() === activeChapter.solutionCode.trim()
            ? total
            : hasReturn && lines >= 2
              ? Math.max(1, Math.min(total, Math.round(total * 0.75)))
              : 0;
      }
      const nextPct = Math.round((passedCount / total) * 100);
      setPlayerTestsPassed(passedCount);
      setPlayerPct(nextPct);
      const finMs = nextPct >= 100 ? Date.now() - startedAtRef.current : null;
      if (finMs !== null && playerFinishedMs === null) {
        setPlayerFinishedMs(finMs);
      }
      await broadcastProgress(nextPct, passedCount, finMs);
    } finally {
      setTesting(false);
    }
  };

  const handleCreateRoom = async () => {
    const codeStr = generateRoomCode();
    setRoomCode(codeStr);
    const initial: DuelRoomState = {
      roomId: codeStr,
      hostUid: localPlayerId,
      chapterId: activeChapter.id,
      languageId: selectedLanguage,
      status: 'waiting',
      players: {
        [localPlayerId]: {
          uid: localPlayerId,
          displayName: localPlayerName,
          progressPct: 0,
          testsPassed: 0,
          testsTotal: activeChapter.tests.length,
          finishedAtMs: null,
        },
      },
      updatedAtMs: Date.now(),
    };
    setRoomState(initial);
    setRoomNotice(
      userUid && isVerified
        ? 'Live Firestore room created! Share the code with classmates.'
        : 'Classroom room ready! Open another tab with this code (sign in & verify email for cross-device sync).',
    );
    if (userUid && isVerified) {
      try {
        await createOrUpdateDuelRoom(codeStr, initial);
      } catch {
        setRoomNotice('Room active locally via BroadcastChannel.');
      }
    }
  };

  const handleJoinRoom = () => {
    const clean = joinInput.trim().toUpperCase();
    if (!/^SC-[A-Z0-9]{4}$/.test(clean)) {
      setRoomNotice('Enter a valid room code like SC-4F9K.');
      return;
    }
    setRoomCode(clean);
    setRoomNotice(`Joined room ${clean}. Click Start Race when ready!`);
  };

  const handleCopyCode = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => undefined);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const roomPlayers = roomState ? Object.values(roomState.players) : [];

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
            <Swords className="w-4 h-4" />
            <span>Live Coding Duel &amp; Classroom Mode</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Race the Clock. Ship Cleaner Code.
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Challenge an Instant AI Rival or spin up a 6-character classroom room code for head-to-head sprints.
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-200/75 dark:bg-slate-800 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setMode('rival')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              mode === 'rival'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Instant Rival</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('room')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              mode === 'room'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Classroom Room</span>
          </button>
        </div>
      </div>

      {/* Mode Controls */}
      <section className={`${FROSTED_CARD} rounded-2xl p-5 space-y-4`}>
        {mode === 'rival' ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['beginner', 'intermediate', 'pro'] as RivalTier[]).map((tier) => {
                const prof = RIVAL_PROFILES[tier];
                const active = rivalTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    disabled={status === 'racing' || status === 'countdown'}
                    onClick={() => setRivalTier(tier)}
                    className={`min-h-[42px] px-4 py-2 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-60 ${
                      active
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/35 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="block text-xs font-bold">{prof.name}</span>
                    <span className="block text-[10px] opacity-70">{prof.title}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={startRace}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>{status === 'racing' ? 'Restart Race' : 'Start Duel'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleCreateRoom()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                Create Room Code
              </button>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                  placeholder="SC-XXXX"
                  maxLength={7}
                  className="min-h-[42px] w-32 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-white uppercase"
                />
                <button
                  type="button"
                  onClick={handleJoinRoom}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                >
                  Join
                </button>
              </div>
              {roomCode && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 font-mono text-sm font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer"
                >
                  <span>{roomCode}</span>
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              )}
              {roomCode && status !== 'racing' && (
                <button
                  type="button"
                  onClick={startRace}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Start Sprint
                </button>
              )}
            </div>
            {roomNotice && (
              <p className="text-xs text-slate-600 dark:text-slate-300">{roomNotice}</p>
            )}
          </div>
        )}

        {/* Race Progress Tracks */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          {status === 'countdown' && (
            <div className="text-center py-3">
              <p className="font-display text-4xl font-bold text-rose-600 dark:text-rose-400 animate-pulse">
                {countdown > 0 ? countdown : 'GO!'}
              </p>
            </div>
          )}

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-900 dark:text-white">
                {localPlayerName} ({playerTestsPassed}/{activeChapter.tests.length} tests)
              </span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                {playerPct}% · {elapsedSec}s
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                style={{ width: `${playerPct}%` }}
              />
            </div>
          </div>

          {mode === 'rival' ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700 dark:text-slate-300">{rival.name} (AI Rival)</span>
                <span className="font-mono text-rose-600 dark:text-rose-400 tabular-nums">
                  {Math.round(rivalPct)}%
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${rivalPct}%` }}
                />
              </div>
            </div>
          ) : (
            roomPlayers
              .filter((p) => p.uid !== localPlayerId)
              .map((p) => (
                <div key={p.uid} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-700 dark:text-slate-300">{p.displayName}</span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {Math.round(p.progressPct)}%
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all duration-500"
                      style={{ width: `${p.progressPct}%` }}
                    />
                  </div>
                </div>
              ))
          )}
        </div>

        {status === 'finished' && (
          <div
            className={`rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 border ${
              outcome === 'victory'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-display font-bold text-sm">
                  {outcome === 'victory'
                    ? 'Victory! You beat the rival!'
                    : outcome === 'defeat'
                      ? `${rival.name} finished first — rematch?`
                      : 'Photo-finish draw!'}
                </p>
                <p className="text-xs opacity-85">
                  {outcome === 'victory' ? '+80 Bonus XP awarded to your profile.' : 'Tune your snippet and hit Start Duel again.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={startRace}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
            >
              Rematch
            </button>
          </div>
        )}
      </section>

      {/* Live Duel Coding Console */}
      <section className={`${FROSTED_CARD} rounded-2xl overflow-hidden`}>
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-indigo-700 dark:text-teal-300">
              Duel Mission · {track.name}
            </p>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {activeChapter.title}: {activeChapter.objective}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCode(activeChapter.solutionCode)}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            Show reference
          </button>
        </div>

        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          rows={9}
          aria-label="Duel code editor"
          className="w-full bg-[#0F172A] text-slate-100 font-mono text-sm leading-6 p-4 focus:outline-none resize-y min-h-[210px]"
        />

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {track.executionMode === 'browser'
              ? 'Tests execute instantaneously in your browser sandbox.'
              : 'Live sprint checks structure & returns instantly.'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (status === 'idle') {
                startedAtRef.current = Date.now();
                setStatus('racing');
              }
              void handleRunCheck();
            }}
            disabled={testing}
            className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>{testing ? 'Checking...' : 'Submit & Advance'}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
