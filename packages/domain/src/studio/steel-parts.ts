/**
 * What Parts names: every part of the steel a yard, a workshop or a site buys, each in
 * the group it is read under. A part stands as one line for each size it comes in. The civil group's
 * quantities carry no price.
 */

/**
 * The bars, each code its place in this list. A code never changes once given: a new kind goes at the
 * end. `long` is a long bar of a sideways row lying on the legs; `rail` a short rail up its tilt;
 * `cross` a brace front to back on one line; `knee` a walk-under frame's short brace. `roof_rail`,
 * `short_rail` and `under_rail` are the sloped roofs' (`steel-maker-roof.ts`); `cable` is a cable
 * frame's line. The steel maker codes them
 * (`steel-maker-kinds.ts`).
 */
export const STEEL_BAR_KINDS = [
  'leg',
  'rafter',
  'purlin',
  'long',
  'rail',
  'brace',
  'cross',
  'knee',
  'beam',
  'base',
  'rod',
  'shield',
  'roof_rail',
  'short_rail',
  'under_rail',
  'cable',
  'post',
] as const;
export type SteelBarKind = (typeof STEEL_BAR_KINDS)[number];

/** What a table stands on: its legs, or a pergola's posts. */
export const STEEL_LEG_KINDS: readonly SteelBarKind[] = ['leg', 'post'];

/**
 * The bars the panels or the whole table lie along, by their code: every frame has some, and from far they
 * alone say there is steel, so a site too big to draw whole shows these on every table (`STEEL_DRAW`).
 */
const LYING: readonly SteelBarKind[] = [
  'purlin',
  'long',
  'rail',
  'base',
  'roof_rail',
  'short_rail',
  'under_rail',
  'cable',
];
export const STEEL_LYING_BARS: ReadonlySet<number> = new Set(
  LYING.map((kind) => STEEL_BAR_KINDS.indexOf(kind)),
);

export const STEEL_PART_GROUPS = ['steel', 'buy', 'feet', 'fixings', 'more', 'civil'] as const;
export type SteelPartGroup = (typeof STEEL_PART_GROUPS)[number];

/** Each part, by the group it stands in. */
const PARTS = {
  steel: [
    'leg',
    'rafter',
    'purlin',
    'long',
    'rail',
    'brace',
    'cross',
    'knee',
    'beam',
    'base',
    'post',
    'roof_rail',
    'short_rail',
    'under_rail',
    'cable',
    'leg_cleat',
    'cleat',
    'joint_plate',
    'sleeve',
    'beam_joint',
    'kit',
  ],
  /** Whole stock bars by section, and the pieces longer than a bar, bought at their own length. */
  buy: ['stock', 'over'],
  feet: [
    'plate',
    'weld',
    'block',
    'ballast',
    'cap',
    'mat',
    'j_bolt',
    'anchor',
    'cast_plate',
    'roof_foot',
    'flashing',
    'hook',
    'bracket',
    'seam_clamp',
    'screw',
    'purlin_screw',
    'j_hook',
    'coach_screw',
    'sealing_washer',
    'epdm_pad',
    'hanger',
    'hanger_resin',
    'line_anchor',
  ],
  fixings: [
    'bolt',
    'plate_washer',
    'crush_sleeve',
    'mid_clamp',
    'end_clamp',
    'end_clamp_any',
    'nylon_washer',
  ],
  more: [
    'shield',
    'shield_screw',
    'clip',
    'earth',
    'rod',
    'edge_flashing',
    'tray',
    'gutter',
    'downpipe',
    'rain_sheet',
  ],
  civil: ['concrete', 'bonding', 'grout', 'shuttering', 'tie_bars'],
} as const satisfies Readonly<Record<SteelPartGroup, readonly string[]>>;

export type SteelPartName = (typeof PARTS)[SteelPartGroup][number];

export const STEEL_PART_NAMES: readonly SteelPartName[] = STEEL_PART_GROUPS.flatMap(
  (group) => PARTS[group],
);

/** The group a part is read under. */
export const steelPartGroupOf = (part: SteelPartName): SteelPartGroup =>
  STEEL_PART_GROUPS.find((group) => (PARTS[group] as readonly SteelPartName[]).includes(part)) ??
  'more';

/** One line of what the steel takes: a part, its size as the trade writes it, and how many. */
export interface SteelPartLine {
  readonly part: SteelPartName;
  /** Never translated: `C 70 × 40 × 15 × 2.0`, `150 × 150 × 5`, `M12 × 300`; `null` with none. */
  readonly size: string | null;
  /** How many, or how much in `unit`; `null`: not known here, for the frame maker or the engineer to give. */
  readonly count: number | null;
  readonly unit: 'm' | 'm²' | 'm³' | 'L' | null;
}

/**
 * What holds a steel up, counted: its legs, the rails on its roof, and what a rail-less one's panels
 * clamp to, its brackets on a sheet's ribs or its clamps on the seams.
 */
export interface SteelHoldsCounted {
  readonly legs: number;
  readonly rails: number;
  readonly brackets: number;
  readonly seamClamps: number;
  /** Every bar and small part it has: with none it has no steel; with some it may hang on its neighbour's legs. */
  readonly parts: number;
}

/** The same as a screen shows it: `null` while a count is worked out. */
export type SteelHoldsShown = { readonly [Kind in keyof SteelHoldsCounted]: number | null };

/**
 * Seen from the back of its web, the way its section's height stands up, a piece runs from its first end at the left
 * to its other end at the right. `web`: its tall side; `top` and `under`: its two narrow sides; `face`: the flat of an
 * angle or a plate. A leg's height stands along the ground, so its `top` is the narrow side that way.
 */
export type HoleSide = 'web' | 'top' | 'under' | 'face';
