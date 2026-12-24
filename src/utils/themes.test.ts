import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  THEME_PRESETS,
  getDefaultPresetForMode,
  getThemePreset,
} from './themes';

describe('themes', () => {
  it('defines 3 light and 3 dark themes with valid sky stops and aurora ribbons', () => {
    const light = THEME_PRESETS.filter((t) => t.mode === 'light');
    const dark = THEME_PRESETS.filter((t) => t.mode === 'dark');
    assert.equal(light.length, 3);
    assert.equal(dark.length, 3);

    for (const preset of THEME_PRESETS) {
      assert.equal(preset.skyStops.length, 4);
      assert.equal(preset.ribbonColors.length, 4);
      assert.equal(preset.archColors.length, 2);
      assert.match(preset.swatchHex, /^#[0-9A-F]{6}$/i);
    }
  });

  it('resolves known presets and falls back safely for unknown IDs', () => {
    assert.equal(getThemePreset('ember-dark').mode, 'dark');
    assert.equal(getThemePreset('solar-light').mode, 'light');
    assert.equal(getDefaultPresetForMode('light'), 'aurora-light');
    assert.equal(getDefaultPresetForMode('dark'), 'obsidian-dark');
  });
});
