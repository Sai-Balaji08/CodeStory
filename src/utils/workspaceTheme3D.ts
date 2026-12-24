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
  { t: 0.0, pos: [-1.4, 2.85, 11.4], look: [0.9, 2.65, -0.5] },
  { t: 0.34, pos: [2.2, 3.2, -16.2], look: [-0.8, 2.5, -29.0] },
  { t: 0.68, pos: [-2.1, 3.4, -44.0], look: [0.7, 2.4, -57.0] },
  { t: 1.0, pos: [1.6, 3.5, -71.5], look: [-0.5, 2.9, -85.0] },
];

// Light theme: Morning Sky -> Mist Lavender -> Seafoam Aurora -> Pale Rose Dawn
export const OBSERVATORY_LIGHT_STOPS: readonly SkyPaletteStop[] = [
  { t: 0.0, hex: '#DCEEFF', fogDensity: 0.017, keyIntensity: 1.6, hemiIntensity: 1.1, rimHex: '#6366F1' },
  { t: 0.34, hex: '#E2D9FA', fogDensity: 0.017, keyIntensity: 1.52, hemiIntensity: 1.05, rimHex: '#14B8A6' },
  { t: 0.68, hex: '#C5EFE6', fogDensity: 0.016, keyIntensity: 1.48, hemiIntensity: 1.02, rimHex: '#0EA5E9' },
  { t: 1.0, hex: '#FADCD5', fogDensity: 0.018, keyIntensity: 1.55, hemiIntensity: 1.0, rimHex: '#F59E0B' },
];

// Dark theme: Deep Indigo -> Cosmic Aurora Teal -> Royal Amethyst -> Starlit Twilight Gold
export const OBSERVATORY_DARK_STOPS: readonly SkyPaletteStop[] = [
  { t: 0.0, hex: '#070E1F', fogDensity: 0.019, keyIntensity: 1.28, hemiIntensity: 0.62, rimHex: '#2DD4BF' },
  { t: 0.34, hex: '#062433', fogDensity: 0.018, keyIntensity: 1.22, hemiIntensity: 0.58, rimHex: '#38BDF8' },
  { t: 0.68, hex: '#1B1138', fogDensity: 0.019, keyIntensity: 1.18, hemiIntensity: 0.56, rimHex: '#A78BFA' },
  { t: 1.0, hex: '#24162D', fogDensity: 0.018, keyIntensity: 1.25, hemiIntensity: 0.6, rimHex: '#F59E0B' },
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

export function sampleAtmosphere(
  progress: number,
  isDark: boolean,
  customStops?: readonly SkyPaletteStop[],
): SampledAtmosphere {
  const stops =
    customStops && customStops.length >= 2
      ? customStops
      : isDark
        ? OBSERVATORY_DARK_STOPS
        : OBSERVATORY_LIGHT_STOPS;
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
