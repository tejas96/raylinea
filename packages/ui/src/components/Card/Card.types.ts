import type { ReactNode } from 'react';
import type { ThemeColor } from '../../primitives/Color/colors';

export interface IconCircleProps {
  children?: ReactNode;
  /** semantic or brand colour; the circle fills a soft tint of it over the ground that holds it */
  color?: ThemeColor;
  size?: number;
}
