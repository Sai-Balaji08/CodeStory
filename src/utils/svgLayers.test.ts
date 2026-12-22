import test from 'node:test';
import assert from 'node:assert/strict';
import { getTrackForLanguage } from '../data/languageTracks';
import {
  buildLayeredSvg,
  moveLayerOrder,
  toggleLayerVisibility,
  updateLayerColor,
  updateLayerText,
  type SceneTheme,
} from './svgLayers';

test('toggleLayerVisibility hides and removes a layer from SVG output', () => {
  const ch = getTrackForLanguage('js').chapters[0];
  const toggled = toggleLayerVisibility(ch.defaultLayers, 'prop');
  const svg = buildLayeredSvg(ch.id, toggled, ch.sceneTheme);
  assert.ok(!svg.includes('id="layer-prop"'));
  assert.ok(svg.includes('id="layer-caption"'));
});

test('moveLayerOrder swaps layer rendering sequence', () => {
  const ch = getTrackForLanguage('js').chapters[0];
  const moved = moveLayerOrder(ch.defaultLayers, 'sky', 'up');
  assert.equal(moved[1].id, 'sky');
  assert.equal(moved[0].id, 'land');
});

test('updateLayerColor rejects invalid colors and applies valid hex colors', () => {
  const ch = getTrackForLanguage('js').chapters[0];
  const updated = updateLayerColor(ch.defaultLayers, 'prop', '#EC4899');
  const svg = buildLayeredSvg(ch.id, updated, ch.sceneTheme);
  assert.ok(svg.includes('#EC4899'));

  const rejected = updateLayerColor(ch.defaultLayers, 'prop', 'javascript:alert(1)');
  assert.equal(
    rejected.find((l) => l.id === 'prop')?.color,
    ch.defaultLayers.find((l) => l.id === 'prop')?.color,
  );
});

test('updateLayerText escapes XML characters safely', () => {
  const ch = getTrackForLanguage('js').chapters[0];
  const updated = updateLayerText(ch.defaultLayers, 'caption', '<script>x</script> & Hi');
  const svg = buildLayeredSvg(ch.id, updated, ch.sceneTheme);
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('&lt;script&gt;x&lt;/script&gt; &amp; Hi'));
});

test('buildLayeredSvg generates distinct landscape markup for all 8 scene themes', () => {
  const ch = getTrackForLanguage('js').chapters[0];
  const themes: SceneTheme[] = [
    'arch',
    'bridge',
    'clock',
    'orchard',
    'lighthouse',
    'harbor',
    'lab',
    'mountain',
  ];
  const outputs = new Set<string>();
  for (const theme of themes) {
    outputs.add(buildLayeredSvg(`test-${theme}`, ch.defaultLayers, theme));
  }
  assert.equal(outputs.size, 8);
});
