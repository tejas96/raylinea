import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { roofCurvesOf } from './roof-curves';
import { cutInto, facesHeightAt, facesWithout } from './roof-cuts';
import type { BuiltFace } from './roof-faces';
import { carvedOutOf, roofKindOf, standsOn } from './roof-kind';
import { farApart, shapeOf, shapesArea, shared } from './roof-polygons';
import { sidesWith } from './roof-round';
import type { RoofLevel, SceneFace, SceneWall } from './roof-scene';
import type { RoofsWorked } from './roof-worked';

/**
 * The sloped roofs of the 3D model: each one's faces above its low edge, cut
 * round its holes; a dormer cut into the roof it sits on, where the two meet in a valley; and the
 * walls that stand in a roof — under a gable end, against a step, a sawtooth's glass.
 */

/** A dormer's ridge stands this far below the ridge of the roof it sits on, in metres. */
export const DORMER_UNDER_RIDGE_M = 0.3;
/** Heights this close are one, in metres. */
const SAME_M = 1e-3;

export interface SlopedTop {
  readonly faces: readonly SceneFace[];
  /**
   * The faces as they stand cut — less holes, separate parts, dormers and roofs that meet them —
   * their heights counted from the low edge: what the walls rise to meet.
   */
  readonly cut: readonly BuiltFace[];
  readonly walls: readonly SceneWall[];
  /** How far the roof's low edge stands above the level it is counted from: a dormer's lift. */
  readonly liftM: number;
  /** The roof's low edge above the ground: what its faces' heights are counted from. */
  readonly eaveM: number;
}

/** The walls under a face's gable ends and against a step: from the roof's low edge up to the face. */
function wallsUnder(index: number, eaveM: number, faces: readonly BuiltFace[]): SceneWall[] {
  return faces.flatMap((face) =>
    face.edges.flatMap((kind, i): SceneWall[] => {
      const from = face.corners[i];
      const to = face.corners[(i + 1) % face.corners.length];
      const stands = kind === 'gable_end' || kind === 'wall';
      if (!stands || from === undefined || to === undefined) return [];
      if (from.up < SAME_M && to.up < SAME_M) return [];
      return [
        {
          roof: index,
          kind: 'end',
          from,
          to,
          footM: eaveM,
          fromTopM: eaveM + from.up,
          toTopM: eaveM + to.up,
        },
      ];
    }),
  );
}

/**
 * How far a dormer's low edge stands above its roof's: so its ridge is 0.3 m under the main ridge,
 * and never so low that the roof under it would cover it — on a shallow roof it stands on the
 * highest point of the roof under its outline.
 */
function dormerLift(
  main: readonly BuiltFace[],
  mainTopM: number,
  ownTopM: number,
  outline: readonly GroundPoint[],
): number {
  const under = Math.max(0, ...outline.map((corner) => facesHeightAt(main, corner) ?? 0));
  return Math.max(mainTopM - ownTopM - DORMER_UNDER_RIDGE_M, under);
}

/**
 * Two sloped roofs whose outlines overlap, neither a dormer — a porch gable run into the house
 * roof: the lower is cut into the higher where they meet. Each pair once, the one whose
 * ridge stands higher first.
 */
function meetingSlopes(
  document: StudioDocument,
  worked: RoofsWorked,
  levels: readonly RoofLevel[],
): [higher: number, lower: number][] {
  const ridge = (index: number) => (levels[index]?.topM ?? 0) + (worked.built[index]?.topM ?? 0);
  const sloped = document.roofs.flatMap((roof, index) =>
    worked.built[index] == null || roofKindOf(roof) === 'dormer' ? [] : [index],
  );
  const pairs: [number, number][] = [];
  sloped.forEach((a, i) => {
    for (const b of sloped.slice(i + 1)) {
      const one = (document.roofs[a] as Roof).corners;
      const other = (document.roofs[b] as Roof).corners;
      // A roof standing on another, or part of it, stands over it: it cuts nothing out of it.
      if (farApart(one, other) || goesWith(document, a, b) || goesWith(document, b, a)) continue;
      if (shapesArea(shared([shapeOf(one)], [shapeOf(other)]) ?? []) < OVERLAP_M2) continue;
      pairs.push(ridge(a) >= ridge(b) ? [a, b] : [b, a]);
    }
  });
  return pairs;
}

/**
 * Roof `b` stands on roof `a` or is part of it, at any depth: its links — what it stands on, what
 * it is part of — followed up until `a` is reached.
 */
function goesWith(document: StudioDocument, a: number, b: number): boolean {
  const target = document.roofs[a]?.id;
  const byId = new Map(document.roofs.map((roof) => [roof.id, roof]));
  const seen = new Set<string>();
  const next: Roof[] = [document.roofs[b] as Roof];
  for (let roof = next.pop(); roof !== undefined; roof = next.pop()) {
    for (const id of [roof.on, roof.partOf]) {
      if (id == null || seen.has(id)) continue;
      if (id === target) return true;
      seen.add(id);
      const linked = byId.get(id);
      if (linked !== undefined) next.push(linked);
    }
  }
  return false;
}

/** Two outlines that share less ground than this, in square metres, only touch. */
const OVERLAP_M2 = 0.01;

/** Each sloped roof's faces as they show, above its own low edge, and each dormer's lift. */
function facesShown(document: StudioDocument, worked: RoofsWorked, levels: readonly RoofLevel[]) {
  const faces = worked.built.map((built) => built?.faces ?? null);
  const lifts = document.roofs.map(() => 0);
  document.roofs.forEach((roof, index) => {
    const built = worked.built[index];
    if (built == null || roofKindOf(roof) === 'dormer') return;
    // A hole, and a separate part, is cut out of the faces it lies in.
    let main = carvedOutOf(document, roof).reduce<readonly BuiltFace[]>(
      (left, part) => facesWithout(left, part.corners),
      built.faces,
    );
    document.roofs.forEach((other, dormer) => {
      const own = worked.built[dormer];
      if (roofKindOf(other) !== 'dormer' || standsOn(document, other) !== index || own == null) {
        return;
      }
      const liftM = dormerLift(built.faces, built.topM, own.topM, other.corners);
      const cut = cutInto(main, own.faces, liftM);
      main = cut.higher;
      faces[dormer] = cut.lower;
      lifts[dormer] = liftM;
    });
    faces[index] = main;
  });
  for (const [higher, lower] of meetingSlopes(document, worked, levels)) {
    const high = faces[higher];
    const low = faces[lower];
    if (high == null || low == null) continue;
    const liftM = (levels[lower]?.topM ?? 0) - (levels[higher]?.topM ?? 0);
    const cut = cutInto(high, low, liftM);
    faces[higher] = cut.higher;
    faces[lower] = cut.lower;
  }
  return { faces, lifts };
}

/** The shapes whose faces each rise from one side of the roof. */
const SIDED_SHAPES: readonly string[] = ['gable', 'hip', 'mansard', 'gambrel'];

/**
 * Which round side a face of a roof stands on, by the side it rises from; `null` for a face of no
 * round side, and for a roof whose faces stand on no side of it (drawn by hand, or flat).
 */
function roundFacesOf(roof: Roof, built: string): (side: number, upper: boolean) => number | null {
  // A dome is one smooth face all round.
  if (built === 'dome') return () => 0;
  const curves = roofCurvesOf(roof);
  // Only a roof whose every side raises its own faces: a strip roof's faces all name one side.
  if (curves.length === 0 || !SIDED_SHAPES.includes(built)) return () => null;
  // A mansard's lower and upper faces on one side break sharply: each slope is its own smooth face.
  return (side, upper) => {
    const at = curves.findIndex((curve) => sidesWith(roof, curve.from).includes(side));
    return at < 0 ? null : at * 2 + (upper ? 1 : 0);
  };
}

/** Every sloped roof's top, in the order of the design's roofs; `null` for a flat roof and a hole. */
export function slopedTops(
  document: StudioDocument,
  worked: RoofsWorked,
  levels: readonly RoofLevel[],
): readonly (SlopedTop | null)[] {
  const { faces, lifts } = facesShown(document, worked, levels);
  return document.roofs.map((_, index): SlopedTop | null => {
    const shown = faces[index];
    const built = worked.built[index];
    if (shown == null || built == null) return null;
    const liftM = lifts[index] ?? 0;
    // A dormer's low edge is counted from the roof it sits on, never from a height of its own.
    const level = levels[index] ?? { footM: 0, topM: 0 };
    const dormer = roofKindOf(document.roofs[index] as Roof) === 'dormer';
    const eaveM = (dormer ? level.footM : level.topM) + liftM;
    const lifted = <P extends { readonly up: number }>(corner: P) => ({
      ...corner,
      up: eaveM + corner.up,
    });
    // Where a strip roof's profile steps up — a sawtooth's teeth, a monitor's raised middle — it
    // stands in glass.
    const strips = built.walls.map(
      (wall): SceneWall => ({
        roof: index,
        kind: 'glass',
        from: wall.from,
        to: wall.to,
        footM: eaveM + wall.lowM,
        fromTopM: eaveM + wall.highM,
        toTopM: eaveM + wall.highM,
      }),
    );
    // The thin faces a round side's sides raise read as one smooth face.
    const roundOf = roundFacesOf(document.roofs[index] as Roof, built.built);
    return {
      faces: shown.map((face) => {
        const round = roundOf(face.side, face.upper);
        return {
          roof: index,
          corners: face.corners.map(lifted),
          holes: (face.holes ?? []).map((hole) => hole.map(lifted)),
          edges: face.edges,
          ...(round === null ? {} : { round }),
        };
      }),
      cut: shown,
      eaveM,
      walls: [...wallsUnder(index, eaveM, shown), ...strips],
      liftM,
    };
  });
}
