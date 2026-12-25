import {
  type CardFrame,
  type CardLine,
  frameOnLegs,
  type StudioDocument,
  type StudioSteel,
} from '@raylinea/domain';
import {
  type SteelMadeOn,
  steelTablesSame,
  tableKgOf,
  tableRailsOf,
} from '@raylinea/domain/studio-kernel';
import { FEWER, NOW, PICKED, STANDING } from './steel-card-keys';
import { type CardLeads, steelOnLine } from './steel-card-leads';
import { madeOf } from './steel-card-tiles';
import { type ActedLine, actedHereOf, changeSpanOf } from './steel-change-span';
import type { SteelChangeMade, SteelLead } from './steel-change-view';
import type { SteelTileFigures } from './steel-figures-view';
import type { SteelChangeYes, SteelFewerView } from './steel-roofs-view';
import { type SteelFigures, shownOf, steelBarOf } from './steel-shown';
import type { SteelShown } from './steel-sizes-view';
import { type StepSteels, steelChosen } from './use-steel-made';
import type { SteelGot } from './use-steel-reads';

/**
 * The card over steel that stands as its screen says it: the steel as it is, its two
 * leads, the legs apart at most the new steel takes, and what the yes says. Pure: the step's hook hands
 * it the answers and the leads.
 */

/**
 * How *Fewer legs* stands against the steel as it is: by name at the most before a sag rod; at a spacing
 * set on the card, by its legs once both are made. Before that it is named by its spacing alone ("Legs
 * 9′ 9″ apart"): a closer spacing may keep as many legs, so a guess by spacing could name it wrong.
 */
function legsAreOf(
  set: boolean,
  legs: { readonly them: number | null; readonly us: number | null },
): SteelFewerView['legsAre'] {
  if (!set) return 'fewer';
  const { them, us } = legs;
  if (them === null || us === null) return 'same';
  return them < us ? 'fewer' : them > us ? 'more' : 'same';
}

/** What a tile of the two leads weighs. */
type LeadFigures = Pick<SteelFigures, 'kg' | 'legs' | 'rails'>;

/**
 * A line's own share of a made steel: the tables of its rows, their kilos as they are — never each
 * rounded among every roof's tables (`tablesKgOf`), so another roof's change never moves this roof's
 * figure by a kilo, and a roof's share reads as its own steel alone does.
 */
function lineShareOf(got: SteelGot | undefined, line: CardLine): LeadFigures | null {
  if (got === undefined || got === 'failed') return null;
  const rows = new Set(line.rows);
  const share = { kg: 0, legs: 0, rails: 0 };
  for (const table of got.made.rows) {
    if (!table.rows.some((row) => rows.has(row))) continue;
    share.kg += tableKgOf(got.made, table);
    share.legs += table.legs;
    share.rails += tableRailsOf(got.made, table);
  }
  return share;
}

/** A lead's figures: its own once in (`made`), what its tile says meanwhile, and whether that is old. */
interface LeadShown {
  readonly made: LeadFigures | null;
  readonly shown: LeadFigures | null;
  /** What it says is what it showed before its steel changed: its working mark says so. */
  readonly before: boolean;
}

/**
 * What the two leads show: the whole steel, or on a line among several that line's own rows alone, as
 * the line and its frames' tiles weigh them — so every tile of the open line is one roof's. *As now* is
 * the steel as it stands as the yes keeps it (`NOW`), named by the frame it stands on.
 */
interface LeadsShown {
  /** The frame and section *As now* is named and drawn by: the steel as it stands. */
  readonly named: { readonly frame: CardFrame | null; readonly size: SteelShown | null };
  readonly now: LeadShown;
  readonly fewer: LeadShown;
  readonly fewerSize: SteelShown | null;
  /** The rows shown stand on legs: *Fewer legs* moves some. */
  readonly onLegs: boolean;
  /** The rows shown are held by weights nobody gave, on either lead: *Fewer legs* keeps the frame. */
  readonly unweighed: boolean;
}

/**
 * A lead's steel by its key, whole or on one line's rows (`lineShareOf`): its own figures once in, else
 * what its tile showed before its steel changed, which its working mark says.
 */
function leadOn(
  steels: StepSteels,
  key: typeof NOW | typeof FEWER,
  line: CardLine | null,
): LeadShown {
  const said =
    line === null ? (steels.tiles.get(key) ?? null) : lineShareOf(steels.answers.get(key), line);
  const was = (): LeadFigures | null =>
    line === null ? (steels.before.get(key) ?? null) : lineShareOf(steels.drawn.get(key), line);
  const before = said === null ? was() : null;
  const made = steels.coming.has(key) ? null : said;
  return { made, shown: said ?? before, before: before !== null };
}

function leadsShownOf(
  document: StudioDocument,
  steel: StudioSteel,
  steels: StepSteels,
  line: CardLine | null,
): LeadsShown {
  const fewerSteel = steels.offers?.get(FEWER);
  if (line === null) {
    const bar = steelBarOf(document, steel, null, false);
    return {
      named: { frame: bar.frame, size: bar.size },
      now: leadOn(steels, NOW, null),
      fewer: leadOn(steels, FEWER, null),
      fewerSize: shownOf(fewerSteel?.frames[0]),
      onLegs: true,
      unweighed: bar.unweighed,
    };
  }
  const bar = steelBarOf(document, steelOnLine(steel, line), null, false);
  const respaced =
    fewerSteel === undefined
      ? null
      : steelBarOf(document, steelOnLine(fewerSteel, line), null, false);
  return {
    named: { frame: bar.frame, size: bar.size },
    now: leadOn(steels, NOW, line),
    fewer: leadOn(steels, FEWER, line),
    fewerSize: respaced?.size ?? null,
    onLegs: bar.frame !== null && frameOnLegs(bar.frame),
    unweighed: bar.unweighed,
  };
}

/** A lead's tile figures: *As now* or *Fewer legs* as `LeadsShown` gives them, with its working mark. */
function leadTileOf(steels: StepSteels, shown: LeadsShown, lead: SteelLead): SteelTileFigures {
  const key = lead === 'now' ? NOW : FEWER;
  const own = lead === 'now' ? shown.now : shown.fewer;
  const made = madeOf(steels.answers.get(key) === 'failed', steels.coming.has(key));
  return {
    size: lead === 'now' ? shown.named.size : shown.fewerSize,
    kg: own.shown?.kg ?? null,
    legs: own.shown?.legs ?? null,
    rails: own.shown?.rails ?? null,
    unweighed: shown.unweighed,
    made,
    before: made === 'coming' && own.before,
  };
}

/**
 * Each line's figures over steel that stands where its rows stand on *As now* or *Fewer legs*: that
 * lead's own share of the line's rows, as the lead's tile on an open line weighs them — the steel the yes
 * writes there, its rows taken back where it takes them back — so a line never names a frame's own
 * figures the yes would not write: a line nobody touched says the steel it keeps while another line takes
 * a frame. With one line, the whole steel. A line with no lead says its picked frame's figures; `null`
 * where none has one.
 */
export function leadLinesOf(
  document: StudioDocument | null,
  steels: StepSteels,
  lines: readonly CardLine[],
  change: SteelChangeMade | null,
): ReadonlyMap<string, SteelTileFigures> | null {
  const steel = document?.steel;
  if (document === null || steel === undefined || change === null) return null;
  const one = lines.length === 1;
  return new Map(
    lines.flatMap((line): [string, SteelTileFigures][] => {
      const lead = change.lines[line.key];
      if (lead === undefined) return [];
      const shown = leadsShownOf(document, steel, steels, one ? null : line);
      return [[line.key, leadTileOf(steels, shown, lead)]];
    }),
  );
}

/**
 * The steel that stands and *As now* are in by their own answers: while a change of either is made, its
 * figures are its last answer's, which its tile shows with the working mark, never what picks *As now* or
 * names the legs.
 */
const ownIn = (steels: StepSteels): boolean =>
  !steels.coming.has(STANDING) && !steels.coming.has(NOW);

/**
 * A key's steel with its own answer, once in; `null` while it is worked out or where it failed: a steel
 * still made is never decided on.
 */
function madeIn(steels: StepSteels, key: typeof PICKED | typeof NOW): SteelMadeOn | null {
  const got = steels.answers.get(key);
  const steel = steels.offers?.get(key);
  if (steels.coming.has(key) || got === undefined || got === 'failed' || steel === undefined) {
    return null;
  }
  return { made: got.made, frames: steel.frames };
}

/**
 * The picks together are the steel as it stands, table by table (`steelTablesSame`): never by the
 * totals, as two roofs' spacings — or one roof's over two frames on legs — can move legs apart on one
 * table and closer on another and leave the totals as they were.
 */
function tablesAlike(steels: StepSteels): boolean {
  const picked = madeIn(steels, PICKED);
  const now = madeIn(steels, NOW);
  return picked !== null && now !== null && steelTablesSame(picked, now);
}

/**
 * *Fewer legs* as its tile says it: at the spacing set on its line, else at the most before a sag rod
 * (`metres`); grey where that takes no leg away from the rows shown (`fewest`) or where the yes keeps
 * the steel as it stands though a spacing is set here (`same`). `null` where the rows shown stand on no
 * legs.
 */
function fewerViewOf(
  steels: StepSteels,
  leads: CardLeads,
  card: { readonly metres: number | null; readonly spanM: number | null; readonly same: boolean },
  shown: LeadsShown,
): SteelFewerView | null {
  const { metres } = card;
  if (metres === null || !shown.onLegs) return null;
  // Its tile says what it showed before while its changed steel is made again; nothing decides on it.
  const { made } = shown.fewer;
  const nowLegs = ownIn(steels) ? (shown.now.made?.legs ?? null) : null;
  const set = card.spanM !== null;
  const fewest =
    !set && (leads.fewerSame || (made !== null && nowLegs !== null && made.legs >= nowLegs));
  return {
    ...leadTileOf(steels, shown, 'fewer'),
    metres,
    legsAre: legsAreOf(set, { them: made?.legs ?? null, us: nowLegs }),
    off: fewest ? 'fewest' : card.same ? 'same' : null,
  };
}

/**
 * What the yes over steel that stands says: with *As now* the lead, nothing would change (it waits) or
 * the rows changed by hand taken back (`back`: those on the roofs *Keep the rows I changed* is off on);
 * else the legs before and after where they differ, else the card's own words.
 */
function changeYesOf(
  lead: CardLeads['lead'],
  back: number,
  from: number | null,
  to: number | null,
): SteelChangeYes {
  if (lead === 'now') return back === 0 ? { kind: 'same' } : { kind: 'back', rows: back };
  return from !== null && to !== null && from !== to ? { kind: 'legs', from, to } : { kind: 'use' };
}

/**
 * A lead as the card shows it: *Fewer legs* leads only from its own open tile — grey or not shown, the
 * steel the yes writes there is a frame's own tile's.
 */
const leadShown = (made: SteelLead | null, fewer: SteelFewerView | null): SteelLead | null =>
  made !== 'fewer' || (fewer !== null && fewer.off === null) ? made : null;

/** The lines the yes reads a frame's own steel for: one on *As now* or *Fewer legs* says its share. */
export const linesPicked = (
  change: Pick<SteelChangeMade, 'lines'> | null,
  taking: readonly CardLine[],
): readonly CardLine[] => taking.filter((line) => change?.lines[line.key] === undefined);

/**
 * Each line's lead as the card shows it, the steel the yes writes on its rows: with *As now* the yes's
 * own lead, every line that has one is on it, as the yes keeps them all as they stand; else the line the
 * card acts on as its tile shows it (`leadShown`), and every other line its share as made — a spacing
 * that moves no leg there while another roof changes is written, so it shows as set, never as *As now*.
 */
function linesShown(
  leads: CardLeads,
  whole: SteelLead | null,
  acted: CardLine | null,
  fewer: SteelFewerView | null,
): Readonly<Record<string, SteelLead>> {
  const lines: Record<string, SteelLead> = {};
  for (const [key, made] of leads.lines) {
    const own = whole === 'now' ? 'now' : key === acted?.key ? leadShown(made, fewer) : made;
    if (own !== null) lines[key] = own;
  }
  return lines;
}

/**
 * What the card over steel that stands changes (`M18`): the steel as it is, *As now* picked while
 * nothing else is, *Fewer legs* and its legs, the legs apart at most the new steel takes on the line the
 * card acts on, and what the yes says; `null` on the first card. On a line among several (`R11`) the two
 * leads and the spacing are that line's alone, as its frames' tiles are. The yes, its words and whether
 * it waits come from the one steel it writes (`yesKeyOf`): *As now* where the picks together are it — by
 * make, or table by table where only spacings are set and they move no leg (`tablesAlike`) — else the
 * picks together, each against the steel that stands (the bar).
 */
export function changeOf(
  document: StudioDocument | null,
  steels: StepSteels,
  card: {
    /** The legs apart at most set on the card, by line key (`SteelStepState.spans`). */
    readonly spans: Readonly<Record<string, number>>;
    /** The rows whose own changes the yes takes back: the roofs *Keep the rows I changed* is off on. */
    readonly back: ReadonlySet<string>;
    readonly leads: CardLeads | null;
    /** The line open among several; `null` with one line, or none open. */
    readonly line: CardLine | null;
    /** The line the card acts on (`actedLineOf`). */
    readonly acted: ActedLine | null;
  },
): SteelChangeMade | null {
  const steel = document?.steel;
  const { leads } = card;
  if (document === null || steel === undefined || !steelChosen(document) || leads === null) {
    return null;
  }
  const bar = steelBarOf(document, steel, steels.own, false);
  const picked = steels.coming.has(PICKED) ? null : (steels.tiles.get(PICKED) ?? null);
  // The picks together are *As now* by make, or — only spacings set, no frame picked — where those
  // spacings move no leg on any table (`tablesAlike`): the yes keeps the steel as it stands, and with
  // nothing taken back it waits. A spacing that moves a leg anywhere is the yes's to write.
  const spaced = leads.bare && Object.keys(card.spans).length > 0 && ownIn(steels);
  const asNow = leads.lead === 'now' || (spaced && tablesAlike(steels));
  const shown = leadsShownOf(document, steel, steels, card.line);
  const here = actedHereOf(card.acted, card.spans, leads);
  const { spanM } = here;
  const same = asNow && spanM !== null;
  const fewer = fewerViewOf(steels, leads, { metres: here.fewerM, spanM, same }, shown);
  const lead = asNow ? 'now' : leadShown(leads.lead, fewer);
  const lines = linesShown(leads, lead, card.acted?.line ?? null, fewer);
  const back = steel.rows.filter((row) => row.hand !== undefined && card.back.has(row.row)).length;
  return {
    now: { ...leadTileOf(steels, shown, 'now'), frame: shown.named.frame },
    lead,
    shown: card.line === null ? lead : (lines[card.line.key] ?? null),
    lines,
    fewer,
    yes: changeYesOf(lead, back, ownIn(steels) ? bar.legs : null, picked?.legs ?? null),
    span: changeSpanOf(steel, card.line, card.acted, spanM),
  };
}
