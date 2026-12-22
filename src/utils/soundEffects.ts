export type SoundCue = 'challenge_complete' | 'badge_unlock' | 'streak_claim';

export interface ToneNote {
  frequency: number;
  endFrequency?: number;
  startOffset: number;
  duration: number;
  gain: number;
  type: OscillatorType;
}

export interface AudioParamLike {
  setValueAtTime(value: number, startTime: number): unknown;
  linearRampToValueAtTime(value: number, endTime: number): unknown;
  exponentialRampToValueAtTime(value: number, endTime: number): unknown;
}

export interface OscillatorNodeLike {
  type: OscillatorType;
  frequency: AudioParamLike;
  connect(destination: unknown): unknown;
  start(when?: number): void;
  stop(when?: number): void;
}

export interface GainNodeLike {
  gain: AudioParamLike;
  connect(destination: unknown): unknown;
}

export interface AudioContextLike {
  currentTime: number;
  state: AudioContextState | string;
  destination: unknown;
  resume(): Promise<void> | void;
  createOscillator(): OscillatorNodeLike;
  createGain(): GainNodeLike;
}

export const SOUND_STORAGE_KEY = 'storycode_sound_enabled_v1';
export const DEFAULT_MASTER_GAIN = 0.22;

const MIN_GAIN = 0.0001;

/**
 * Carefully tuned, gentle harmonic presets so cues feel warm and crafted
 * rather than harsh or arcade-like.
 */
export const SOUND_PRESETS: Readonly<Record<SoundCue, readonly ToneNote[]>> = {
  // Soft ascending major triad chime (C5 -> E5 -> G5)
  challenge_complete: [
    { frequency: 523.25, startOffset: 0, duration: 0.22, gain: 0.34, type: 'sine' },
    { frequency: 659.25, startOffset: 0.09, duration: 0.26, gain: 0.3, type: 'sine' },
    { frequency: 783.99, startOffset: 0.18, duration: 0.38, gain: 0.36, type: 'triangle' },
  ],
  // Warm harp-like arpeggio with airy octave shimmer (G4 -> B4 -> D5 -> G5 -> B5)
  badge_unlock: [
    { frequency: 392.0, startOffset: 0, duration: 0.26, gain: 0.26, type: 'sine' },
    { frequency: 493.88, startOffset: 0.08, duration: 0.28, gain: 0.26, type: 'sine' },
    { frequency: 587.33, startOffset: 0.16, duration: 0.32, gain: 0.28, type: 'triangle' },
    { frequency: 783.99, startOffset: 0.24, duration: 0.42, gain: 0.32, type: 'sine' },
    { frequency: 987.77, startOffset: 0.32, duration: 0.52, gain: 0.22, type: 'sine' },
  ],
  // Bright rewarding rise for daily streak milestones (D5 -> F#5 -> A5 -> D6)
  streak_claim: [
    { frequency: 587.33, startOffset: 0, duration: 0.2, gain: 0.28, type: 'triangle' },
    { frequency: 739.99, startOffset: 0.075, duration: 0.22, gain: 0.28, type: 'sine' },
    { frequency: 880.0, startOffset: 0.15, duration: 0.28, gain: 0.3, type: 'sine' },
    { frequency: 1174.66, startOffset: 0.23, duration: 0.42, gain: 0.24, type: 'sine' },
  ],
};

export function getSoundPreset(cue: SoundCue): ToneNote[] {
  return SOUND_PRESETS[cue].map((note) => ({ ...note }));
}

export function getSoundCueDuration(cue: SoundCue): number {
  let maxEnd = 0;
  for (const note of SOUND_PRESETS[cue]) {
    const end = note.startOffset + note.duration;
    if (end > maxEnd) maxEnd = end;
  }
  return maxEnd;
}

export function loadSoundPreference(
  storage?: Pick<Storage, 'getItem'> | null,
): boolean {
  try {
    const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!target) return true;
    const raw = target.getItem(SOUND_STORAGE_KEY);
    if (raw === null) return true;
    if (raw === '0' || raw === 'false') return false;
    if (raw === '1' || raw === 'true') return true;
    return true;
  } catch {
    return true;
  }
}

export function saveSoundPreference(
  enabled: boolean,
  storage?: Pick<Storage, 'setItem'> | null,
): void {
  try {
    const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!target) return;
    target.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota or restricted-context errors
  }
}

let sharedContext: AudioContextLike | null = null;

function resolveAudioContext(): AudioContextLike | null {
  if (sharedContext) return sharedContext;
  if (typeof window === 'undefined') return null;

  const ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!ctor) return null;

  try {
    sharedContext = new ctor();
    return sharedContext;
  } catch {
    return null;
  }
}

export interface PlaySoundOptions {
  enabled?: boolean;
  masterGain?: number;
  context?: AudioContextLike | null;
}

/**
 * Schedules a subtle Web Audio chime cue. Returns true if audio nodes were
 * scheduled, or false if muted / unsupported / failed safely.
 */
export function playSoundCue(cue: SoundCue, options: PlaySoundOptions = {}): boolean {
  if (options.enabled === false) return false;
  const ctx = options.context !== undefined ? options.context : resolveAudioContext();
  if (!ctx) return false;

  const masterLevel = Math.max(0, Math.min(1, options.masterGain ?? DEFAULT_MASTER_GAIN));
  if (masterLevel <= MIN_GAIN) return false;

  try {
    if (ctx.state === 'suspended') {
      void Promise.resolve(ctx.resume()).catch(() => undefined);
    }

    const masterGainNode = ctx.createGain();
    const baseTime = ctx.currentTime + 0.01;
    const totalDuration = getSoundCueDuration(cue);
    masterGainNode.gain.setValueAtTime(masterLevel, baseTime);
    masterGainNode.gain.setValueAtTime(masterLevel, baseTime + totalDuration + 0.08);
    masterGainNode.connect(ctx.destination);

    for (const note of SOUND_PRESETS[cue]) {
      const start = baseTime + note.startOffset;
      const attackEnd = start + Math.min(0.018, note.duration * 0.25);
      const stopTime = start + note.duration;

      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.type = note.type;
      osc.frequency.setValueAtTime(note.frequency, start);
      if (note.endFrequency && note.endFrequency > 0) {
        osc.frequency.exponentialRampToValueAtTime(note.endFrequency, stopTime);
      }

      noteGain.gain.setValueAtTime(MIN_GAIN, start);
      noteGain.gain.linearRampToValueAtTime(Math.max(MIN_GAIN, note.gain), attackEnd);
      noteGain.gain.exponentialRampToValueAtTime(MIN_GAIN, stopTime);

      osc.connect(noteGain);
      noteGain.connect(masterGainNode);

      osc.start(start);
      osc.stop(stopTime + 0.02);
    }

    return true;
  } catch {
    return false;
  }
}

export function playSoundCueWithDelay(
  cue: SoundCue,
  delayMs: number,
  options: PlaySoundOptions = {},
): ReturnType<typeof setTimeout> | null {
  if (options.enabled === false) return null;
  if (delayMs <= 0) {
    playSoundCue(cue, options);
    return null;
  }
  return setTimeout(() => {
    playSoundCue(cue, options);
  }, delayMs);
}
