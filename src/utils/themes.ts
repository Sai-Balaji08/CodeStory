import type { SkyPaletteStop } from './workspaceTheme3D';

export type ThemePresetId =
  | 'aurora-light'
  | 'solar-light'
  | 'glacier-light'
  | 'obsidian-dark'
  | 'ember-dark'
  | 'abyss-dark';

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  mode: 'light' | 'dark';
  tagline: string;
  swatchHex: string;
  accentHex: string;
  accentSecondaryHex: string;
  appBgHex: string;
  progressBarGradient: string;
  skyStops: readonly SkyPaletteStop[];
  ribbonColors: readonly [string, string, string, string];
  archColors: readonly [string, string];
}

export const THEME_STORAGE_KEY = 'storycode_theme_preset_v1';

export const THEME_PRESETS: readonly ThemePreset[] = [
  {
    id: 'aurora-light',
    name: 'Aurora Sky',
    mode: 'light',
    tagline: 'Morning sky, lavender & seafoam',
    swatchHex: '#38BDF8',
    accentHex: '#059669',
    accentSecondaryHex: '#6366F1',
    appBgHex: '#E8F2FC',
    progressBarGradient: 'from-indigo-500 via-teal-400 to-rose-400',
    skyStops: [
      { t: 0.0, hex: '#DCEEFF', fogDensity: 0.017, keyIntensity: 1.6, hemiIntensity: 1.1, rimHex: '#6366F1' },
      { t: 0.34, hex: '#E2D9FA', fogDensity: 0.017, keyIntensity: 1.52, hemiIntensity: 1.05, rimHex: '#14B8A6' },
      { t: 0.68, hex: '#C5EFE6', fogDensity: 0.016, keyIntensity: 1.48, hemiIntensity: 1.02, rimHex: '#0EA5E9' },
      { t: 1.0, hex: '#FADCD5', fogDensity: 0.018, keyIntensity: 1.55, hemiIntensity: 1.0, rimHex: '#F59E0B' },
    ],
    ribbonColors: ['#2DD4BF', '#818CF8', '#38BDF8', '#F472B6'],
    archColors: ['#6366F1', '#2DD4BF'],
  },
  {
    id: 'solar-light',
    name: 'Solar Parchment',
    mode: 'light',
    tagline: 'Warm sunlit cream, amber & sage',
    swatchHex: '#F59E0B',
    accentHex: '#D97706',
    accentSecondaryHex: '#059669',
    appBgHex: '#FAF3E7',
    progressBarGradient: 'from-amber-500 via-orange-400 to-emerald-500',
    skyStops: [
      { t: 0.0, hex: '#FFF2DC', fogDensity: 0.017, keyIntensity: 1.62, hemiIntensity: 1.08, rimHex: '#F59E0B' },
      { t: 0.34, hex: '#FCE3C8', fogDensity: 0.017, keyIntensity: 1.56, hemiIntensity: 1.04, rimHex: '#EA580C' },
      { t: 0.68, hex: '#E4F0DF', fogDensity: 0.016, keyIntensity: 1.5, hemiIntensity: 1.02, rimHex: '#10B981' },
      { t: 1.0, hex: '#F9D8CF', fogDensity: 0.018, keyIntensity: 1.54, hemiIntensity: 1.0, rimHex: '#E11D48' },
    ],
    ribbonColors: ['#FBBF24', '#FB923C', '#34D399', '#F43F5E'],
    archColors: ['#D97706', '#10B981'],
  },
  {
    id: 'glacier-light',
    name: 'Glacier Mint',
    mode: 'light',
    tagline: 'Frost cyan, eucalyptus & lilac',
    swatchHex: '#06B6D4',
    accentHex: '#0891B2',
    accentSecondaryHex: '#8B5CF6',
    appBgHex: '#E5F7FA',
    progressBarGradient: 'from-cyan-500 via-emerald-400 to-violet-500',
    skyStops: [
      { t: 0.0, hex: '#DFF6FC', fogDensity: 0.016, keyIntensity: 1.62, hemiIntensity: 1.12, rimHex: '#06B6D4' },
      { t: 0.34, hex: '#D2F2EB', fogDensity: 0.016, keyIntensity: 1.54, hemiIntensity: 1.06, rimHex: '#10B981' },
      { t: 0.68, hex: '#E0E7FA', fogDensity: 0.017, keyIntensity: 1.5, hemiIntensity: 1.04, rimHex: '#8B5CF6' },
      { t: 1.0, hex: '#EAF0F9', fogDensity: 0.017, keyIntensity: 1.56, hemiIntensity: 1.06, rimHex: '#38BDF8' },
    ],
    ribbonColors: ['#22D3EE', '#34D399', '#A78BFA', '#60A5FA'],
    archColors: ['#06B6D4', '#8B5CF6'],
  },
  {
    id: 'obsidian-dark',
    name: 'Obsidian Aurora',
    mode: 'dark',
    tagline: 'Deep indigo, cosmic teal & amethyst',
    swatchHex: '#6366F1',
    accentHex: '#10B981',
    accentSecondaryHex: '#818CF8',
    appBgHex: '#070E1F',
    progressBarGradient: 'from-indigo-400 via-teal-400 to-rose-400',
    skyStops: [
      { t: 0.0, hex: '#070E1F', fogDensity: 0.019, keyIntensity: 1.28, hemiIntensity: 0.62, rimHex: '#2DD4BF' },
      { t: 0.34, hex: '#062433', fogDensity: 0.018, keyIntensity: 1.22, hemiIntensity: 0.58, rimHex: '#38BDF8' },
      { t: 0.68, hex: '#1B1138', fogDensity: 0.019, keyIntensity: 1.18, hemiIntensity: 0.56, rimHex: '#A78BFA' },
      { t: 1.0, hex: '#24162D', fogDensity: 0.018, keyIntensity: 1.25, hemiIntensity: 0.6, rimHex: '#F59E0B' },
    ],
    ribbonColors: ['#2DD4BF', '#818CF8', '#38BDF8', '#F472B6'],
    archColors: ['#6366F1', '#2DD4BF'],
  },
  {
    id: 'ember-dark',
    name: 'Cyber Ember',
    mode: 'dark',
    tagline: 'Volcanic slate, crimson & molten gold',
    swatchHex: '#F43F5E',
    accentHex: '#F59E0B',
    accentSecondaryHex: '#FB7185',
    appBgHex: '#150B12',
    progressBarGradient: 'from-rose-500 via-amber-400 to-fuchsia-500',
    skyStops: [
      { t: 0.0, hex: '#170B12', fogDensity: 0.019, keyIntensity: 1.3, hemiIntensity: 0.6, rimHex: '#F43F5E' },
      { t: 0.34, hex: '#26101B', fogDensity: 0.019, keyIntensity: 1.25, hemiIntensity: 0.58, rimHex: '#F59E0B' },
      { t: 0.68, hex: '#1F1124', fogDensity: 0.019, keyIntensity: 1.2, hemiIntensity: 0.56, rimHex: '#FB7185' },
      { t: 1.0, hex: '#28170F', fogDensity: 0.018, keyIntensity: 1.28, hemiIntensity: 0.62, rimHex: '#FBBF24' },
    ],
    ribbonColors: ['#FB7185', '#F59E0B', '#E879F9', '#F97316'],
    archColors: ['#F43F5E', '#F59E0B'],
  },
  {
    id: 'abyss-dark',
    name: 'Ocean Abyss',
    mode: 'dark',
    tagline: 'Bioluminescent emerald & sapphire',
    swatchHex: '#10B981',
    accentHex: '#14B8A6',
    accentSecondaryHex: '#38BDF8',
    appBgHex: '#041317',
    progressBarGradient: 'from-emerald-400 via-cyan-400 to-blue-500',
    skyStops: [
      { t: 0.0, hex: '#041318', fogDensity: 0.019, keyIntensity: 1.26, hemiIntensity: 0.62, rimHex: '#10B981' },
      { t: 0.34, hex: '#052229', fogDensity: 0.018, keyIntensity: 1.22, hemiIntensity: 0.6, rimHex: '#22D3EE' },
      { t: 0.68, hex: '#071B33', fogDensity: 0.019, keyIntensity: 1.2, hemiIntensity: 0.58, rimHex: '#38BDF8' },
      { t: 1.0, hex: '#072421', fogDensity: 0.018, keyIntensity: 1.24, hemiIntensity: 0.6, rimHex: '#34D399' },
    ],
    ribbonColors: ['#10B981', '#22D3EE', '#38BDF8', '#2DD4BF'],
    archColors: ['#10B981', '#22D3EE'],
  },
];

export function getThemePreset(id: ThemePresetId): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === id) ?? THEME_PRESETS[0];
}

export function getDefaultPresetForMode(mode: 'light' | 'dark'): ThemePresetId {
  return mode === 'dark' ? 'obsidian-dark' : 'aurora-light';
}

export function loadThemePreset(): ThemePresetId {
  if (typeof window === 'undefined' || !window.localStorage) return 'aurora-light';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw && THEME_PRESETS.some((p) => p.id === raw)) {
      return raw as ThemePresetId;
    }
  } catch {
    // Ignore storage read restrictions
  }
  return 'aurora-light';
}

export function saveThemePreset(id: ThemePresetId): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // Ignore storage write restrictions
  }
}
