import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects-edit';
import { thingGround } from './panel-room-blocks';
import { rodFootOf } from './rod-stand';
import { type BoxThing, boxThingsOf } from './wiring-things';

/** What a person placed or the wiring needs, standing on a roof or on the ground. */
export interface Stood {
  readonly id: string;
  readonly as:
    | { readonly is: 'object' }
    /** A lightning arrestor put up with the panels' safety; `nth`: `null` for the only one. */
    | { readonly is: 'rod'; readonly nth: number | null }
    | { readonly is: 'box'; readonly thing: BoxThing['thing'] };
  /** The roof it stands on, by id; `null` on the ground, as the studio has it where that roof is gone. */
  readonly on: string | null;
  readonly highM: number;
  readonly ring: readonly GroundPoint[];
}

export function stoodOf(document: StudioDocument): readonly Stood[] {
  const rods = document.panels?.safety.rods ?? [];
  const all: readonly Stood[] = [
    ...objectsOf(document).map(
      (object): Stood => ({
        ...{ id: object.id, as: { is: 'object' }, on: object.on ?? null },
        ...{ highM: object.height.metres, ring: thingGround(object, 0) },
      }),
    ),
    ...rods.map(
      ({ id, on, at, height }, i): Stood => ({
        ...{ id, as: { is: 'rod', nth: rods.length === 1 ? null : i + 1 }, on },
        ...{ highM: height.metres, ring: rodFootOf(at) },
      }),
    ),
    ...boxThingsOf(document).map(
      ({ id, thing, on, body }): Stood => ({
        ...{ id, as: { is: 'box', thing }, on },
        ...{ highM: body.height.metres, ring: thingGround(body, 0) },
      }),
    ),
  ];
  const there = new Set(document.roofs.map(({ id }) => id));
  return all.map((stood) =>
    stood.on === null || there.has(stood.on) ? stood : { ...stood, on: null },
  );
}
