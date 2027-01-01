import type { ReactNode } from 'react';

/**
 * A row that opens a record: its mark, its name, a line under the name, and what stands at its end.
 * The whole row is the press, so it holds no other control.
 */
export interface ListRowProps {
  /** A `ShellGlyph`, drawn on its tile. */
  icon: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** A mark, never a control: a chevron, a badge. */
  trailing?: ReactNode;
  onClick: () => void;
}
