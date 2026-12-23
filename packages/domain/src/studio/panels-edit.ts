import type { StudioDocument } from './document';
import { type GroundPoint, savedPoint } from './ground';
import {
  PANEL_WAYS_UP_MAX,
  PANELS_OUT_READ_MAX,
  type PanelFacts,
  type PanelKind,
  type PanelRow,
  type PanelSetup,
  type StudioPanels,
} from './panels';
import { steelCopied } from './steel-follow';

/**
 * The Panels step's changes to the design document (`T-M05-004`): each takes the document and gives
 * the next, so one change is one Undo step. `null`: it would pass a limit, and the design is full.
 */

/** What this studio writes at most; a reader takes a little more (`panels.ts`). */
export const PANEL_KINDS_MAX = 8;
export const PANEL_ROWS_MAX = 2_000;

/** A design with no panel on it. */
export const NO_PANELS: StudioPanels = {
  kinds: [],
  setups: [],
  rows: [],
  keepFree: [],
  safety: { waysUp: [], lines: [], rods: [] },
};

export const panelsOf = (document: StudioDocument): StudioPanels => document.panels ?? NO_PANELS;

/**
 * The counts no one change sees, because they add up over the whole design: panels taken out of rows, and
 * places people come up. Past either a reader refuses the save, so the change is refused first.
 */
export function panelsReadable(document: StudioDocument): boolean {
  const { rows, safety } = panelsOf(document);
  const out = rows.reduce((sum, row) => sum + row.out.length, 0);
  return out <= PANELS_OUT_READ_MAX && safety.waysUp.length <= PANEL_WAYS_UP_MAX;
}

/**
 * The same panel: from the same catalog item, with the same facts. A fact missing from one of them (not
 * there at all, not `null`) is no difference: it was added to the spec after that copy was saved, and a second model of one panel would
 * never share a string with it.
 */
function sameKind(a: PanelKind, b: PanelKind): boolean {
  if (a.item !== b.item || a.brand !== b.brand || a.model !== b.model) return false;
  const facts = [
    ...new Set([...Object.keys(a.spec), ...Object.keys(b.spec)]),
  ] as (keyof PanelFacts)[];
  return facts.every((fact) => {
    const [one, other] = [a.spec[fact], b.spec[fact]];
    return one === undefined || other === undefined || one === other;
  });
}

/** The design's own copy of a panel, where it already holds it. */
export const kindHeld = (document: StudioDocument, kind: PanelKind): PanelKind | null =>
  panelsOf(document).kinds.find((held) => sameKind(held, kind)) ?? null;

/**
 * The design with a panel it names beside those it uses: the ones no row and no roof names any more
 * make room; `null` where it names as many as it may.
 */
export function kindNamed(document: StudioDocument, kind: PanelKind): StudioDocument | null {
  const panels = panelsOf(document);
  if (panels.kinds.some(({ id }) => id === kind.id)) return document;
  const used = new Set([...panels.rows, ...panels.setups].map((one) => one.kind));
  const kinds = [...panels.kinds.filter(({ id }, i) => i === 0 || used.has(id)), kind];
  return kinds.length > PANEL_KINDS_MAX ? null : { ...document, panels: { ...panels, kinds } };
}

/** A layout said yes to. */
export interface PanelsLaid {
  /** Its panel, under the id its rows name. */
  readonly kind: PanelKind;
  /** The roofs it was laid for: what stood on them goes, the rows that stay left out of it. */
  readonly roofs: ReadonlySet<string>;
  readonly rows: readonly PanelRow[];
  /** Rows of these roofs that stay, by id. */
  readonly stays: ReadonlySet<string>;
  /** What the card chose for each of those roofs. */
  readonly setups: readonly PanelSetup[];
  /** The size typed for the whole design; absent, none was. */
  readonly askedKwp?: number;
}

/** The panel models that are still named, the one just laid first where it was laid on every roof. */
function kindsKept(panels: StudioPanels, kind: PanelKind, main: boolean): readonly PanelKind[] {
  const named = new Set([...panels.rows, ...panels.setups].map((one) => one.kind));
  const others = panels.kinds.filter((held) => held.id !== kind.id && named.has(held.id));
  const held = panels.kinds.find((one) => one.id === kind.id) ?? kind;
  if (main || others.length === 0) return [held, ...others];
  return panels.kinds.some((one) => one.id === kind.id)
    ? panels.kinds.filter((one) => named.has(one.id) || one.id === kind.id)
    : [...others, held];
}

/** The design with a layout placed on the roofs it was laid for. */
export function panelsLaidOn(document: StudioDocument, laid: PanelsLaid): StudioDocument | null {
  const { askedKwp: _typed, ...before } = panelsOf(document);
  const others = before.rows.filter((row) => !laid.roofs.has(row.on) || laid.stays.has(row.id));
  const rows = [...others, ...laid.rows];
  const setups = [...before.setups.filter(({ on }) => !laid.roofs.has(on)), ...laid.setups];
  const next = { ...before, rows, setups };
  const everyRoof = others.every((row) => laid.roofs.has(row.on));
  const kinds = kindsKept(next, laid.kind, everyRoof);
  if (rows.length > PANEL_ROWS_MAX || kinds.length > PANEL_KINDS_MAX) return null;
  return {
    ...document,
    panels: {
      ...next,
      kinds,
      ...(laid.askedKwp === undefined ? {} : { askedKwp: laid.askedKwp }),
    },
  };
}

/** The design with the one place people come up onto a roof; a roof has one a person shows. */
export function wayUpSet(
  document: StudioDocument,
  roof: string,
  at: GroundPoint,
  id: string,
): StudioDocument {
  const panels = panelsOf(document);
  const waysUp = panels.safety.waysUp.filter((way) => way.on !== roof);
  return {
    ...document,
    panels: {
      ...panels,
      safety: { ...panels.safety, waysUp: [...waysUp, { id, on: roof, at: savedPoint(at) }] },
    },
  };
}

/** The design with a roof left with no panels on purpose: the studio no longer asks for it. */
export function roofLeftEmpty(
  document: StudioDocument,
  roof: string,
  kind: PanelKind,
): StudioDocument {
  const panels = panelsOf(document);
  const kinds = panels.kinds.length === 0 ? [kind] : panels.kinds;
  const setup: PanelSetup = {
    on: roof,
    kind: (kinds[0] as PanelKind).id,
    hold: 'blocks',
    want: { count: 0, setBy: 'person' },
    none: true,
  };
  const setups = [...panels.setups.filter(({ on }) => on !== roof), setup];
  return { ...document, panels: { ...panels, kinds, setups } };
}

/**
 * The design with more panels beside those it has; `null` past the most it holds. A row that is a copy
 * names the row it copies, by id, at its own place in `copyOf`: the copy takes that row's steel.
 */
export function rowsAdded(
  document: StudioDocument,
  rows: readonly PanelRow[],
  kind: PanelKind,
  copyOf: readonly string[] = [],
): StudioDocument | null {
  const named = kindNamed(document, kind);
  if (named === null) return null;
  const panels = panelsOf(named);
  const next = [...panels.rows, ...rows];
  if (next.length > PANEL_ROWS_MAX) return null;
  const copies = rows.flatMap((row, i) => {
    const of = copyOf[i];
    return of === undefined ? [] : [{ row: row.id, of }];
  });
  return steelCopied(document, { ...named, panels: { ...panels, rows: next } }, copies);
}

/** The design with some of its rows moved: each stands where its own id says. */
export function rowsMoved(document: StudioDocument, moved: readonly PanelRow[]): StudioDocument {
  const panels = panelsOf(document);
  const now = new Map(moved.map((row) => [row.id, row]));
  return {
    ...document,
    panels: { ...panels, rows: panels.rows.map((row) => now.get(row.id) ?? row) },
  };
}

/** The design without some of its rows. */
export function rowsGone(document: StudioDocument, gone: ReadonlySet<string>): StudioDocument {
  const panels = panelsOf(document);
  const rows = panels.rows.filter((row) => !gone.has(row.id));
  return rows.length === panels.rows.length
    ? document
    : { ...document, panels: { ...panels, rows } };
}
