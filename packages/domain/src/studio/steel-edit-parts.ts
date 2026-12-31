import type { StudioDocument } from './document';
import { rowHeldOn } from './panel-row-edit';
import type { PanelHold } from './panels';
import { panelsOf } from './panels-edit';
import {
  type LegEnd,
  type PartId,
  rafterLongOf,
  STEEL_PURLINS_MAX,
  type SteelBolt,
  type SteelFoot,
  type SteelHand,
  type SteelJoint,
  type SteelOnLine,
  type TentSide,
} from './steel';
import { steelRelaid, toMm } from './steel-edit';
import { handWithLines, idsFrom } from './steel-edit-lines';
import { handWithPurlins, purlinBesideOf, purlinLandsAt } from './steel-edit-purlins';
import { frameOfRow, type LineAt, steelFramesChanged, steelHandsChanged } from './steel-edit-rows';
import { legSideOf } from './steel-hand-side';
import { namesEnd } from './steel-leg-places';
import type { PanelReach } from './steel-panel-line';

/**
 * A part of a row's steel changed by hand: a joint's
 * bolt, a leg's foot, a purlin's place, where a long bar joins, a beam over a thing. The first change
 * of a part on a line writes all the row's lines down, each with an id it keeps; *This row* names no
 * line; *All rows* changes every frame and leaves each row's own change as it is. One Undo step each.
 */

/** Where a change of a part goes: the part tapped, these rows, or every frame. */
export type PartTo = { readonly at: LineAt } | { readonly rows: readonly string[] } | 'all';

/** Where a bolt goes: as a part, or to one side of a tent for a joint its whole side shares. */
export type BoltTo = PartTo | { readonly rows: readonly string[]; readonly side: TentSide };

/** A place on a line as a hand names it. */
const placeOf = (id: PartId, end: LegEnd | null, mid: number): SteelOnLine => ({
  line: id,
  ...(end === null ? {} : { end }),
  ...(end === 'middle' ? { mid } : {}),
});

const samePlace = (saved: SteelOnLine, place: SteelOnLine): boolean =>
  saved.line === place.line &&
  namesEnd(saved.end, place.end) &&
  (saved.mid ?? 0) === (place.mid ?? 0);

/**
 * The design with the hand of a part's row changed at its place: the same design where there is no such
 * line (no lines, a line past them); `null` past the row's lines or ids.
 */
function atPlace(
  document: StudioDocument,
  at: LineAt,
  change: (hand: SteelHand, place: SteelOnLine) => SteelHand,
): StudioDocument | null {
  let refused = false;
  const next = steelHandsChanged(
    document,
    [at.row],
    (hand) => {
      const written = handWithLines(hand, hand.was, at.lines);
      if (written === null) {
        refused = at.lines.length > 0;
        return null;
      }
      const id = written.lines?.[at.line]?.id;
      if (id === undefined) return null;
      return change(written, placeOf(id, at.end, at.mid));
    },
    legSideOf(at),
  );
  return refused ? null : next;
}

const sameBolt = (a: SteelBolt, b: SteelBolt) =>
  a.d === b.d &&
  a.long === b.long &&
  rafterLongOf(a) === rafterLongOf(b) &&
  a.n === b.n &&
  a.finish === b.finish &&
  a.torqueNm === b.torqueNm;

/**
 * A joint's bolt: at this joint, the joints of its kind in these rows (a joint of its
 * own there gives way), or every frame's.
 */
export function steelBoltSet(
  document: StudioDocument,
  to: BoltTo,
  joint: SteelJoint,
  bolt: SteelBolt,
): StudioDocument | null {
  if (to === 'all')
    return steelFramesChanged(document, (frame) =>
      sameBolt(frame.bolts[joint], bolt)
        ? frame
        : { ...frame, bolts: { ...frame.bolts, [joint]: bolt } },
    );
  if ('rows' in to)
    return steelHandsChanged(
      document,
      to.rows,
      (hand) => {
        const others = (hand.bolts ?? []).filter((one) => one.joint !== joint);
        return { ...hand, bolts: [...others, { joint, bolt }] };
      },
      'side' in to ? to.side : null,
    );
  return atPlace(document, to.at, (hand, place) => {
    const others = (hand.bolts ?? []).filter(
      (one) => one.joint !== joint || !samePlace(one, place),
    );
    return { ...hand, bolts: [...others, { joint, ...place, bolt }] };
  });
}

/** The feet a hold stands on: blocks and bolts trade places, any other hold keeps its own. */
const SWAPPED: readonly PanelHold[] = ['blocks', 'bolted'];

/** These rows held as their feet say, each row's sum taken again in the same change. */
function rowsHeld(document: StudioDocument, rows: readonly string[], hold: PanelHold | null) {
  if (hold === null || !SWAPPED.includes(hold)) return document;
  const panels = panelsOf(document);
  const wanted = new Set(rows);
  const next = panels.rows.map((row) =>
    wanted.has(row.id) && SWAPPED.includes(row.hold) ? rowHeldOn(row, hold) : row,
  );
  if (next.every((row, i) => row === panels.rows[i])) return document;
  return steelRelaid({ ...document, panels: { ...panels, rows: next } }, rows);
}

/** The feet that stand on a slab's floor: what *All rows* changes. */
export const STEEL_SLAB_FEET = ['block', 'tied', 'bolt'] as const;
const SLAB_FEET: readonly string[] = STEEL_SLAB_FEET;

/**
 * What a leg stands on: this foot alone (its row keeps its hold); these rows, which the
 * hold follows (`rowHeldOn`); or every frame on a slab, and every row on them.
 */
export function steelFootSet(
  document: StudioDocument,
  to: PartTo,
  foot: SteelFoot,
  hold: PanelHold | null,
): StudioDocument | null {
  if (to === 'all') {
    const framed = steelFramesChanged(document, (frame) =>
      SLAB_FEET.includes(frame.foot.kind) ? { ...frame, foot } : frame,
    );
    const frameOf = frameOfRow(framed);
    const rows = (framed.steel?.rows ?? []).flatMap((own) => {
      const kind = frameOf(own.row)?.foot.kind;
      return kind !== undefined && SLAB_FEET.includes(kind) ? [own.row] : [];
    });
    return rowsHeld(framed, rows, hold);
  }
  if ('rows' in to) {
    // The row's feet, every one: a foot of its own there gives way.
    const footed = steelHandsChanged(
      document,
      to.rows,
      (hand) => ({ ...hand, feet: [{ foot }] }),
      null,
    );
    return rowsHeld(footed, to.rows, hold);
  }
  return atPlace(document, to.at, (hand, place) => {
    const others = (hand.feet ?? []).filter((one) => !samePlace(one, place));
    return { ...hand, feet: [...others, { ...place, foot }] };
  });
}

/** A table's purlins, metres up from its low edge, as they stand: a hand's, else the frame's (`purlinPlacesOf`). */
export interface PurlinsAt {
  readonly row: string;
  readonly places: readonly number[];
  /** The lines of panels they may hold (`panelLinesOf`). */
  readonly lines: readonly PanelReach[];
  /** The side of a tent they lie on; a plain row reads none. */
  readonly side: TentSide;
}

/** The design with a row's purlins as `change` leaves them, written down first; `null` past the ids. */
function purlinsChanged(
  document: StudioDocument,
  at: PurlinsAt,
  change: (
    purlins: readonly { readonly id: PartId; readonly at: number }[],
    hand: SteelHand,
  ) => SteelHand | 'full' | null,
): StudioDocument | null {
  let refused = false;
  const next = steelHandsChanged(
    document,
    [at.row],
    (hand) => {
      const written = handWithPurlins(hand, at.places);
      if (written === null) {
        refused = true;
        return null;
      }
      const sorted = [...(written.purlins ?? [])].sort((p, q) => p.at - q.at);
      const changed = change(sorted, written);
      // Past the ids a row holds: refused, so the person hears the design is full.
      if (changed === 'full') refused = true;
      return changed === 'full' ? null : changed;
    },
    at.side,
  );
  return refused ? null : next;
}

/** A purlin pulled up or down the panels, to `toM` from the low edge, or as near as it may (`purlinLandsAt`). */
export const steelPurlinMoved = (
  document: StudioDocument,
  at: PurlinsAt,
  index: number,
  toM: number,
) =>
  purlinsChanged(document, at, (purlins, hand) => {
    const one = purlins[index];
    if (one === undefined) return null;
    const places = purlins.map((each) => each.at);
    const to = purlinLandsAt(at.lines, places, index, toM);
    if (one.at === to) return null;
    return {
      ...hand,
      purlins: purlins.map((each) => (each === one ? { ...each, at: to } : each)),
    };
  });

/** *Add one*: a purlin beside this one, under the same panels (`purlinBesideOf`). */
export const steelPurlinAdded = (document: StudioDocument, at: PurlinsAt, index: number) =>
  purlinsChanged(document, at, (purlins, hand) => {
    const one = purlins[index];
    if (one === undefined) return null;
    const id = idsFrom(hand)();
    if (id === null || purlins.length >= STEEL_PURLINS_MAX) return 'full';
    const places = purlins.map((each) => each.at);
    const place = purlinBesideOf(at.lines, places, one.at);
    return { ...hand, last: id, purlins: [...purlins, { id, at: toMm(place) }] };
  });

/** A purlin taken out; the bar's joins go with it. The maker names a tier left with one. */
export const steelPurlinDropped = (document: StudioDocument, at: PurlinsAt, index: number) =>
  purlinsChanged(document, at, (purlins, hand) => {
    const one = purlins[index];
    if (one === undefined || purlins.length < 2) return null;
    const joins = hand.joins?.filter((join) => join.purlin !== one.id);
    const { joins: _old, ...rest } = hand;
    return {
      ...rest,
      purlins: purlins.filter((each) => each !== one),
      ...(joins !== undefined && joins.length > 0 && { joins }),
    };
  });

/**
 * Where one long bar joins: the purlin's joins as they stand, one moved or taken out; the
 * purlins are written down first, since a join names its purlin.
 */
export const steelJoinsSet = (
  document: StudioDocument,
  at: PurlinsAt,
  purlin: number,
  joins: readonly number[],
) =>
  purlinsChanged(document, at, (purlins, hand) => {
    const one = purlins[purlin];
    if (one === undefined) return null;
    const others = (hand.joins ?? []).filter((join) => join.purlin !== one.id);
    const own = [...new Set(joins.map(toMm))].map((x) => ({ purlin: one.id, at: x }));
    return { ...hand, joins: [...others, ...own] };
  });
