import type { WalksScreen } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { Ref } from 'react';

/** What every walkway sheet and bar at the foot reads. */
export interface WalksFacts {
  readonly walks: WalksScreen;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
  readonly units: MeasurementSystem;
  readonly footRef: Ref<HTMLElement> | null;
  readonly undo: () => void;
  readonly canUndo: boolean;
}
