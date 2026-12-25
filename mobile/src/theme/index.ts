import { colors } from './colors';
import { typography } from './typography';
import { shadows } from './shadows';
import { spacing, borderRadius, layout } from './spacing';

export { colors, typography, spacing, borderRadius, layout, shadows };

export const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  layout,
  shadows,
};

export type Theme = typeof theme;
