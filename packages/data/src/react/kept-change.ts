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
  /** The step the page's address asks for; `null`: it names none. */
  readonly asked: string | null;
}

/** The save that did not go, and the design it was for. */
export interface KeptChange {
  /** `null`: it could not be held whole, or this release cannot read it. */
  readonly save: SaveDocument | null;
}

/** One text for a person: a change of one design, and beside it the word that something typed in a design did not go. */
const keptTextSchema = z.object({
  designId: uuidSchema,
  save: z.unknown(),
  told: uuidSchema.optional(),
});
type KeptText = z.infer<typeof keptTextSchema>;

function keptTextOf(text: string | null): KeptText | null {
  if (text === null) return null;
  try {
    return keptTextSchema.safeParse(JSON.parse(text)).data ?? null;
  } catch {
    return null;
  }
}

/** The text once a person answered what it holds of a design; `null`: it holds nothing more. */
function answeredIn(text: string | null, designId: string): string | null {
  const kept = keptTextOf(text);
  if (kept === null) return null;
  const { told, ...change } = kept;
  if (change.designId !== designId) return JSON.stringify(told === designId ? change : kept);
  return told === undefined || told === designId
    ? null
    : JSON.stringify({ designId: told, save: null });
}

/**
 * What one opening of a design holds on the device while its login is in doubt. `whoNow`: whose change it is;
 * `null` once they left by *Sign out*, and then nothing stays.
 */
export function changeHolder(keeper: KeptFor, designId: string, whoNow: () => string | null) {
  /** Whose text this opening holds, and what stood there before it: a change nobody answered yet. */
  let held: { readonly who: string; readonly before: string | null } | null = null;
  /** Only a word is held: that something typed beside the design did not go. */
  let told = false;
  const release = () => {
    told = false;
    if (held === null) return;
    const { who, before } = held;
    held = null;
    if (before === null) keeper.drop(who);
    else keeper.keep(who, before);
  };
  const hold = (save: SaveDocument | null) => {
    told = false;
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
  /**
   * A rate is not made again from here, but its person is told of it. A change of the design held already says
   * more, and one that waits for its answer stays, with the word beside it.
   */
  const tell = () => {
    if (held !== null) return;
    const who = whoNow();
    const before = who === null ? null : keeper.read(who);
    const kept = keptTextOf(before);
    if (who === null || kept === null) {
      hold(null);
    } else {
      held = { who, before };
      keeper.keep(who, JSON.stringify({ ...kept, told: designId }));
    }
    told = held !== null;
  };
  const untell = () => {
    if (told) release();
  };
  /** The change offered was answered. Where a newer one stands over it now, the newer one stays. */
  const answered = (who: string) => {
    if (held?.who === who) {
      held = { who, before: answeredIn(held.before, designId) };
      return;
    }
    const left = answeredIn(keeper.read(who), designId);
    if (left === null) keeper.drop(who);
    else keeper.keep(who, left);
  };
  return { hold, release, tell, untell, answered };
}

export type ChangeHolder = ReturnType<typeof changeHolder>;

/** The change held for this design. Another design's stays held; a text that names no design is none. */
export function keptChangeOf(text: string | null, designId: string): KeptChange | null {
  const kept = keptTextOf(text);
  if (kept?.designId === designId)
    return { save: saveDocumentSchema.safeParse(kept.save).data ?? null };
  return kept?.told === designId ? { save: null } : null;
}
