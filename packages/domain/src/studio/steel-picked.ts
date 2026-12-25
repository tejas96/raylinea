import type { PanelMarketFacts } from '../format/panel-facts';
import { sameContent } from '../format/same-content';
import type { SteelMarketFacts } from '../format/steel-facts';
import type { StudioDocument } from './document';
import { lowOf } from './panel-holds';
import { PANEL_HOLDS } from './panel-layout';
import { rowHeldOn, rowLowSet } from './panel-row-edit';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import {
  laidOf,
  STEEL_FRAMES_MAX,
  STEEL_MAKER,
  STEEL_SPAN_M,
  type SteelCable,
  type SteelFrame,
  type SteelInRoof,
  type SteelRow,
  type StudioSteel,
  steelFrameIdOf,
} from './steel';
import { byEngineerRelaid } from './steel-by-engineer';
import { type CardLine, rowFrameOf, rowHoldOnFrame } from './steel-card';
import { toMm } from './steel-edit';
import { steelGroundUnder } from './steel-look';
import {
  CARD_FRAMES,
  type CardFrame,
  heightBandOf,
  LEG_FRAMES,
  type LegFrame,
  type RoofFrame,
  readyFrameOf,
  type SteelGround,
} from './steel-ready';
import { frameLowM, roofFrameOf } from './steel-ready-roofs';
import { tableLeadsOf } from './steel-tables';

/**
 * The steel a yes on the card writes: each line's rows on its picked frame,
 * one frame for each kind, hold and height band, every number copied in from the market's facts. A
 * cable frame and an in-roof kit come with the maker the company typed; block feet start tied into the
 * slab where a cyclone passed near or the code's wind is high.
 */

/** A line and the frame picked on it. */
export interface CardPick {
  readonly line: CardLine;
  readonly ready: CardFrame;
}

/** What a pick reads besides the market's facts. */
export interface PickKits {
  readonly cable: SteelCable | null;
  readonly inRoof: SteelInRoof | null;
  /** Block feet start tied into the slab. */
  readonly tied: boolean;
  /**
   * The legs apart at most a person set on the card that changes the steel, metres, by panel row id: each
   * row of the roof it was set on; a row with none, its frame's own start.
   */
  readonly spans?: ReadonlyMap<string, number>;
}

/** A frame on legs at the spacing a person set on the card; as it came with none. */
function spaced(frame: SteelFrame | null, spanM: number | null): SteelFrame | null {
  if (frame === null || spanM === null) return frame;
  const metres = toMm(Math.min(STEEL_SPAN_M.max, Math.max(STEEL_SPAN_M.min, spanM)));
  return { ...frame, spanM: { metres, setBy: 'person' } };
}

/** A frame that stands on legs: the legs apart at most set on its roof's line of the card change it. */
export const frameOnLegs = (ready: CardFrame): ready is LegFrame | 'weights' =>
  ready === 'weights' || (LEG_FRAMES as readonly string[]).includes(ready);

/**
 * Half an inch: a slider in feet steps by the inch and never lands on a Now in metres, so a spacing this
 * near where the steel stands is where it stands.
 */
const NOW_NEAR_M = 0.0127;

/**
 * The legs apart at most the card that changes the steel holds after a slide: `null` (each frame's own,
 * the steel as it is) where it lands on *Now*.
 */
export const cardSpanOf = (metres: number | null, now: number): number | null =>
  metres === null || Math.abs(metres - now) < NOW_NEAR_M ? null : metres;

/**
 * Two steels the yes would write alike: each row on a frame of the same make, with the same hand, and the
 * same floors, walkways and land. A frame's id and a row's sum of its panels (`laid`) do not count: a
 * steel made again numbers its frames in the order it meets the rows.
 */
export function steelSame(a: StudioSteel, b: StudioSteel): boolean {
  if (a === b) return true;
  const { frames: framesA, rows: rowsA, ...restA } = a;
  const { frames: framesB, rows: rowsB, ...restB } = b;
  if (rowsA.length !== rowsB.length || !sameContent(restA, restB)) return false;
  const make = (frame: SteelFrame) => ({ ...frame, id: null });
  const alike = new Map<string, Set<string>>();
  for (const one of framesA) {
    const twins = framesB.filter((other) => sameContent(make(one), make(other)));
    alike.set(one.id, new Set(twins.map((other) => other.id)));
  }
  const byRow = new Map(rowsB.map((row) => [row.row, row]));
  return rowsA.every((row) => {
    const other = byRow.get(row.row);
    return (
      other !== undefined &&
      alike.get(row.frame)?.has(other.frame) === true &&
      sameContent(row.hand, other.hand)
    );
  });
}

/**
 * One frame of a kind for rows of one hold and height; `null` where the pack or the maker lacks a part.
 * `ground`: what the rows' feet stand on; a slab nothing is drilled into takes plain blocks, never tied.
 * `span`: the legs apart at most set on their roof's line of the card, `null` with none.
 */
function frameMade(
  ready: CardFrame,
  row: PanelRow,
  facts: SteelMarketFacts,
  id: SteelFrame['id'],
  kits: PickKits & { readonly ground: SteelGround; readonly span: number | null },
): SteelFrame | null {
  if (frameOnLegs(ready)) {
    const band = ready === 'weights' ? 0 : heightBandOf(facts, row.low.metres);
    const made = readyFrameOf(ready, facts, row.hold, band, id, kits.ground);
    const frame = spaced(made, kits.span);
    const ties = kits.tied && kits.ground !== 'undrilled';
    if (frame === null || !ties || frame.foot.kind !== 'block') return frame;
    return { ...frame, foot: { ...frame.foot, kind: 'tied', bars: facts.foot.tiedBars } };
  }
  // A cable frame or an in-roof kit is a maker's system: with none typed there is nothing to lay out.
  if (ready === 'cable' && kits.cable === null) return null;
  if (ready === 'in_roof' && kits.inRoof === null) return null;
  return roofFrameOf(ready satisfies RoofFrame, facts, id, {
    ...(kits.cable === null ? {} : { cable: kits.cable }),
    ...(kits.inRoof === null ? {} : { inRoof: kits.inRoof }),
    lowM: row.low.metres,
    ground: kits.ground,
  });
}

/**
 * The key rows share a frame by: its kind, the hold, the height band a frame on legs reads, what its feet
 * stand on, and the legs apart at most set on its roof's line, so two roofs set apart never share one.
 */
function keyOf(
  ready: CardFrame,
  row: PanelRow,
  facts: SteelMarketFacts,
  at: { readonly ground: SteelGround; readonly span: number | null },
): string {
  const band = frameOnLegs(ready) || ready === 'pergola' ? heightBandOf(facts, row.low.metres) : 0;
  return `${ready}|${row.hold}|${band}|${at.ground}|${at.span ?? ''}`;
}

/** A steel past the frames a design keeps: how many it needs, and the most (`STEEL_FRAMES_MAX`). */
export interface SteelFramesPast {
  readonly needs: number;
  readonly most: number;
}

/**
 * A steel past the frames a design keeps; `null` within them, or with no steel. The card refuses such a
 * pick in words, and a save refuses it (`steelReadable`).
 */
export const steelFramesPast = (steel: StudioSteel | null): SteelFramesPast | null =>
  steel !== null && steel.frames.length > STEEL_FRAMES_MAX
    ? { needs: steel.frames.length, most: STEEL_FRAMES_MAX }
    : null;

/**
 * The steel the picks would write: each picked line's rows on its frame, in step with its panels; what
 * a person said of the floors, walkways and land stays, and so does each row's own hand. Over steel that
 * stands, a row in `kept` stays as it stands — its own frame (on legs at the spacing set on its own roof's
 * line, where one is), its hand, its sum, or no steel where it had none. A row's frame reads only its own
 * line's spacing, so a pick or a spacing on one roof never changes another. Every row keeps a frame: one
 * that needs more than a design keeps holds them all (`steelFramesPast`), never a roof left with none.
 * `null` where no row takes a frame.
 */
export function steelPickedOf(
  document: StudioDocument,
  facts: SteelMarketFacts,
  picks: readonly CardPick[],
  kits: PickKits,
  kept: ReadonlySet<string> = new Set(),
): StudioSteel | null {
  const { rows, kinds } = panelsOf(document);
  const byId = new Map(rows.map((row) => [row.id, row]));
  const standing = new Map((document.steel?.rows ?? []).map((row) => [row.row, row]));
  const grounds = new Map(
    document.roofs.map((roof) => [roof.id, steelGroundUnder(document, roof)]),
  );
  const frames: SteelFrame[] = [];
  const made = new Map<string, SteelFrame | null>();
  /**
   * The frame a row stands on here, under the next id — past what a design keeps too, so no roof's rows
   * lose theirs to another roof's split frame (`steelFramesPast`); `null` past the last id there is.
   */
  const frameAdded = (key: string, make: (id: SteelFrame['id']) => SteelFrame | null) => {
    const had = made.get(key);
    if (had !== undefined) return had;
    const id = steelFrameIdOf(frames.length + 1);
    const frame = id === null ? null : make(id);
    if (frame !== null) frames.push(frame);
    made.set(key, frame);
    return frame;
  };
  /** The legs apart at most set on a row's roof's line of the card; `null` with none. */
  const spanOf = (row: string): number | null => kits.spans?.get(row) ?? null;
  /** A row's frame of a kind: made once a kind, hold, band, ground and spacing. */
  const frameFor = (kind: CardFrame, row: PanelRow): SteelFrame | null => {
    const at = { ground: grounds.get(row.on) ?? 'any', span: spanOf(row.id) };
    return frameAdded(keyOf(kind, row, facts, at), (id) =>
      frameMade(kind, row, facts, id, { ...kits, ...at }),
    );
  };
  const standingFrames = new Map((document.steel?.frames ?? []).map((frame) => [frame.id, frame]));
  /**
   * A kept row as it stands, its own frame carried over once for each spacing its rows are set to — on
   * legs, at the spacing set on its roof's line, every part of it kept — and none where it had no steel.
   */
  const keptRow = (id: string): SteelRow[] => {
    const own = standing.get(id);
    const was = own === undefined ? undefined : standingFrames.get(own.frame);
    if (own === undefined || was === undefined) return [];
    const kind = CARD_FRAMES.find((each) => each === was.ready);
    const span = kind !== undefined && frameOnLegs(kind) ? spanOf(id) : null;
    const frame = frameAdded(`kept|${was.id}|${span ?? ''}`, (next) =>
      spaced({ ...was, id: next }, span),
    );
    return frame === null ? [] : [{ ...own, frame: frame.id }];
  };
  const reached = new Set<string>();
  const picked = new Set(picks.flatMap(({ line }) => line.rows));
  // A row joined to another in one table stands on that one's frame: none is made for it alone.
  const leadOf = tableLeadsOf(
    rows.filter((row) => picked.has(row.id)),
    kinds,
  );
  const frameOn = ({ line, ready }: CardPick, row: PanelRow): SteelFrame | null => {
    const lead = leadOf.get(row.id);
    const by = lead !== undefined && line.rows.includes(lead) ? (byId.get(lead) ?? row) : row;
    const kind = rowFrameOf(line, ready, by);
    return kind === null ? null : frameFor(kind, by);
  };
  const steelRows = picks.flatMap((pick) =>
    pick.line.rows.flatMap((id): SteelRow[] => {
      reached.add(id);
      if (kept.has(id)) return keptRow(id);
      const row = byId.get(id);
      const frame = row === undefined ? null : frameOn(pick, row);
      if (row === undefined || frame === null) return [];
      const panel = kinds.find((each) => each.id === row.kind)?.spec;
      const hand = standing.get(row.id)?.hand;
      return [{ row: row.id, frame: frame.id, laid: laidOf(row, panel), ...(hand && { hand }) }];
    }),
  );
  // A kept row on a line with no frame to pick still stands as it is.
  for (const id of kept) if (!reached.has(id)) steelRows.push(...keptRow(id));
  if (steelRows.length === 0) return null;
  return {
    ...(document.steel ?? { floors: [], walks: [] }),
    maker: STEEL_MAKER,
    frames,
    rows: steelRows,
  };
}

/**
 * The design's panel rows as a steel holds them: a row whose hold its roof does not take is held as its
 * frame is offered (`rowHeldOn`); a row on a rail-less bracket or in an in-roof kit takes the low edge its
 * frame asks, and a row that leaves them for a framed frame gets its hold's own back (`rowLowSet`). What
 * the yes writes, and what the maker is asked a steel of the card with, so its figures are the yes's; the
 * same design where no row changes.
 */
export function steelRowsHeld(
  document: StudioDocument,
  steel: StudioSteel,
  panelFacts: PanelMarketFacts,
  lines: readonly CardLine[],
): StudioDocument {
  const panels = panelsOf(document);
  const frameOf = new Map(steel.frames.map((frame) => [frame.id, frame]));
  const was = new Map((document.steel?.frames ?? []).map((frame) => [frame.id, frame]));
  const wasOn = new Map((document.steel?.rows ?? []).map((row) => [row.row, row.frame]));
  const onFrame = new Map(steel.rows.map((row) => [row.row, frameOf.get(row.frame)]));
  const strayOn = new Map(lines.flatMap((line) => line.strays.map((id) => [id, line] as const)));
  const rows = panels.rows.map((given) => {
    const frame = onFrame.get(given.id);
    if (frame === undefined) return given;
    const line = strayOn.get(given.id);
    const row =
      line === undefined ? given : rowHeldOn(given, rowHoldOnFrame(line, frame.ready, given));
    const low = frameLowM(frame);
    if (low !== null) return rowLowSet(row, low);
    const before = wasOn.get(row.id);
    const old = before === undefined ? undefined : was.get(before);
    const hold = PANEL_HOLDS.find((each) => each === row.hold);
    if (old === undefined || frameLowM(old) === null || hold === undefined) return row;
    return rowLowSet(row, lowOf(hold, panelFacts));
  });
  if (rows.every((row, at) => row === panels.rows[at])) return document;
  return { ...document, panels: { ...panels, rows } };
}

/**
 * The design with the chosen steel, in one change: its rows as the steel holds them (`steelRowsHeld`),
 * each row's sum taken again after it. Rows held as they were stay the very same rows: the yes changed
 * the steel alone.
 */
export function steelPickUsed(
  document: StudioDocument,
  steel: StudioSteel,
  panelFacts: PanelMarketFacts,
  lines: readonly CardLine[],
): StudioDocument {
  const panels = panelsOf(document);
  const held = steelRowsHeld(document, steel, panelFacts, lines);
  const { rows } = panelsOf(held);
  const kinds = new Map(panels.kinds.map((kind) => [kind.id, kind.spec]));
  const byId = new Map(rows.map((row) => [row.id, row]));
  const relaid = steel.rows.map((own) => {
    const row = byId.get(own.row);
    return row === undefined ? own : { ...own, laid: laidOf(row, kinds.get(row.kind)) };
  });
  // A row the yes held another way keeps its mark: the yes moved nothing a person sees.
  const byEngineer = byEngineerRelaid(steel.byEngineer, panels.rows, rows, kinds);
  return {
    ...document,
    ...(held === document ? {} : { panels: { ...panels, rows } }),
    steel: { ...steel, rows: relaid, ...(byEngineer === undefined ? {} : { byEngineer }) },
  };
}
