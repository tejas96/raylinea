import type { Roof, StudioDocument } from './document';
import { roofKindOf } from './roof-kind';
import { holeOpensThrough, type RoofFacts } from './roof-levels';
import { pointInside } from './roof-shape';
import type { SiteObject } from './site-objects';

/**
 * A thing seated where it lands: on the roof whose outline holds it — its first roof when that still
 * does — else on the ground, so it never floats past a roof's edge. In a hole it stands on the floor
 * there; in one open right through its roof, on what that roof stands on.
 */
export function objectReseated(
  document: StudioDocument,
  object: SiteObject,
  facts: RoofFacts,
): SiteObject {
  const holds = (roof: Roof) => pointInside(object.at, roof.corners);
  const opened = new Set(
    document.roofs
      .filter((roof) => holds(roof) && roofKindOf(roof) === 'hole')
      .filter((hole) => holeOpensThrough(document, hole, facts))
      .map((hole) => hole.partOf),
  );
  const bears = (roof: Roof) => roofKindOf(roof) !== 'hole' && !opened.has(roof.id) && holds(roof);
  const first = document.roofs.find((roof) => roof.id === object.on);
  if (first !== undefined && bears(first)) return object;
  const under = [...document.roofs].reverse().find(bears);
  const { on: _was, ...rest } = object;
  return under === undefined ? rest : { ...rest, on: under.id };
}
