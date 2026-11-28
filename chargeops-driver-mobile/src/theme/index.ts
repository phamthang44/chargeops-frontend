/**
 * Theme barrel export.
 * Usage: import { colors, spacing, radius, typography } from '@/theme';
 */
export {
  colors,
  lightColors,
  darkColors,
  classicLightColors,
  classicDarkColors,
  balancedLightColors,
  balancedDarkColors,
  getThemeColors,
} from './colors';
export type { Colors, PalettePreset } from './colors';

export { spacing, radius } from './spacing';
export type { Spacing, Radius } from './spacing';

export {
  typography,
  fontSizes,
  fontWeights,
  lineHeights,
} from './typography';
export type { FontSizes, FontWeights } from './typography';

export { elevation } from './elevation';
