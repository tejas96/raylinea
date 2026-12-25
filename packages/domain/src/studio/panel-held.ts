import type { Roof, StudioDocument } from './document';
import { holdsFor, roofMaterialLike } from './panel-holds';
import { isKnownHold, type KnownHold } from './panel-layout';
import type { PanelRow } from './panels';
import { type RoofFacts, roofMaterialNow, roofShapeNow, roofSloped } from './roof-levels';
import { isRoofFixedLike, materialMounting, materialTakesPanels } from './roof-material';
import type { SteelFloor } from './steel-ground';

/**
 * Whether a roof takes the way its rows are held: its material or its slope may be said after they were
 * laid. The card's offers, the checker's marks, the notes and the Result read this one rule.
 */

/** Whether a roof takes panels at all: the Panels step marks every panel of one that does not. */
export const roofTakesPanels = (roof: Roof, facts: RoofFacts): boolean =>
  materialTakesPanels(roofMaterialNow(roof)) && roofShapeNow(roof, facts) !== 'dome';

/** The ways a roof holds its rows as it is now, an `other` roof read as what a person said it is like. */
export function roofHoldsNow(
  roof: Roof,
  facts: RoofFacts,
  floors: readonly Pick<SteelFloor, 'on' | 'side' | 'like'>[] | undefined,
): readonly KnownHold[] {
  const material = roofMaterialLike(roof, floors);
  const like = roof.material?.fixedLike;
  const mounting = materialMounting(
    material,
    like !== undefined && isRoofFixedLike(like) ? like : null,
  );
  return holdsFor(mounting, roofSloped(roof, facts), material);
}

/** A row held in a way this release knows. */
export type KnownHeldRow = PanelRow & { readonly hold: KnownHold };

/**
 * The rows held in a way their roof does not take. A roof that takes no panels at all is left out, as
 * the Panels step says it; so is a hold a later release wrote.
 */
export function rowsHeldWrong(document: StudioDocument, facts: RoofFacts): readonly KnownHeldRow[] {
  const floors = document.steel?.floors;
  const allowed = new Map(
    document.roofs.map((roof) => [
      roof.id,
      roofTakesPanels(roof, facts) ? roofHoldsNow(roof, facts, floors) : null,
    ]),
  );
  return (document.panels?.rows ?? []).filter((row): row is KnownHeldRow => {
    const holds = allowed.get(row.on) ?? null;
    return holds !== null && isKnownHold(row.hold) && !holds.includes(row.hold);
  });
}
