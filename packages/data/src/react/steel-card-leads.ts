import {
  CARD_FRAMES,
  type CardFrame,
  type CardLine,
  frameOnLegs,
  type RoofLineKey,
  type SteelFrameNamed,
  type StudioDocument,
  type StudioSteel,
  steelSame,
} from '@raylinea/domain';
import type { SteelKey } from './steel-card-keys';
import type { CardOwn } from './steel-card-owns';
import type { SteelLead } from './steel-change-view';
import { steelBarOf } from './steel-shown';
import { steelChosen } from './use-steel-made';

/**
 * The card over steel that stands: it opens on *As now*, the steel as it is, and
 * offers *Fewer legs* beside it; a tile whose steel is one of those two stands once, as that lead. Pure:
 * the card's hook hands it the steels it made.
 */

/**
 * Over steel that stands, each line's frame as it is now — the kind its rows stand on, where the line
 * still offers it — then the frames a person picked: the frame a line nobody touched is named by.
 */
export function picksOver(
  document: StudioDocument,
  lines: readonly CardLine[],
  picks: Readonly<Record<RoofLineKey, CardFrame>>,
): Readonly<Record<RoofLineKey, CardFrame>> {
  const steel = document.steel;
  if (steel === undefined || !steelChosen(document)) return picks;
  const kindOf = new Map(steel.frames.map((frame) => [frame.id, frame.ready]));
  const onRow = new Map(steel.rows.map((row) => [row.row, kindOf.get(row.frame)]));
  const nows = lines.flatMap((line): [string, CardFrame][] => {
    const kinds = line.rows.map((row) => onRow.get(row));
    const now = line.offers.find((offer) => offer.off === null && kinds.includes(offer.ready));
    return now === undefined ? [] : [[line.key, now.ready]];
  });
  return nows.length === 0 ? picks : { ...Object.fromEntries(nows), ...picks };
}

/**
 * Over steel that stands, the rows the yes keeps on their own frames: those of each line nobody picked a
 * frame or a company frame on — on legs at the spacing set on that line, where one is (`steelPickedOf`) —
 * so a pick on one roof never makes another roof's steel again, and *Fewer legs* is the steel as it
 * stands with its legs moved apart. None on the first card.
 */
export function keptRowsOf(
  document: StudioDocument,
  lines: readonly CardLine[],
  touched: {
    readonly picks: Readonly<Record<RoofLineKey, CardFrame>>;
    readonly owned: readonly CardOwn[];
  },
): ReadonlySet<string> {
  if (!steelChosen(document)) return NO_ROWS;
  const owned = new Set(touched.owned.map((each) => each.line.key));
  return new Set(
    lines
      .filter((line) => !(line.key in touched.picks) && !owned.has(line.key))
      .flatMap((line) => line.rows),
  );
}

const NO_ROWS: ReadonlySet<string> = new Set();

/**
 * The rows of the lines a per-line record of the card holds an entry for (`SteelStepState.takeBack`):
 * what the card does there, it does on those roofs' rows alone.
 */
export const rowsOnLines = (
  lines: readonly CardLine[],
  on: Readonly<Record<string, unknown>>,
): ReadonlySet<string> =>
  new Set(lines.filter((line) => line.key in on).flatMap((line) => line.rows));

/**
 * *As now*: steel stands, and the card that changes it has no pick, no company frame and no spacing on
 * any line.
 */
export const asNowOf = (
  document: StudioDocument,
  spans: Readonly<Record<string, number>>,
  picks: Readonly<Record<RoofLineKey, CardFrame>>,
  owned: readonly CardOwn[],
): boolean =>
  steelChosen(document) &&
  Object.keys(spans).length === 0 &&
  owned.length === 0 &&
  Object.keys(picks).length === 0;

/**
 * Over steel that stands, the card's two leads: which of *As now* and *Fewer legs* the yes writes, the
 * spacing *Fewer legs* stands at on each roof, and the tiles whose steel is one of them, so no steel
 * shows twice.
 */
export interface CardLeads {
  /**
   * The lead whose steel is the one the picks write together, by make: `now`, the steel as it stands as
   * the yes keeps it; `fewer`, *Fewer legs*. `null`: neither — a frame's own tile is picked, or spacings
   * are set on some roofs on legs and not on others (*Fewer legs* moves them all). Whether the yes writes
   * the steel as it stands is decided on the picks together's own tables (`changeOf`).
   */
  readonly lead: SteelLead | null;
  /** No frame and no company frame picked: the picks together are the steel as it stands, respaced. */
  readonly bare: boolean;
  /**
   * The legs apart at most of *Fewer legs* on each line that stands on legs, by its key: the spacing set
   * on that line, else the most before a sag rod. A line on no legs has none.
   */
  readonly fewerOn: ReadonlyMap<string, number>;
  /** *Fewer legs* is the steel as it stands: the most before a sag rod moves no leg. */
  readonly fewerSame: boolean;
  /** The steel keys of tiles that are *As now* or *Fewer legs* again: each shows once, as that lead. */
  readonly repeats: ReadonlySet<SteelKey>;
  /**
   * The lead each line's own rows stand on in what the yes writes, by the line's key: a line nobody
   * touched is *As now* while another line takes a frame. With one line, the yes's own lead.
   */
  readonly lines: ReadonlyMap<string, SteelLead>;
}

/** What the card made, as the leads read it. */
interface LeadsInput {
  readonly document: StudioDocument;
  readonly lines: readonly CardLine[];
  /** The legs apart at most set on the card, by line key; a line with none, its frames' own. */
  readonly spans: Readonly<Record<string, number>>;
  /** The most before a sag rod: the market's walk-under spacing. */
  readonly mostM: number;
  /** No frame and no company frame picked. */
  readonly bare: boolean;
  /** What the yes writes, and the picks together. */
  readonly picked: StudioSteel | null;
  readonly together: StudioSteel | null;
  /** Each frame's tile and company frame's tile, by its steel key. */
  readonly tiles: ReadonlyMap<SteelKey, StudioSteel>;
  /** The steel as it stands, each line's frames on legs at most its own `spans` entry apart. */
  readonly respaced: (spans: Readonly<Record<string, number>>) => StudioSteel | null;
}

/** Two steels the yes would write alike; neither is there: not alike. */
const alike = (steel: StudioSteel | null, like: StudioSteel | null): boolean =>
  steel !== null && like !== null && steelSame(steel, like);

const NO_FEWER: ReadonlyMap<string, number> = new Map();

/**
 * The lines some of whose rows stand on a frame on legs, as the steel stands: the rows a spacing moves
 * (`steelPickedOf` spaces a kept row's frame on legs alone). A row its roof no longer takes that frame for
 * (`strays`) counts for none: its legs go, never closer or farther.
 */
function linesOnLegs(steel: StudioSteel, lines: readonly CardLine[]): readonly CardLine[] {
  const legs = new Set(
    steel.frames
      .filter((frame) => CARD_FRAMES.some((kind) => kind === frame.ready && frameOnLegs(kind)))
      .map((frame) => frame.id),
  );
  const rows = new Set(steel.rows.filter((row) => legs.has(row.frame)).map((row) => row.row));
  return lines.filter((line) =>
    line.rows.some((row) => rows.has(row) && !line.strays.includes(row)),
  );
}

/**
 * *Fewer legs*: the steel as it stands, each line on legs at the spacing set on it, else at the most
 * before a sag rod — every line at its own, so a line's share of it is that roof's *Fewer legs*; with no
 * pick and a spacing set on every such line it is the picks together. None where the steel stands on no
 * legs.
 */
function fewerOf(input: LeadsInput, steel: StudioSteel) {
  const onLegs = linesOnLegs(steel, input.lines);
  if (onLegs.length === 0) return { on: NO_FEWER, steel: null };
  const on = new Map(onLegs.map((line) => [line.key, input.spans[line.key] ?? input.mostM]));
  const allSet = onLegs.every((line) => input.spans[line.key] !== undefined);
  return {
    on,
    steel: input.bare && allSet ? input.together : input.respaced(Object.fromEntries(on)),
  };
}

/**
 * A steel's rows on one line of the card alone: a line among several shows and compares its own rows,
 * never the whole steel. No line: the steel whole.
 */
export function steelOnLine(steel: StudioSteel, line: CardLine | null): StudioSteel {
  if (line === null) return steel;
  const rows = new Set(line.rows);
  return { ...steel, rows: steel.rows.filter((row) => rows.has(row.row)) };
}

/**
 * Over steel that stands, a line on *As now* or *Fewer legs* (`lead`) named as the bar names a steel, by
 * the steel the yes writes (`written`) on its rows — a row it takes back is named as it will stand; the
 * steel as it stands while that is not made. `null` where the yes writes its picked frame.
 */
export function lineKeptOf(
  document: StudioDocument,
  written: StudioSteel | undefined,
  line: CardLine,
  lead: SteelLead | undefined,
): SteelFrameNamed | null {
  const steel = written ?? document.steel;
  if (steel === undefined || lead === undefined) return null;
  const { frame, rafters, material } = steelBarOf(document, steelOnLine(steel, line), null, false);
  return { frame, rafters, material };
}

/**
 * Two steels' rows on one line the yes would write alike, whatever else of them differs; neither is
 * there: not alike.
 */
function lineAlike(steel: StudioSteel | null, like: StudioSteel | null, line: CardLine): boolean {
  if (steel === null || like === null) return false;
  const own = { ...like, frames: steel.frames, rows: steelOnLine(steel, line).rows };
  return steelSame(own, steelOnLine(like, line));
}

/** The lead each line's rows stand on in what the yes writes; with one line, the yes's own. */
function linesLeadOf(
  lines: readonly CardLine[],
  steels: { readonly picked: StudioSteel | null; readonly now: StudioSteel },
  fewer: StudioSteel | null,
  lead: SteelLead | null,
): ReadonlyMap<string, SteelLead> {
  const { picked, now } = steels;
  const leadOf = (line: CardLine): SteelLead | null => {
    if (lines.length === 1) return lead;
    if (lineAlike(picked, now, line)) return 'now';
    return lineAlike(picked, fewer, line) ? 'fewer' : null;
  };
  return new Map(
    lines.flatMap((line): [string, SteelLead][] => {
      const own = leadOf(line);
      return own === null ? [] : [[line.key, own]];
    }),
  );
}

/**
 * The tiles whose steel is the steel as it stands, or *Fewer legs* — on a card of several lines, each
 * tile against the rows of its own line, which are all a tile holds.
 */
function repeatsOf(
  tiles: ReadonlyMap<SteelKey, StudioSteel>,
  lines: readonly CardLine[],
  now: StudioSteel,
  fewer: StudioSteel | null,
): ReadonlySet<SteelKey> {
  const repeats = new Set<SteelKey>();
  for (const [key, steel] of tiles) {
    const line =
      lines.length > 1
        ? (lines.find((one) => steel.rows.some((row) => one.rows.includes(row.row))) ?? null)
        : null;
    const again = fewer !== null && alike(steel, steelOnLine(fewer, line));
    if (alike(steel, steelOnLine(now, line)) || again) repeats.add(key);
  }
  return repeats;
}

/** The leads, and *Fewer legs*'s own steel for the maker; `null` on the first card. */
export function leadsOf(
  input: LeadsInput,
): (CardLeads & { readonly fewer: StudioSteel | null }) | null {
  const now = steelChosen(input.document) ? input.document.steel : undefined;
  if (now === undefined) return null;
  const fewer = fewerOf(input, now);
  const lead = alike(input.picked, now) ? 'now' : alike(input.picked, fewer.steel) ? 'fewer' : null;
  return {
    lead,
    bare: input.bare,
    fewerOn: fewer.on,
    fewer: fewer.steel,
    fewerSame: alike(fewer.steel, now),
    repeats: repeatsOf(input.tiles, input.lines, now, fewer.steel),
    lines: linesLeadOf(input.lines, { picked: input.picked, now }, fewer.steel, lead),
  };
}
