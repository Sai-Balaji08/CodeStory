export interface CameraWaypoint3D {
  t: number;
  pos: readonly [number, number, number];
  look: readonly [number, number, number];
}

export interface SkyPaletteStop {
  t: number;
  hex: string;
  fogDensity: number;
  keyIntensity: number;
  hemiIntensity: number;
  rimHex: string;
}

export interface SampledCameraPose {
  pos: [number, number, number];
  look: [number, number, number];
}

export interface SampledAtmosphere {
  rgb: [number, number, number];
  hex: string;
  fogDensity: number;
  keyIntensity: number;
  hemiIntensity: number;
  rimRgb: [number, number, number];
}

/**
 * Distinct "Aurora Observatory" choreography for the post-login Chapters workspace.
 * Opposite cadence and mood from the landing page's outdoor coastal journey.
 */
export const OBSERVATORY_WAYPOINTS: readonly CameraWaypoint3D[] = [
  { t: 0.0, pos: [1.4, 3.0, 12.6], look: [0.0, 2.3, -2.0] },
  { t: 0.34, pos: [-1.4, 3.4, -15.5], look: [0.0, 2.5, -30.0] },
  { t: 0.68, pos: [1.5, 3.7, -43.5], look: [0.0, 2.3, -58.0] },
  { t: 1.0, pos: [-1.2, 3.6, -70.8], look: [0.0, 2.8, -85.0] },
];

// Light theme: Alabaster Morning -> Mist Lavender -> Seafoam Aurora -> Pale Rose Dawn
export const OBSERVATORY_LIGHT_STOPS: readonly SkyPaletteStop[] = [
  { t: 0.0, hex: '#E4EEF9', fogDensity: 0.022, keyIntensity: 1.55, hemiIntensity: 1.05, rimHex: '#6366F1' },
  { t: 0.34, hex: '#E6E2F6', fogDensity: 0.022, keyIntensity: 1.48, hemiIntensity: 1.0, rimHex: '#14B8A6' },
  { t: 0.68, hex: '#DAF0EC', fogDensity: 0.021, keyIntensity: 1.44, hemiIntensity: 0.98, rimHex: '#0EA5E9' },
  { t: 1.0, hex: '#F3E5E3', fogDensity: 0.023, keyIntensity: 1.5, hemiIntensity: 0.96, rimHex: '#F59E0B' },
];

// Dark theme: Obsidian Indigo -> Cosmic Teal -> Midnight Amethyst -> Starlit Slate
export const OBSERVATORY_DARK_STOPS: readonly SkyPaletteStop[] = [
  { t: 0.0, hex: '#091122', fogDensity: 0.026, keyIntensity: 1.18, hemiIntensity: 0.56, rimHex: '#2DD4BF' },
  { t: 0.34, hex: '#071D2B', fogDensity: 0.025, keyIntensity: 1.12, hemiIntensity: 0.54, rimHex: '#38BDF8' },
  { t: 0.68, hex: '#14122E', fogDensity: 0.026, keyIntensity: 1.08, hemiIntensity: 0.52, rimHex: '#A78BFA' },
  { t: 1.0, hex: '#0D1526', fogDensity: 0.024, keyIntensity: 1.15, hemiIntensity: 0.56, rimHex: '#F59E0B' },
];

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function smoothstep01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function hexToRgbNormalized(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length !== 6) return [0.93, 0.96, 0.98];
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return [0.93, 0.96, 0.98];
  return [r / 255, g / 255, b / 255];
}

export function rgbNormalizedToHex(rgb: [number, number, number]): string {
  const toByte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
  return `#${toByte(rgb[0])}${toByte(rgb[1])}${toByte(rgb[2])}`.toUpperCase();
}

export function sampleCameraPose(
  progress: number,
  waypoints: readonly CameraWaypoint3D[] = OBSERVATORY_WAYPOINTS,
): SampledCameraPose {
  const p = clamp01(progress);
  let a = waypoints[0];
  let b = waypoints[waypoints.length - 1];
  for (let i = 0; i < waypoints.length - 1; i += 1) {
    if (p >= waypoints[i].t && p <= waypoints[i + 1].t) {
      a = waypoints[i];
      b = waypoints[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, b.t - a.t);
  const eased = smoothstep01((p - a.t) / span);
  return {
    pos: [
      lerp(a.pos[0], b.pos[0], eased),
      lerp(a.pos[1], b.pos[1], eased),
      lerp(a.pos[2], b.pos[2], eased),
    ],
    look: [
      lerp(a.look[0], b.look[0], eased),
      lerp(a.look[1], b.look[1], eased),
      lerp(a.look[2], b.look[2], eased),
    ],
  };
}

export function sampleAtmosphere(progress: number, isDark: boolean): SampledAtmosphere {
  const stops = isDark ? OBSERVATORY_DARK_STOPS : OBSERVATORY_LIGHT_STOPS;
  const p = clamp01(progress);
  let a = stops[0];
  let b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i += 1) {
    if (p >= stops[i].t && p <= stops[i + 1].t) {
      a = stops[i];
      b = stops[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, b.t - a.t);
  const localT = clamp01((p - a.t) / span);

  const rgbA = hexToRgbNormalized(a.hex);
  const rgbB = hexToRgbNormalized(b.hex);
  const rgb: [number, number, number] = [
    lerp(rgbA[0], rgbB[0], localT),
    lerp(rgbA[1], rgbB[1], localT),
    lerp(rgbA[2], rgbB[2], localT),
  ];

  const rimA = hexToRgbNormalized(a.rimHex);
  const rimB = hexToRgbNormalized(b.rimHex);
  const rimRgb: [number, number, number] = [
    lerp(rimA[0], rimB[0], localT),
    lerp(rimA[1], rimB[1], localT),
    lerp(rimA[2], rimB[2], localT),
  ];

  return {
    rgb,
    hex: rgbNormalizedToHex(rgb),
    fogDensity: lerp(a.fogDensity, b.fogDensity, localT),
    keyIntensity: lerp(a.keyIntensity, b.keyIntensity, localT),
    hemiIntensity: lerp(a.hemiIntensity, b.hemiIntensity, localT),
    rimRgb,
  };
}
