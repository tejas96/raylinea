'use client';
import type { StudioScreen, WalksLine, WalksSeen } from '@raylinea/data/react';
import { useNotePlaceFrame } from './use-note-place-frame';
import type { SteelSplitFrame } from './use-steel-split-frame';

/**
 * The walkways' rail line at rest: the camera goes to the walkways it names only
 * when, standing, it names others of its kind — never as it first comes, so the opening view stays on
 * the whole building and × on a note before it flies nowhere (`useNotePlaceFrame`). A view of the person's own
 * only slides.
 */
export function useWalkLineFrame(studio: StudioScreen): SteelSplitFrame | null {
  const seen = walkLineSeen(studio);
  const kind = studio.steel.walks.line?.kind ?? null;
  const roof =
    seen === null ? -1 : (studio.document?.roofs.findIndex((one) => one.id === seen.on) ?? -1);
  const place =
    seen === null || kind === null
      ? null
      : {
          key: `${kind}:${seen.on}:${seen.box.west}:${seen.box.east}:${seen.box.south}:${seen.box.north}`,
          kind,
          box: seen.box,
          upM: studio.scene.levels[roof]?.topM ?? 0,
        };
  return useNotePlaceFrame(studio.step === 'structure', place);
}

/** Where the walkways a rail line names lie; `null` for no line, or the legs' line, which names none. */
const namedOf = (line: WalksLine | null): WalksSeen | null =>
  line === null || line.kind === 'legs' ? null : line.seen;

/** Where the walkways the rail line names lie, while the line stands in sight; `null`: none. */
export function walkLineSeen({ step, steel }: StudioScreen): WalksSeen | null {
  const free = step === 'structure' && !steel.footOpen && steel.foot === null;
  return free ? namedOf(steel.walks.line) : null;
}
