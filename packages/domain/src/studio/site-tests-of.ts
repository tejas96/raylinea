import type { StudioDocument } from './document';
import { grouped } from './grouped';
import type { PanelFacts, PanelRow } from './panels';
import { type RoofName, roofNameOf } from './roof-names';
import type { SiteTest, SiteTestKind, SiteTestOf } from './site-tests';
import { castAnchorsOf } from './steel-list-feet';
import type { SteelMade } from './steel-maker';
import { spotKindOf } from './steel-maker-kinds';
import { openVoltsOf, panelShortAmpsOf, type WiringRules } from './wiring-lengths';
import type { WiredAsk } from './wiring-parts';
import type { StringRead } from './wiring-string-reads';

/** The tests of a plant, made from its design. */

/** IEC 62446-1: a string is well insulated from this many megaohm. */
const INSULATION_LEAST_MOHM = 1;
/** IEC 62116 and IS 16169: with the grid gone, an inverter stops in this many seconds. */
const GRID_LOSS_MOST_S = 2;
/** IEC 62548: the sun may be so much brighter than a datasheet's. */
const BRIGHT_SUN = 1.25;
const TENTHS = 10;

interface Ends {
  readonly least?: number | null;
  readonly most?: number | null;
}
const testOf = (
  kind: SiteTestKind,
  on: SiteTestOf,
  { least = null, most = null }: Ends = {},
): SiteTest => ({ kind, on, least, most });

const isSameName = (one: RoofName | null, other: RoofName | null): boolean =>
  JSON.stringify(one) === JSON.stringify(other);

/** The roofs and the ground that carry panels, in the order of the roofs, each with its rows. */
function placesOf(document: StudioDocument) {
  const rowsOn = grouped(document.panels?.rows ?? [], ({ on }) => on);
  const orderOf = new Map(document.roofs.map(({ id }, i) => [id, i]));
  const last = document.roofs.length;
  const places = [...rowsOn]
    .map(([on, rows]) => ({ rows, at: orderOf.get(on) ?? last }))
    .sort((a, b) => a.at - b.at)
    .map(({ rows, at }) => ({ rows, name: roofNameOf(document, at) }));
  return places.map(({ rows, name }, i) => {
    // Two parts of one roof have the same name, and each has boxes of its own.
    const like = places.filter((other) => isSameName(other.name, name));
    const before = places.slice(0, i).filter((other) => isSameName(other.name, name));
    const on: SiteTestOf =
      name === null
        ? { of: 'ground' }
        : { of: 'roof', name, nth: like.length === 1 ? null : before.length + 1 };
    return { rows, on };
  });
}

/** The rows whose legs stand on anchors set in the slab. */
function anchoredRowsOf(made: SteelMade | null): ReadonlySet<string> {
  const rows = new Set<string>();
  if (made === null) return rows;
  const cast = castAnchorsOf(made);
  for (const table of made.rows) {
    for (let i = table.spots[0]; i < table.spots[1]; i++) {
      if (spotKindOf(made.spots.kind[i] as number) !== 'anchor' || cast.has(i)) continue;
      for (const row of table.rows) rows.add(row);
      break;
    }
  }
  return rows;
}

/** A string's first panel, which all of it are like, and how it is held; `null`: its row or its model is gone. */
interface PanelHeld {
  readonly spec: PanelFacts;
  readonly hold: PanelRow['hold'];
}

/** What a meter reads on a string, from the hottest day to the coldest dawn. */
function voltsEnds(
  { panels, span }: StringRead,
  first: PanelHeld | null,
  { wiring }: WiredAsk,
  rules: WiringRules,
): Ends {
  // Optimisers hold a string at another voltage until its inverter starts.
  const isHeld = span === null ? wiring.optimisers?.spec.fixedV != null : span.heldV !== undefined;
  if (first === null || isHeld) return {};
  const volts = openVoltsOf(first.spec, first.hold, wiring.air, rules);
  return volts === null
    ? {}
    : {
        least: Math.floor(volts.leastV * panels.length),
        most: Math.ceil(volts.mostV * panels.length),
      };
}

function ampsEnds(first: PanelHeld | null, rules: WiringRules): Ends {
  const shortA = first && panelShortAmpsOf(first.spec, rules);
  const most = shortA === null ? null : Math.ceil(shortA * BRIGHT_SUN * TENTHS) / TENTHS;
  return { most };
}

/** Finds how the first panel of a string is held: a large plant has as many strings as rows. */
function heldBy({ panels }: StudioDocument) {
  const specs = new Map(panels?.kinds.map(({ id, spec }) => [id, spec]));
  const rows = new Map(panels?.rows.map((row) => [row.id, row]));
  return ({ panels: [first] }: StringRead): PanelHeld | null => {
    const row = rows.get(first?.row ?? '');
    const spec = row && specs.get(row.kind);
    return row === undefined || spec === undefined ? null : { spec, hold: row.hold };
  };
}

const boxesOn = ({ boxes }: WiredAsk['read']): readonly SiteTestOf[] =>
  boxes.map(({ nth }) => ({ of: 'inverter', nth: boxes.length === 1 ? null : nth }));
const onLine = ({ nth }: StringRead): SiteTestOf => ({ of: 'line', nth });

function wiredTests(
  document: StudioDocument,
  wired: WiredAsk,
  rules: WiringRules,
): readonly SiteTest[] {
  const { read, cables, facts } = wired;
  const held = heldBy(document);
  const onBox = read.strings.filter(({ box, panels }) => box !== null && panels.length > 0);
  const lines = read.strings.filter(({ line }) => line !== null && line.units > 0);
  const eachString = (kind: SiteTestKind, ends: (string: StringRead) => Ends = () => ({})) =>
    onBox.map((each) => testOf(kind, { of: 'string', nth: each.nth }, ends(each)));
  const stops = { most: GRID_LOSS_MOST_S };
  // With no grid there is none to lose.
  const joined = wired.wiring.grid === 'none' ? [] : [...boxesOn(read), ...lines.map(onLine)];
  return [
    ...cables.earth.pits.map((_, i) =>
      testOf('earth_ohm', { of: 'pit', nth: i + 1 }, { most: facts.earth.mostOhm }),
    ),
    ...eachString('polarity'),
    ...eachString('open_volts', (each) => voltsEnds(each, held(each), wired, rules)),
    ...eachString('insulation', () => ({ least: INSULATION_LEAST_MOHM })),
    ...eachString('short_amps', (each) => ampsEnds(held(each), rules)),
    ...joined.map((on) => testOf('grid_loss', on, stops)),
  ];
}

/** What a crew tests on the plant of a design. */
export function siteTestsOf(
  document: StudioDocument,
  { made, wired }: { readonly made: SteelMade | null; readonly wired: WiredAsk | null },
  rules: WiringRules,
): readonly SiteTest[] {
  const places = placesOf(document);
  const anchored = anchoredRowsOf(made);
  return [
    ...places.map(({ on }) => testOf('earth_joined', on)),
    ...places
      .filter(({ rows }) => rows.some(({ id }) => anchored.has(id)))
      .map(({ on }) => testOf('anchor_pull', on)),
    ...(wired === null ? [] : wiredTests(document, wired, rules)),
  ];
}
