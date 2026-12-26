import { type SaveDocument, saveDocumentSchema, uuidSchema } from '@raylinea/contracts';
import type { StepInHand } from '@raylinea/domain';
import { z } from 'zod';

/**
 * Where the platform holds one text for each person until they are back: the page may be loaded anew
 * between a login that was lost and the next sign-in. Another person who signs in meanwhile neither reads
 * it nor loses it.
 */
export interface KeptFor {
  /** Whether it is held now: a device may refuse storage, or have no room left. */
  keep(who: string, text: string): boolean;
  read(who: string): string | null;
  drop(who: string): void;
}

/** What the device holds for one opening of the studio. */
export interface StudioHeld {
  /** Where a change waits for its person after a lost login. */
  readonly keeper: KeptFor;
  /** The step a person last left this design in for its Site details, and opens it on again; `null`: none is held. */
  readonly leftAt: StepInHand | null;
}

/** The save that did not go, and the design it was for. */
export interface KeptChange {
  /** `null`: it could not be held whole, or this release cannot read it. */
  readonly save: SaveDocument | null;
}

const keptChangeSchema = z.object({ designId: uuidSchema, save: z.unknown() });

/**
 * What one opening of a design holds on the device while its login is in doubt. `whoNow`: whose change it is;
 * `null` once they left by *Sign out*, and then nothing stays.
 */
export function changeHolder(keeper: KeptFor, designId: string, whoNow: () => string | null) {
  /** Whose text this opening holds, and what stood there before it: a change nobody answered yet. */
  let held: { readonly who: string; readonly before: string | null } | null = null;
  const release = () => {
    if (held === null) return;
    const { who, before } = held;
    held = null;
    if (before === null) keeper.drop(who);
    else keeper.keep(who, before);
  };
  const hold = (save: SaveDocument) => {
    const who = whoNow();
    if (who === null) {
      release();
      return;
    }
    held ??= { who, before: keeper.read(who) };
    // With no room for the whole design, the person is still told that a change did not go.
    if (keeper.keep(who, JSON.stringify({ designId, save }))) return;
    keeper.keep(who, JSON.stringify({ designId, save: null }));
  };
  /** The change offered was answered. Where a newer one stands over it now, the newer one stays. */
  const answered = (who: string) => {
    if (held?.who === who) held = { who, before: null };
    else keeper.drop(who);
  };
  return { hold, release, answered };
}

export type ChangeHolder = ReturnType<typeof changeHolder>;

/** The change held for this design. Another design's stays held; a text that names no design is none. */
export function keptChangeOf(text: string | null, designId: string): KeptChange | null {
  if (text === null) return null;
  try {
    const kept = keptChangeSchema.safeParse(JSON.parse(text));
    if (!kept.success || kept.data.designId !== designId) return null;
    return { save: saveDocumentSchema.safeParse(kept.data.save).data ?? null };
  } catch {
    return null;
  }
}
