import {
  lengthHeld,
  PICTURE_SCALE_MAX,
  PICTURE_SCALE_MIN,
  type Roof,
  type RoofEdgeTrust,
  type SetEdgeTrust,
  type StudioDocument,
} from './document';
import type { GroundPoint } from './ground';
import { PICTURE_METRES_PER_UNIT_MAX, PICTURE_METRES_PER_UNIT_MIN } from './own-picture';
import { placesShownOf, shiftsStepped } from './picture-places';
import type { PictureChoice } from './pictures';
import { type EditResult, faultOf, roofAt, withRoof } from './roof-check';
import { SQUARE_EXACT_DEGREES } from './roof-draw';
import { edgeToCentimetre } from './roof-length-centimetre';
import { roofCornersMoved } from './roof-line-follow';
import { roofPlaced } from './roof-move';
import { ridersPastReach, ridersSizedWith } from './roof-riders';
import { between, CORNER_GAP_M, cornerAfter, cornerAngle, edgeLengths } from './roof-shape';

/**
 * A roof edge's true length: the first on a roof traced on the picture sizes
 * the picture and every roof traced on it; any other fixes only its own edge, and never changes a
 * length a person set.
 */

/** A true length may be no shorter than the gap between two corners, and no longer than 999 m. */
export const LENGTH_MIN_M = CORNER_GAP_M;
export const LENGTH_MAX_M = 999;
/** A typed length this far off the traced one asks once before it is used. */
export const LENGTH_ASK_SHARE = 0.25;
/** Two lengths within a millimetre are one: a typed length "holds" within it. */
const HOLD_M = 1e-3;

/**
 * A roof traced on a picture: only its lengths size the picture. A roof typed, or drawn on the bare
 * grid, is in true metres already, and never stretches.
 */
export function onPicture(roof: Roof): boolean {
  return roof.tracedOn !== 'none';
}

/** Every side's length is the plan's own, from the outline the roof was made of. */
export const lengthsOfPlan = (roof: Roof): boolean => roof.edges.every((trust) => trust === 'plan');

/** Whether a roof stretches with picture `on` when a length sizes it: traced there, off the picture. */
const stretches = (roof: Roof, on: PictureChoice): boolean =>
  roof.tracedOn === on && !lengthsOfPlan(roof);

/**
 * Whether a picture keeps an unsized scale and no length of a roof traced on it is typed or
 * measured yet: the next one set on such a roof, but one made of a plan's outline, sizes the picture
 * and every roof traced on it. Only a picture of the company's own while its size is our guess is
 * unsized. The sky
 * picture comes at the map's own scale, true like the scan and the straight-down picture it lines
 * up with: a length set on it sets that edge alone (owner ruling). A drone map's own scale is true
 * too, and a picture once sized stays sized, though the length that sized it is split or deleted.
 */
export function lengthIsFirst(document: StudioDocument, on: PictureChoice): boolean {
  const unsized = on === 'own' && document.ownPicture?.scaleFrom === 'guess';
  return (
    unsized &&
    document.roofs
      .filter((roof) => onPicture(roof) && roof.tracedOn === on)
      // A plan's length came with the plan: it never sized the picture, so it leaves it unsized.
      .every((roof) => roof.edges.every((trust) => trust === 'traced' || trust === 'plan'))
  );
}

/**
 * Whether a length set on this roof now would size its picture: a picture roof, the first, and on
 * the picture it was traced on, showing. The straight-down picture is in true metres; on any other
 * picture the roof stands where that picture has it, so a length there sizes nothing. Nor does one on a
 * roof made of a plan's outline: its sides are the plan's own lengths, never read off the picture.
 */
export function lengthSizesPicture(document: StudioDocument, roofIndex: number): boolean {
  const roof = document.roofs[roofIndex];
  if (roof === undefined || placesShownOf(document) !== roof.tracedOn) return false;
  return !lengthsOfPlan(roof) && onPicture(roof) && lengthIsFirst(document, roof.tracedOn);
}

/** Whether a typed length is far enough off the traced one to ask once before it is used. */
export function lengthAsks(traced: number, typed: number): boolean {
  return traced > 0 && Math.abs(typed / traced - 1) > LENGTH_ASK_SHARE + 1e-9;
}

function scaledAboutPin(point: GroundPoint, k: number): GroundPoint {
  return { east: point.east * k, north: point.north * k };
}

/** Which end of an edge takes a new length: both from the middle, or one end while the other stays. */
const LENGTH_WAYS = [
  { start: -0.5, end: 0.5 },
  { start: 0, end: 1 },
  { start: -1, end: 0 },
] as const;

/**
 * The corners after edge `edge` takes `metres`, one way: each end that moves slides along the edge,
 * and at a square corner the neighbour edge slides with it, so a square corner stays square.
 */
function stretched(
  corners: readonly GroundPoint[],
  edge: number,
  metres: number,
  way: (typeof LENGTH_WAYS)[number],
): GroundPoint[] {
  const count = corners.length;
  const start = corners[edge] as GroundPoint;
  const end = cornerAfter(corners, edge);
  const reach = between(start, end);
  const change = metres - reach;
  const unit = { east: (end.east - start.east) / reach, north: (end.north - start.north) / reach };
  const shift = new Map<number, number>();
  const push = (corner: number, by: number) => {
    if (by === 0) return;
    shift.set(corner, (shift.get(corner) ?? 0) + by);
  };
  const ends = [
    { corner: edge, by: way.start * change, neighbour: (edge - 1 + count) % count },
    { corner: (edge + 1) % count, by: way.end * change, neighbour: (edge + 2) % count },
  ];
  for (const { corner, by, neighbour } of ends) {
    push(corner, by);
    if (by !== 0 && Math.abs(cornerAngle(corners, corner) - 90) <= SQUARE_EXACT_DEGREES) {
      push(neighbour, by);
    }
  }
  return corners.map((corner, i) => {
    const by = shift.get(i) ?? 0;
    return { east: corner.east + unit.east * by, north: corner.north + unit.north * by };
  });
}

/**
 * The picture stretched `k` times about the pin: the sky picture's scale, or a picture of the
 * company's own — its size and its place — now sized by a person. `null` past five times either way.
 */
function pictureSized(
  document: StudioDocument,
  on: PictureChoice,
  k: number,
): StudioDocument | null {
  if (on !== 'own' || document.ownPicture == null) {
    const pictureScale = document.pictureScale * k;
    const inRange = pictureScale >= PICTURE_SCALE_MIN && pictureScale <= PICTURE_SCALE_MAX;
    return inRange ? { ...document, pictureScale } : null;
  }
  const own = document.ownPicture;
  const metresPerUnit = own.metresPerUnit * k;
  if (k < PICTURE_SCALE_MIN || k > PICTURE_SCALE_MAX) return null;
  if (metresPerUnit < PICTURE_METRES_PER_UNIT_MIN || metresPerUnit > PICTURE_METRES_PER_UNIT_MAX)
    return null;
  return {
    ...document,
    ownPicture: { ...own, at: scaledAboutPin(own.at, k), metresPerUnit, scaleFrom: 'person' },
  };
}

/**
 * The first true length: every corner of every roof, and the picture, stretched `k` times about
 * the pin; refused when the picture would stretch past five times or shrink past a fifth.
 */
function firstLengthSet(
  document: StudioDocument,
  roofIndex: number,
  edges: readonly RoofEdgeTrust[],
  set: { readonly edge: number; readonly metres: number; readonly k: number },
): EditResult {
  const { k } = set;
  const on = roofAt(document, roofIndex).tracedOn;
  const sized = pictureSized(document, on, k);
  if (sized === null) return { kind: 'refused', refusal: 'scale_out_of_range' };
  // Only the roofs traced on that picture stretch with it: a typed, a grid or a plan's roof is in
  // true metres.
  const roofs = document.roofs.map((r, i) => {
    const placed = stretches(r, on) ? roofPlaced(r, (corner) => scaledAboutPin(corner, k)) : r;
    if (i !== roofIndex) return placed;
    const corners = edgeToCentimetre(r.corners, placed.corners, set.edge, set.metres);
    // The lines on it follow its corners to the centimetre the length is kept to.
    return { ...roofCornersMoved(placed, corners), edges };
  });
  // A roof stretched about the pin moves on the picture sized alone: on every other opened
  // picture its first corner keeps its place.
  const steps = new Map(
    document.roofs.flatMap((was, i) => {
      const from = was.corners[0];
      const to = roofs[i]?.corners[0];
      if (from === undefined || to === undefined) return [];
      return [[was.id, { east: to.east - from.east, north: to.north - from.north }] as const];
    }),
  );
  // What stands on that picture stretches with it: its ground things, and what is on its roofs.
  const traced = new Set(roofs.filter((roof) => stretches(roof, on)).map((roof) => roof.id));
  const stretched = ridersSizedWith(
    { ...sized, roofs },
    traced,
    (point) => scaledAboutPin(point, k),
    true,
  );
  const scaled =
    sized.shiftBy === undefined
      ? stretched
      : {
          ...stretched,
          shiftBy: shiftsStepped(
            stretched,
            placesShownOf(stretched),
            (roof) => steps.get(roof.id) ?? { east: 0, north: 0 },
            (place) => sized.shiftBy?.[place] !== undefined,
          ),
        };
  // Every roof grows with the picture: each must stay inside the site's reach, and so must what
  // stretched with it.
  for (const roof of roofs) {
    const fault = faultOf(roof.corners);
    if (fault !== null) return { kind: 'refused', refusal: fault };
  }
  if (ridersPastReach(stretched)) return { kind: 'refused', refusal: 'too_far' };
  return { kind: 'done', document: scaled };
}

/**
 * A true length for one edge. The first in a design sizes the picture and every roof on it about the
 * pin. A later one changes only its own edge, from its middle; when that would change a typed or
 * measured length elsewhere, one end stays and the other takes the change; when neither can, it is
 * refused naming the length that blocks.
 */
export function lengthSet(
  document: StudioDocument,
  roofIndex: number,
  edge: number,
  metres: number,
  trust: SetEdgeTrust,
): EditResult {
  if (metres < LENGTH_MIN_M) return { kind: 'refused', refusal: 'too_short' };
  if (metres > LENGTH_MAX_M) return { kind: 'refused', refusal: 'too_long' };
  const roof = roofAt(document, roofIndex);
  const edges = roof.edges.map((t, i) => (i === edge ? trust : t));
  const traced = edgeLengths(roof.corners)[edge] ?? 0;
  if (lengthSizesPicture(document, roofIndex)) {
    return firstLengthSet(document, roofIndex, edges, { edge, metres, k: metres / traced });
  }
  const before = edgeLengths(roof.corners);
  let blocking: number | null = null;
  for (const way of LENGTH_WAYS) {
    const corners = stretched(roof.corners, edge, metres, way);
    const after = edgeLengths(corners);
    const held = roof.edges.findIndex(
      (t, i) =>
        i !== edge && lengthHeld(t) && Math.abs((after[i] ?? 0) - (before[i] ?? 0)) > HOLD_M,
    );
    if (held !== -1) {
      blocking ??= held;
      continue;
    }
    const fault = faultOf(corners);
    if (fault !== null) return { kind: 'refused', refusal: fault };
    const kept = edgeToCentimetre(roof.corners, corners, edge, metres);
    return {
      kind: 'done',
      // The lines on the roof follow the corners the length moved (the pencil plan's 4.3).
      document: withRoof(document, roofIndex, { ...roofCornersMoved(roof, kept), edges }),
    };
  }
  return { kind: 'refused', refusal: 'held_length', edge: blocking ?? edge };
}
