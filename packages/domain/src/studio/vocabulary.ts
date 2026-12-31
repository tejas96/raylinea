/**
 * The design studio's own words. The studio is a box other products can use:
 * nothing in this folder names a lead, a customer, a proposal
 * or a project, and dependency-cruiser refuses the import.
 */

/** Where the panels go: on a building, or on open land. A site can carry a design of each. */
export const DESIGN_MOUNTS = ['roof', 'ground'] as const;
export type DesignMount = (typeof DESIGN_MOUNTS)[number];

/**
 * Where a design stands. Only a draft exists: how its signs stand is read from their log (`signOffOf`), never from
 * here. More may join this list, so a reader keeps a fallback for a status it does not know.
 */
export const DESIGN_STATUSES = ['draft'] as const;
export type DesignStatus = (typeof DESIGN_STATUSES)[number];

/**
 * Why the studio refuses an act. `host_closed`: the record the host hangs the design on takes no
 * new work — in Raylinea, a closed lead. `roofs_off_site`: the pin moved to another site, which
 * leaves the roofs drawn behind; the save waits until the person agrees they go (`site-moved.ts`).
 * `site_changed`: someone saved the site after the form that sends this save opened (`SiteSeen`).
 * `no_panels`: a design with none makes no proposal.
 */
export const DESIGN_ACT_REFUSALS = [
  'host_closed',
  'roofs_off_site',
  'site_changed',
  'no_panels',
] as const;
export type DesignActRefusal = (typeof DESIGN_ACT_REFUSALS)[number];

/** The two signs of a design: whoever checked its steel, and whoever checked its wiring. One person may give both. */
export const DESIGN_SIGN_KINDS = ['steel', 'electric'] as const;
export type DesignSignKind = (typeof DESIGN_SIGN_KINDS)[number];

/** The drawings of a set, in the order they are bound. G: general; E: electrical; S: structure. */
export const DRAWING_CODES = [
  ...(['G-01', 'G-02', 'G-03', 'G-04', 'G-05', 'G-06'] as const),
  ...(['E-01', 'E-02', 'E-03', 'E-04', 'E-05', 'E-06', 'E-07', 'E-08'] as const),
  ...(['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06', 'S-07'] as const),
] as const;
export type DrawingCode = (typeof DRAWING_CODES)[number];

/** Whether a design has what a sign of this kind is of: steel under its panels, or its wiring. */
export const hasToSign = (
  kind: DesignSignKind,
  {
    steel,
    wiring,
  }: { readonly steel?: { readonly rows: readonly unknown[] }; readonly wiring?: object },
): boolean => (kind === 'steel' ? (steel?.rows.length ?? 0) > 0 : wiring !== undefined);

/** The parts of a design that a list of changes names, in the order the steps come. */
export const DESIGN_CHANGE_PARTS = [
  'place',
  'supply',
  'roofs',
  'objects',
  'rows',
  'panels_round',
  'steel_rows',
  'walks',
  'steel_round',
  'inverters',
  'batteries',
  'strings',
  'wiring_round',
] as const;
export type DesignChangePart = (typeof DESIGN_CHANGE_PARTS)[number];

const SITE_PARTS: ReadonlySet<string> = new Set<DesignChangePart>(['place', 'supply']);
/** Whether a part comes from the site and not from the drawing: an older drawing does not bring it back. */
export const isPartOfSite = (part: string): boolean => SITE_PARTS.has(part);

export const DESIGN_CHANGE_HOWS = ['added', 'gone', 'changed'] as const;
export type DesignChangeHow = (typeof DESIGN_CHANGE_HOWS)[number];

/** So many things of one part are new, gone, or not as they were. */
export interface DesignChange {
  readonly part: DesignChangePart;
  readonly how: DesignChangeHow;
  readonly count: number;
}

/**
 * Why a sign, a send back or an ask is refused. `member`: the person it goes to left the company or may not do
 * it. `day`: a sign of a day that has not come. `paper`: the signed paper is not one of this design's files.
 * `nothing`: the design has no steel, or no wiring, to sign.
 */
export const DESIGN_SIGN_REFUSALS = ['member', 'day', 'paper', 'nothing'] as const;
export type DesignSignRefusal = (typeof DESIGN_SIGN_REFUSALS)[number];

/** A name, a qualification or a licence number, as the engineer writes it. */
export const SIGNER_TEXT_MAX = 80;
/** What must change, or what the engineer is asked to look at. */
export const SIGN_NOTE_MAX = 500;
/** The lines a person ticked before a sign, and one line of them. */
export const SIGN_TICKS_MAX = 200;
export const SIGN_TICK_TEXT_MAX = 300;

/** A site name is a short label a person reads on a card and in the studio's bar. */
export const SITE_NAME_MAX = 40;

/**
 * The helpers that guide a corner while a roof is drawn or changed: Square
 * (square corners and parallel edges), Line up (guides to earlier corners) and Buildings (snaps to
 * building edges and the design's other roofs). Each is on at first; a person turns one off, and
 * the pick follows them to every device.
 */
export const STUDIO_HELPERS = ['square', 'line_up', 'buildings'] as const;
export type StudioHelper = (typeof STUDIO_HELPERS)[number];

/** Whether a helper name is one this build knows: an unknown one is kept, and helps nothing. */
export function isStudioHelper(name: string): name is StudioHelper {
  return (STUDIO_HELPERS as readonly string[]).includes(name);
}

/**
 * How a person sets a number (*Values*): by the slider first, or in a box to type.
 * The pick is the person's and follows them to every device.
 */
export const NUMBER_ENTRIES = ['slider', 'box'] as const;
export type NumberEntry = (typeof NUMBER_ENTRIES)[number];
