import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  OBSERVATORY_DARK_STOPS,
  OBSERVATORY_LIGHT_STOPS,
  OBSERVATORY_WAYPOINTS,
  clamp01,
  hexToRgbNormalized,
  sampleAtmosphere,
  sampleCameraPose,
  smoothstep01,
} from './workspaceTheme3D';

describe('workspaceTheme3D', () => {
  it('clamps out-of-range and non-finite progress values safely', () => {
    assert.equal(clamp01(-0.5), 0);
    assert.equal(clamp01(1.8), 1);
    assert.equal(clamp01(Number.NaN), 0);
    assert.equal(smoothstep01(0), 0);
    assert.equal(smoothstep01(0.5), 0.5);
    assert.equal(smoothstep01(1), 1);
  });

  it('interpolates camera waypoints smoothly along -Z axis', () => {
    const start = sampleCameraPose(0);
    const mid = sampleCameraPose(0.5);
    const end = sampleCameraPose(1);

    const expectedEnd = OBSERVATORY_WAYPOINTS[OBSERVATORY_WAYPOINTS.length - 1].pos;
    assert.deepEqual(start.pos, OBSERVATORY_WAYPOINTS[0].pos);
    for (let i = 0; i < 3; i += 1) {
      assert.ok(
        Math.abs(end.pos[i] - expectedEnd[i]) < 1e-9,
        `Expected end.pos[${i}]=${end.pos[i]} to match ${expectedEnd[i]}`,
      );
    }
    assert.ok(mid.pos[2] < start.pos[2] && mid.pos[2] > end.pos[2]);
    assert.ok(mid.look[2] < start.look[2] && mid.look[2] > end.look[2]);
  });

  it('returns distinct light and dark observatory sky palettes', () => {
    const lightStart = sampleAtmosphere(0, false);
    const darkStart = sampleAtmosphere(0, true);
    assert.equal(lightStart.hex, OBSERVATORY_LIGHT_STOPS[0].hex.toUpperCase());
    assert.equal(darkStart.hex, OBSERVATORY_DARK_STOPS[0].hex.toUpperCase());

    const lightLum = lightStart.rgb[0] + lightStart.rgb[1] + lightStart.rgb[2];
    const darkLum = darkStart.rgb[0] + darkStart.rgb[1] + darkStart.rgb[2];
    assert.ok(lightLum > 2.4, 'Light observatory palette should stay airy and bright');
    assert.ok(darkLum < 0.5, 'Dark observatory palette should stay deep and starlit');
  });

  it('converts hex colors cleanly with safe fallback on invalid input', () => {
    const rgb = hexToRgbNormalized('#FFFFFF');
    assert.deepEqual(rgb, [1, 1, 1]);
    const fallback = hexToRgbNormalized('bad');
    assert.equal(fallback.length, 3);
  });
});
