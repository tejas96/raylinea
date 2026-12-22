import type { StudioDocument } from './document';
import { roofMaterialLike } from './panel-holds';
import { type KnownHold, PANEL_HOLDS } from './panel-layout';
import { filledCells } from './panel-rows';
import { kwOfPanels } from './panel-size';
import type { PanelHold, PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import type { RoofMaterial } from './roof-material';
import type { SteelFloor, SteelReady } from './steel';
import type { CardFrame } from './steel-ready';
import {
  type ReadyAsk,
  type ReadyNone,
  type ReadyOff,
  type ReadyOffer,
  type ReadyRoofFacts,
  type ReadyWord,
  readyFramesFor,
} from './steel-ready-roofs';

/**
 * The Structure step's card, roof by roof (`T-M05-005`): the roofs of one kind make one
 * line, each line its own frames from `readyFramesFor`, one of them picked, and one yes for all. A
 * roof that holds no steel has its own line, and the yes is for the others.
 */

/** A frame on a line: what each of its roofs and holds offers of it, made one. */
export interface CardOffer {
  readonly ready: CardFrame;
  /** The holds of the line's rows that take it; a row of another hold takes its own hold's first. */
  readonly holds: readonly KnownHold[];
  /** The first question a roof of the line must answer before it, and that roof's id. */
  readonly ask: ReadyAsk | null;
  readonly askOn: string | null;
  readonly says: readonly ReadyWord[];
  /** Why it stands grey: every roof and hold of the line refuses it. */
  readonly off: ReadyOff | null;
}

/** A line of the card by name: its first roof's id, made here alone, so no other id passes for a line. */
export type RoofLineKey = string & { readonly [ROOF_LINE]: true };
declare const ROOF_LINE: unique symbol;

/** One kind of roof on the card. */
export interface CardLine {
  /** It keeps it whatever is answered of it. */
  readonly key: RoofLineKey;
  readonly material: RoofMaterial;
  /** Its roofs, by their place in the design; the first names the line. */
  readonly roofs: readonly number[];
  readonly roofIds: readonly string[];
  /** Its panel rows, by id. */
  readonly rows: readonly string[];
  /**
   * Its rows whose hold their roof does not take — the roof's material said after they were laid:
   * each takes the frame picked on the line, and the yes writes that frame's hold on it.
   */
  readonly strays: readonly string[];
  readonly panels: number;
  readonly offers: readonly CardOffer[];
  /** The roof's own word where it takes no frame (asbestos, glass, a dome). */
  readonly none: ReadyNone | null;
  /** "What is it like?": roofs of `other` wait on it before anything. */
  readonly ask: ReadyAsk | null;
}

/** What the card reads besides the design: the facts `readyFramesFor` takes, but the floor. */
export type CardFacts = Omit<ReadyRoofFacts, 'floor'>;

/**
 * How the steel's legs stand against the steel as it is, once their spacing is changed on the card over
 * steel that stands (`M18`): fewer, more, or as many at another spacing — its tile is named by it.
 */
export const STEEL_LEGS_ARE = ['fewer', 'more', 'same'] as const;
export type SteelLegsAre = (typeof STEEL_LEGS_ARE)[number];

/**
 * The three questions without which no steel can be drawn on a roof: an asbestos sheet, a
 * stone slab's beams, a roof of `other` not yet said. They turn the yes off for that line.
 */
export function lineBlocked(line: CardLine): boolean {
  if (line.ask === 'like' || line.none === 'asbestos') return true;
  return line.offers.some(
    (offer) =>
      offer.ask === 'asbestos' || (offer.ask === 'beams' && line.material === 'stone_slab'),
  );
}

/**
 * The questions a frame waits on before its yes: whether the roof carries weights, where
 * a cable frame pulls, the maker's table, the panel's clamp range, rail-less's sheet (it is
 * asked before rail-less is offered), and the sheet a short rail is screwed into (the maker lays
 * none before its thickness is known). Every other question has a start value the steel stands on
 * until a person answers.
 */
const WAITS: ReadonlySet<ReadyAsk> = new Set([
  'takes_weights',
  'cable_anchor',
  'maker',
  'clamp_range',
]);
const OWN_WAITS: Partial<Record<CardFrame, ReadonlySet<ReadyAsk>>> = {
  railless: new Set(['ribs', 'seams', 'rib_wide', 'sheet_mm']),
  short_rail: new Set(['sheet_mm']),
};
export const offerWaits = (offer: Pick<CardOffer, 'ask' | 'ready'>): boolean =>
  offer.ask !== null && (WAITS.has(offer.ask) || OWN_WAITS[offer.ready]?.has(offer.ask) === true);

/**
 * The words a frame's tile says when it stands against the market's subsidy rules (MNRE 3.12 ii asks a
 * base on the purlin; an in-roof kit takes no subsidy): such a frame is not known to meet them, so the
 * card never calls it *Lightest*.
 */
const AGAINST_RULES: ReadonlySet<ReadyWord> = new Set(['not_on_purlins', 'subsidy_no']);
export const offerAgainstRules = (offer: Pick<CardOffer, 'says'>): boolean =>
  offer.says.some((word) => AGAINST_RULES.has(word));

/** A floor a person spoke of: the roof's own, never one side's. */
export const floorOn = (document: StudioDocument, roof: string): SteelFloor | undefined =>
  document.steel?.floors.find((floor) => floor.on === roof && floor.side === undefined);

const isKnownHold = (hold: PanelHold): hold is KnownHold =>
  (PANEL_HOLDS as readonly string[]).includes(hold);

interface Draft {
  readonly material: RoofMaterial;
  readonly roofs: number[];
  readonly roofIds: string[];
  readonly rows: PanelRow[];
  readonly strays: string[];
  readonly offers: (ReadyOffer & { readonly on: string })[];
  readonly none: ReadyNone | null;
  readonly ask: ReadyAsk | null;
}

/** The frames of a line, one a kind in their first order, with what each roof and hold says of it. */
function offersOf(draft: Draft): CardOffer[] {
  const kinds = [...new Set(draft.offers.map((offer) => offer.ready))];
  return kinds.map((ready): CardOffer => {
    const all = draft.offers.filter((offer) => offer.ready === ready);
    const asking = all.find((offer) => offer.ask !== null && offer.off === null);
    const open = all.filter((offer) => offer.off === null);
    return {
      ready,
      holds: [...new Set(open.map((offer) => offer.hold))],
      ask: asking?.ask ?? null,
      askOn: asking?.on ?? null,
      says: [...new Set(all.flatMap((offer) => offer.says))],
      off: open.length === 0 ? (all[0]?.off ?? null) : null,
    };
  });
}

/** The card's lines: each roof with panels, those of one kind together, in the design's order. */
export function cardLinesOf(document: StudioDocument, facts: CardFacts): readonly CardLine[] {
  const { rows } = panelsOf(document);
  const drafts = new Map<string, Draft>();
  document.roofs.forEach((roof, index) => {
    const own = rows.filter((row) => row.on === roof.id && isKnownHold(row.hold));
    if (own.length === 0) return;
    const floor = floorOn(document, roof.id);
    const said = readyFramesFor(roof, own, { ...facts, ...(floor && { floor }) });
    const material = roofMaterialLike(roof, floor === undefined ? undefined : [floor]);
    const kinds = [...new Set(said.offers.map((offer) => offer.ready))].join(',');
    const key = `${material}|${said.none ?? ''}|${said.ask ?? ''}|${kinds}`;
    const draft = drafts.get(key) ?? {
      material,
      roofs: [],
      roofIds: [],
      rows: [],
      strays: [],
      offers: [],
      none: said.none,
      ask: said.ask,
    };
    draft.roofs.push(index);
    draft.roofIds.push(roof.id);
    draft.rows.push(...own);
    draft.strays.push(...said.strays);
    draft.offers.push(...said.offers.map((offer) => ({ ...offer, on: roof.id })));
    drafts.set(key, draft);
  });
  // A line is named by its first roof, never by what was said of it: an answer that changes what the
  // line asks keeps it open, and keeps its pick.
  return [...drafts].map(([group, draft]) => ({
    key: (draft.roofIds[0] ?? group) as RoofLineKey,
    material: draft.material,
    roofs: draft.roofs,
    roofIds: draft.roofIds,
    rows: draft.rows.map((row) => row.id),
    strays: draft.strays,
    panels: draft.rows.reduce((sum, row) => sum + filledCells(row).length, 0),
    offers: offersOf(draft),
    none: draft.none,
    ask: draft.ask,
  }));
}

/** The frame a line starts on: its first one a person can say yes to, else its first. */
export function lineStartOf(line: CardLine): CardFrame | null {
  const open = line.offers.find((offer) => offer.off === null && !offerWaits(offer));
  return open?.ready ?? line.offers.find((offer) => offer.off === null)?.ready ?? null;
}

/** A row as the card reads it: which it is, and how the Panels step holds it. */
type HeldRow = Pick<PanelRow, 'id' | 'hold'>;

/**
 * The frame a row of a line takes when `ready` is picked: the pick where the row's hold takes it,
 * else the first its hold takes; `null` where none does. A row whose hold its roof does not take
 * takes the pick, else the line's first open frame.
 */
export function rowFrameOf(line: CardLine, ready: CardFrame, row: HeldRow): CardFrame | null {
  const stray = line.strays.includes(row.id);
  const hold = isKnownHold(row.hold) ? row.hold : null;
  if (!stray && hold === null) return null;
  const takes = (offer: CardOffer) =>
    offer.off === null && (stray || (hold !== null && offer.holds.includes(hold)));
  const picked = line.offers.find((offer) => offer.ready === ready && takes(offer));
  return (picked ?? line.offers.find(takes))?.ready ?? null;
}

/**
 * The hold a row of a line stands on, on the frame `ready`: its own, or — for a row whose hold its
 * roof does not take — the first hold that frame is offered for on the line.
 */
export function rowHoldOnFrame(line: CardLine, ready: SteelReady, row: HeldRow): PanelHold {
  if (!line.strays.includes(row.id)) return row.hold;
  const offer = line.offers.find((each) => each.ready === ready && each.off === null);
  return offer?.holds[0] ?? row.hold;
}

/**
 * A line's size in kW, from its rows' panels as the Panels step sizes them (`kwOfPanels`); `null` where a
 * row's panel is not in the design's kinds or has no watts.
 */
export function lineKwpOf(document: StudioDocument, line: CardLine): number | null {
  const kinds = new Map((document.panels?.kinds ?? []).map((kind) => [kind.id, kind.spec.watt]));
  let kw = 0;
  for (const row of document.panels?.rows ?? []) {
    if (!line.rows.includes(row.id)) continue;
    const watt = kinds.get(row.kind);
    if (watt == null) return null;
    kw += kwOfPanels(filledCells(row).length, watt);
  }
  return kw;
}
