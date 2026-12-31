import type { StudioDocument } from './document';
import type { LegEnd, PartId, SteelHand, SteelSize, TentSide } from './steel';
import { handWithLines } from './steel-edit-lines';
import { type LineAt, steelHandsChanged } from './steel-edit-rows';
import { namesEnd } from './steel-leg-places';

/**
 * A beam over a thing a leg cannot stand on, changed by hand: put in, sized, moved a line
 * along or taken away, on its own side of a tent. One Undo step each.
 */

/**
 * *Put a beam over it*: the two legs beside a leg that has no free place carry a beam
 * from one to the other over the thing. The row's lines are written down first, so the beam stays on
 * its legs whatever the row does later. The same design where there is nothing to do (the row gone, no
 * line on a side, that beam there already); `null` only past the row's lines or ids.
 */
export function steelBeamPut(
  document: StudioDocument,
  at: LineAt & { readonly end: LegEnd },
  size: SteelSize,
): StudioDocument | null {
  const over = { end: at.end, ...(at.end === 'middle' && { mid: at.mid }) };
  let full = false;
  const next = steelHandsChanged(
    document,
    [at.row],
    (hand) => {
      const written = handWithLines(hand, hand.was, at.lines);
      full = written === null && at.lines.length > 0;
      const ids = written?.lines.map((one) => one.id) ?? [];
      const from: PartId | undefined = ids[at.line - 1];
      const to: PartId | undefined = ids[at.line + 1];
      if (written === null || from === undefined || to === undefined) return null;
      const beams = written.beams ?? [];
      if (beams.some((beam) => sameBeam(beam, { from, to, ...over }))) return null;
      return { ...written, beams: [...beams, { from, to, ...over, size }] };
    },
    at.side,
  );
  return full ? null : next;
}

/** A hand's beam, by its two lines and the leg it carries: its end, and a middle one's number. */
export type BeamOf = Pick<
  NonNullable<SteelHand['beams']>[number],
  'from' | 'to' | 'end' | 'mid'
> & {
  /** The side of a tent it lies on; a plain row reads none. */
  readonly side: TentSide;
};

const sameBeam = (saved: Omit<BeamOf, 'side'>, at: Omit<BeamOf, 'side'>) =>
  saved.from === at.from &&
  saved.to === at.to &&
  namesEnd(saved.end, at.end) &&
  (saved.mid ?? 0) === (at.mid ?? 0);

/** The design with a row's beam changed: `null` takes it away; the same document where it is gone. */
function beamChanged(
  document: StudioDocument,
  row: string,
  beam: BeamOf,
  change: (one: NonNullable<SteelHand['beams']>[number], hand: SteelHand) => SteelHand['beams'],
) {
  return steelHandsChanged(
    document,
    [row],
    (hand) => {
      const one = hand.beams?.find((each) => sameBeam(each, beam));
      if (one === undefined) return null;
      const beams = change(one, hand) ?? [];
      const { beams: _old, ...rest } = hand;
      return beams.length === 0 ? rest : { ...rest, beams };
    },
    beam.side,
  );
}

/** *Delete* on a beam: the leg it stood for comes back, and the thing under it is marked again. */
export const steelBeamDropped = (document: StudioDocument, row: string, beam: BeamOf) =>
  beamChanged(document, row, beam, (one, hand) => hand.beams?.filter((each) => each !== one));

/** *Shape* on a beam: its section, a person's. */
export const steelBeamSized = (
  document: StudioDocument,
  row: string,
  beam: BeamOf,
  size: SteelSize,
) =>
  beamChanged(document, row, beam, (one, hand) =>
    hand.beams?.map((each) => (each === one ? { ...each, size } : each)),
  );

/** *Shape* on a beam, *This row*: every beam of the row takes the section, a person's. */
export const steelBeamsSized = (document: StudioDocument, row: string, size: SteelSize) =>
  steelHandsChanged(
    document,
    [row],
    (hand) =>
      hand.beams === undefined || hand.beams.length === 0
        ? null
        : { ...hand, beams: hand.beams.map((each) => ({ ...each, size })) },
    null,
  );

/** *Move* on a beam: one line along the row each way, as long as both its lines are there. */
export const steelBeamMoved = (document: StudioDocument, row: string, beam: BeamOf, by: 1 | -1) =>
  beamChanged(document, row, beam, (one, hand) => {
    const ids = hand.lines?.map((line) => line.id) ?? [];
    const [from, to] = [ids.indexOf(one.from) + by, ids.indexOf(one.to) + by];
    const [a, b] = [ids[from], ids[to]];
    if (a === undefined || b === undefined || ids.indexOf(one.from) < 0) return hand.beams;
    return hand.beams?.map((each) => (each === one ? { ...each, from: a, to: b } : each));
  });
