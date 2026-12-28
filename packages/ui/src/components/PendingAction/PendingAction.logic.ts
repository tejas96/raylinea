import type { ReactNode } from 'react';
import type { ShellGlyphSize } from '../AppShell/AppShell.types';
import { nearestGlyphSize } from '../AppShell/ShellGlyph.logic';
import type { PendingActionProps } from './PendingAction.types';

/** What one pending line shows, and at what size — `null` when it has no words to say. */
export interface PendingLine {
  returned: boolean;
  /** The act's name while waiting, the reason once it was returned. */
  words: ReactNode;
  /** The type floor is 12px. */
  fontSize: number;
  glyphSize: ShellGlyphSize;
  /** The rail sits on the words' first line. */
  railOffset: number;
  /** The slow note is said only while waiting. */
  showsSlowNote: boolean;
  /** A returned act offers its retry or its dismissal when it has either. */
  offersActs: boolean;
}

export function pendingLine({
  label,
  state = 'waiting',
  reason,
  slowNote,
  onRetry,
  retryLabel,
  onDismiss,
  size = 12,
}: PendingActionProps): PendingLine | null {
  const returned = state === 'returned';
  const words = returned ? reason : label;
  if (words === undefined || words === null || words === false || words === '') {
    return null;
  }
  const retrying = onRetry !== undefined && retryLabel !== undefined;
  const fontSize = Math.max(12, size);
  return {
    returned,
    words,
    fontSize,
    glyphSize: nearestGlyphSize(fontSize + 1),
    railOffset: Math.round(fontSize * 0.62),
    showsSlowNote: !returned && slowNote !== undefined,
    offersActs: returned && (retrying || onDismiss !== undefined),
  };
}
