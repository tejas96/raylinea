'use client';
import type { PanelPicker, PanelsMoves } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button } from '@raylinea/ui';

/** What each part of the panel picker reads (`StudioPanelPicker.tsx`). */
export interface PickerFacts {
  readonly picker: PanelPicker;
  readonly moves: PanelsMoves;
  readonly words: StudioCanvasWords['panel'];
  /** A phone-width screen: the short words, and a search that opens in the head's place. */
  readonly phone: boolean;
  readonly units: MeasurementSystem;
}

/** Over the foot's buttons: why the picked panel cannot be used yet. */
export function PickerUnsized({ picker, words }: PickerFacts) {
  if (picker.picked === null || picker.picked.sized) return null;
  return (
    <p className="hg-panel-unsized" role="status">
      {words.needsSize}
    </p>
  );
}

/** *Use this panel*: it rests until a panel is picked and its size is known, and says why. */
export function PickerUse({ picker, moves, words, phone }: PickerFacts) {
  const { picked } = picker;
  const unsized = picked !== null && !picked.sized;
  return (
    <Button
      variant="primary"
      size="md"
      disabled={picked === null || unsized}
      {...(unsized ? { disabledReason: words.needsSize } : {})}
      onClick={moves.usePanel}
    >
      {words.use(phone)}
    </Button>
  );
}
