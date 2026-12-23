'use client';
import { useState } from 'react';
import type { GroundBox } from '../components/camera-poses';
import type { SteelSplitFrame } from './use-steel-split-frame';

/** The place a note at rest names, and its kind: a note of another kind is another note. */
export interface NotePlace {
  readonly key: string;
  readonly kind: string;
  readonly box: GroundBox;
  readonly upM: number;
}

interface Named {
  readonly key: string;
  readonly kind: string;
  readonly frame: SteelSplitFrame | null;
}

/**
 * A note at rest that names a place (legs with no free place, `E02`; a rail the rule
 * asks, `K06`). The opening view frames the whole building, so the camera stays as the note first
 * comes — the step taken in hand, another note put away with ×, a part over it closed — and goes to
 * its place only when it names another place of the kind it named before in this visit: the design
 * changed under it. The frame stays after the note goes, so an older frame never flies the view back;
 * it goes with the step.
 */
export function useNotePlaceFrame(here: boolean, place: NotePlace | null): SteelSplitFrame | null {
  const [named, setNamed] = useState<Named | null>(null);
  if (!here) {
    if (named !== null) setNamed(null);
    return null;
  }
  if (place !== null && place.key !== named?.key) {
    const moved = named?.kind === place.kind;
    const frame = moved ? { ask: {}, box: place.box, upM: place.upM } : (named?.frame ?? null);
    setNamed({ key: place.key, kind: place.kind, frame });
  }
  return named?.frame ?? null;
}
