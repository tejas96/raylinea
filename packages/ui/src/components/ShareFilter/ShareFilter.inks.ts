import { colors, type ThemeColor } from '../../primitives/Color/colors';
import type { ShareFilterItem } from './ShareFilter.types';

/**
 * The inks for a share: each part's hue as its mark, so light and dark both hold their contrast.
 */
export const HUE_INK: Readonly<Record<ShareFilterItem['hue'], ThemeColor>> = {
  teal: colors['hue-teal'],
  ocean: colors['hue-ocean'],
  warning: colors['warning-text'],
  success: colors.success,
  danger: colors.danger,
};
