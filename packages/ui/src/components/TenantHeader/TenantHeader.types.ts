import type { ReactNode } from 'react';

export interface TenantMarkProps {
  /**
   * The tenant's logo: a URL string, or a ready node. Without one, or where the picture does not load, the
   * monogram renders.
   */
  logo?: string | ReactNode;
  /**
   * The tenant's name. Also the monogram source, and — when the mark stands alone — the accessible
   * name of its logo or monogram: the mark IS the identity, so it is named by the name alone.
   */
  name: string;
  /** Mark height in px. 32 in a top bar, 40–48 on a page. */
  size?: number;
  /** Set false for the mark alone — a phone bar that already carries a screen title. */
  showName?: boolean;
  /** In a square, also where the name beside it is drawn by somebody else. */
  isSquare?: boolean;
  /** One line of micro text under the name — a plan, a city, a reference. */
  meta?: string;
  radius?: number;
}
