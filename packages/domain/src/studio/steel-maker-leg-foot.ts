import { MM_PER_M } from '../format/measurement';
import type { LegEnd, SteelBolt, SteelFoot } from './steel';
import { SOIL_START_MM, STUB_START_MM } from './steel-ask-starts';
import { holeMmOf } from './steel-bolt-fit';
import { footReachOf, slabCabled, slabReachMostMm } from './steel-floor-asks';
import { CAST_FEET } from './steel-list-feet';
import {
  dot3,
  flat3,
  plus3,
  type SpotMore,
  type SteelNote,
  type SteelPieces,
  times3,
  UP,
  type V3,
} from './steel-maker';
import {
  inRing,
  type P2,
  type SteelMakerSite,
  type SteelRoofSite,
  toRing,
} from './steel-maker-input';
import { baseHolesOf } from './steel-maker-joint-parts';
import { footPlace, ownLegs, type RunLine, slideOf } from './steel-maker-leg-place';
import type { FrameRun } from './steel-maker-run';

/**
 * What a leg's foot stands on beside the frame's own foot: a raised block through a roof
 * garden's soil, or a cap cast on a column stub. A stub within 0.30 m of a foot is offered as the foot:
 * its line moves along the row and the foot slides along its rafter until it stands on the stub's
 * middle, the cap cast on it; where it cannot, the foot keeps its own beside the stub and a note says
 * so. A foot's anchors stand round its plate; set in a slab, each keeps the anchor maker's distance from
 * the slab's edge and reaches no deeper than the pack's share of the slab, and the worst of each is said.
 */

/** A column stub this near a foot is offered as the foot. */
const STUB_NEAR_M = 0.3;

/** What a person said of a roof's floor: its own, else its first side's. */
const roofFloorOf = (roof: SteelRoofSite | undefined) =>
  roof?.floors.find((one) => one.side === undefined) ?? roof?.floors[0];

/**
 * How deep an anchor may reach into a roof's slab: the pack's share of the thickness a person gave,
 * mm; `null` while none is given. The maker's notes and the checker read this one rule.
 */
export function anchorMostMmOf(roof: SteelRoofSite | undefined, share: number): number | null {
  const slab = roofFloorOf(roof)?.slabMm?.value;
  return slab === undefined ? null : slabReachMostMm(slab, share);
}

/** `slabCabled`, of a roof as the maker reads it. */
export const slabCabledOn = (roof: SteelRoofSite): boolean =>
  slabCabled(roof.material, roofFloorOf(roof));

/**
 * A raised block on a roof garden: it stands on the slab and rises through the soil — its depth as the
 * floor says, else the start — to stand its own height over it, the plate on top in the dry.
 */
export function raisedOver(roof: SteelRoofSite | undefined, foot: SteelFoot): SteelFoot {
  if (foot.kind !== 'raised') return foot;
  const soilMm = roofFloorOf(roof)?.soilMm?.value ?? SOIL_START_MM;
  const [long, wide] = foot.sizeMm;
  return { ...foot, sizeMm: [long, wide, soilMm + (foot.aboveSoilMm ?? 0)] };
}

/**
 * The cap cast on a column stub, which a foot stands on: the stub's sides as the floor says, else the
 * start (ours, confirm), as high as the pack's block, its J-bolts cast in it; the plate is the leg's own.
 */
export function capOn(run: FrameRun, foot: SteelFoot): SteelFoot {
  const floor = roofFloorOf(run.roof);
  const long = floor?.stubLongMm?.value ?? STUB_START_MM;
  const wide = floor?.stubWideMm?.value ?? STUB_START_MM;
  const { highMm, jBolt } = run.cap;
  return { kind: 'cap', sizeMm: [long, wide, highMm], anchorMm: jBolt.long, plateMm: foot.plateMm };
}

type Stub = SteelRoofSite['stubs'][number];

/** A stub's middle, seen from above. */
const middleOf = (ring: readonly P2[]): P2 => [
  ring.reduce((sum, p) => sum + p[0], 0) / Math.max(1, ring.length),
  ring.reduce((sum, p) => sum + p[1], 0) / Math.max(1, ring.length),
];

/** Half the side of the plate a frame's foot stands on. */
const plateHalfOf = (run: FrameRun): number => run.ask.frame.foot.plateMm[0] / MM_PER_M / 2;

/** The column stub a foot's whole plate stands on, by its id: a cap is cast on it. `null`: none. */
export function stubUnder(run: FrameRun, at: V3): string | null {
  const half = plateHalfOf(run);
  for (const stub of run.roof?.stubs ?? [])
    if (inRing(stub.ring, at[0], at[1]) && toRing(stub.ring, at[0], at[1]) >= half - 1e-6)
      return stub.id;
  return null;
}

/** A column stub within reach of a foot: offered as its foot. */
export function stubNear(run: FrameRun, at: V3): Stub | null {
  for (const stub of run.roof?.stubs ?? [])
    if (
      inRing(stub.ring, at[0], at[1]) ||
      toRing(stub.ring, at[0], at[1]) <= run.half + STUB_NEAR_M
    )
      return stub;
  return null;
}

/** Each foot of a line where it stands at `x`, with its place up the tilt. */
export const feetOf = (run: FrameRun, line: RunLine, x = line.x) =>
  ownLegs(run).map((leg) => ({
    ...leg,
    at: footPlace(run, x, leg.s + slideOf(line, leg.end, leg.mid)),
  }));

/** A line with one foot's slide along its rafter set to `slide`; a top leg stays put. */
function slidTo(line: RunLine, end: LegEnd, mid: number, slide: number): RunLine {
  if (end === 'front') return { ...line, front: slide };
  if (end === 'back') return { ...line, back: slide };
  if (end !== 'middle') return line;
  const list = [...line.mid];
  while (list.length <= mid) list.push(0);
  list[mid] = slide;
  return { ...line, mid: list };
}

/**
 * A line moved so one of its feet stands on the middle of a column stub near it: along the row, and
 * that foot slid along its rafter, its leg kept between the rafter's ends (a tent's top leg does not
 * slide). `null` where no stub is near, or the foot's whole plate cannot stand on it.
 */
export function onStubAt(run: FrameRun, line: RunLine): RunLine | null {
  const along = flat3(run.table.a);
  const up = flat3(run.table.u);
  const [aa, uu] = [dot3(along, along), dot3(up, up)];
  if (aa < 1e-9 || uu < 1e-9) return null;
  for (const foot of feetOf(run, line)) {
    const stub = stubNear(run, foot.at);
    if (stub === null) continue;
    const [e, n] = middleOf(stub.ring);
    const off: V3 = [e - foot.at[0], n - foot.at[1], 0];
    const x = line.x + dot3(off, along) / aa;
    const slid = foot.end === 'top' ? 0 : dot3(off, up) / uu;
    const slide = slideOf(line, foot.end, foot.mid) + slid;
    const s = foot.s + slide;
    if (s < run.sR0 || s > run.sR1) return null;
    const moved = { ...slidTo(line, foot.end, foot.mid, slide), x };
    return stubUnder(run, footPlace(run, x, s)) === stub.id ? moved : null;
  }
  return null;
}

/** What a foot's anchors in a slab are checked by: the roof, how the joints are made, the slab's rules. */
export interface AnchorCheck {
  readonly roof: SteelRoofSite | undefined;
  readonly joints: SteelMakerSite['joints'];
  /** A bolt reaches at most this share of the slab; an anchor keeps this far from its edge, mm. */
  readonly depthShare: number;
  readonly edgeMm: number;
  readonly notes: SteelNote[];
}

/** A note said once a table, its worst figure kept: the deepest anchor and the deepest bar, the nearest the edge. */
function worstNote(
  notes: SteelNote[],
  note: Extract<SteelNote, { kind: 'anchor_deep' | 'anchor_edge' }>,
) {
  const reach = 'of' in note ? note.of : null;
  const at = notes.findIndex(
    (one) => one.kind === note.kind && (one.kind !== 'anchor_deep' || one.of === reach),
  );
  const was = notes[at];
  if (was === undefined) notes.push(note);
  else if (was.kind === 'anchor_deep' && note.kind === 'anchor_deep' && note.mm > was.mm)
    notes[at] = note;
  else if (was.kind === 'anchor_edge' && note.kind === 'anchor_edge' && note.mm < was.mm)
    notes[at] = note;
}

/**
 * A foot against the slab it goes into: its anchors, or a tied block's bars, deeper than the slab's share;
 * a bolted foot's anchors nearer the slab's edge than the rule.
 */
function slabSays(check: AnchorCheck, foot: SteelFoot, holes: readonly V3[]) {
  const { roof } = check;
  const reach = footReachOf(foot);
  if (reach === null || roof === undefined) return;
  const mostMm = anchorMostMmOf(roof, check.depthShare);
  if (mostMm !== null && reach.mm > mostMm)
    worstNote(check.notes, { kind: 'anchor_deep', ...reach, mostMm });
  if (foot.kind !== 'bolt') return;
  const nearMm = Math.min(...holes.map((p) => toRing(roof.ring, p[0], p[1]) * MM_PER_M));
  if (nearMm < check.edgeMm)
    worstNote(check.notes, { kind: 'anchor_edge', mm: Math.round(nearMm), leastMm: check.edgeMm });
}

/**
 * The anchors of a foot round its plate (`baseHolesOf`), its first side along `along`: J-bolts cast
 * in a block or a cap stand in the pack's cast hole, an anchor set in the slab in its own hole; each
 * keeps the cut edge's distance. Set in a slab, they are checked against it (`slabSays`).
 */
export function footAnchors(
  pieces: SteelPieces,
  place: { readonly at: V3; readonly along: V3; readonly across: V3 },
  foot: SteelFoot,
  anchor: SteelBolt,
  more: SpotMore<'anchor'>,
  check: AnchorCheck,
) {
  const holeMm = CAST_FEET.includes(foot.kind) ? check.joints.castBolt.holeMm : holeMmOf(anchor);
  const holes = baseHolesOf(foot.plateMm, anchor.n, holeMm, check.joints).map(([a, b]) =>
    plus3(place.at, plus3(times3(place.along, a / MM_PER_M), times3(place.across, b / MM_PER_M))),
  );
  for (const at of holes) pieces.spot('anchor', at, UP, place.along, more);
  slabSays(check, foot, holes);
}
