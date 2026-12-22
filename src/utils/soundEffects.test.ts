import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SOUND_PRESETS,
  SOUND_STORAGE_KEY,
  getSoundCueDuration,
  getSoundPreset,
  loadSoundPreference,
  playSoundCue,
  saveSoundPreference,
  type AudioContextLike,
  type AudioParamLike,
  type GainNodeLike,
  type OscillatorNodeLike,
} from './soundEffects';

interface RecordedParamCall {
  method: string;
  value: number;
  time: number;
}

function createFakeAudioParam(): AudioParamLike & { calls: RecordedParamCall[] } {
  const calls: RecordedParamCall[] = [];
  return {
    calls,
    setValueAtTime(value: number, time: number) {
      calls.push({ method: 'setValueAtTime', value, time });
    },
    linearRampToValueAtTime(value: number, time: number) {
      calls.push({ method: 'linearRampToValueAtTime', value, time });
    },
    exponentialRampToValueAtTime(value: number, time: number) {
      calls.push({ method: 'exponentialRampToValueAtTime', value, time });
    },
  };
}

function createFakeAudioContext(state: AudioContextState = 'running') {
  const oscillators: Array<OscillatorNodeLike & { startedAt?: number; stoppedAt?: number }> = [];
  const gains: GainNodeLike[] = [];
  let resumed = false;

  const context: AudioContextLike = {
    currentTime: 1.0,
    state,
    destination: { kind: 'destination' },
    resume() {
      resumed = true;
      return Promise.resolve();
    },
    createOscillator() {
      const osc: OscillatorNodeLike & { startedAt?: number; stoppedAt?: number } = {
        type: 'sine',
        frequency: createFakeAudioParam(),
        connect() {
          return undefined;
        },
        start(when?: number) {
          osc.startedAt = when;
        },
        stop(when?: number) {
          osc.stoppedAt = when;
        },
      };
      oscillators.push(osc);
      return osc;
    },
    createGain() {
      const gain: GainNodeLike = {
        gain: createFakeAudioParam(),
        connect() {
          return undefined;
        },
      };
      gains.push(gain);
      return gain;
    },
  };

  return {
    context,
    oscillators,
    gains,
    wasResumed: () => resumed,
  };
}

describe('soundEffects', () => {
  it('defines gentle, non-empty harmonic presets under 1s for every cue', () => {
    for (const cue of ['challenge_complete', 'badge_unlock', 'streak_claim'] as const) {
      const preset = getSoundPreset(cue);
      assert.ok(preset.length >= 3, `${cue} should have at least 3 notes`);
      const duration = getSoundCueDuration(cue);
      assert.ok(duration > 0.2 && duration < 1.0, `${cue} duration should stay subtle (${duration}s)`);

      for (const note of preset) {
        assert.ok(note.frequency > 150 && note.frequency < 2000);
        assert.ok(note.gain > 0 && note.gain <= 0.4);
        assert.ok(note.type === 'sine' || note.type === 'triangle');
      }

      // Defensive copy check
      preset[0].frequency = 9999;
      assert.notEqual(SOUND_PRESETS[cue][0].frequency, 9999);
    }
  });

  it('persists and loads mute preference safely with default enabled=true', () => {
    const store = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };

    assert.equal(loadSoundPreference(fakeStorage), true);
    saveSoundPreference(false, fakeStorage);
    assert.equal(store.get(SOUND_STORAGE_KEY), '0');
    assert.equal(loadSoundPreference(fakeStorage), false);
    saveSoundPreference(true, fakeStorage);
    assert.equal(loadSoundPreference(fakeStorage), true);

    store.set(SOUND_STORAGE_KEY, 'corrupt-value');
    assert.equal(loadSoundPreference(fakeStorage), true);
  });

  it('skips scheduling completely when muted or audio context unavailable', () => {
    const fake = createFakeAudioContext('running');
    assert.equal(playSoundCue('challenge_complete', { enabled: false, context: fake.context }), false);
    assert.equal(fake.oscillators.length, 0);
    assert.equal(playSoundCue('badge_unlock', { enabled: true, context: null }), false);
  });

  it('resumes suspended AudioContext and schedules ordered oscillators for each cue', () => {
    const fake = createFakeAudioContext('suspended');
    const played = playSoundCue('badge_unlock', { enabled: true, context: fake.context });

    assert.equal(played, true);
    assert.equal(fake.wasResumed(), true);
    assert.equal(fake.oscillators.length, SOUND_PRESETS.badge_unlock.length);
    // 1 master gain + 1 gain per oscillator
    assert.equal(fake.gains.length, SOUND_PRESETS.badge_unlock.length + 1);

    for (let i = 0; i < fake.oscillators.length; i += 1) {
      const osc = fake.oscillators[i];
      assert.ok(osc.startedAt !== undefined && osc.stoppedAt !== undefined);
      assert.ok((osc.stoppedAt ?? 0) > (osc.startedAt ?? 0));
      if (i > 0) {
        assert.ok((osc.startedAt ?? 0) >= (fake.oscillators[i - 1].startedAt ?? 0));
      }
    }
  });
});
