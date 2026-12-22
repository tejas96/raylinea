import * as Lucide from './ShellGlyph.lucide';

/*
 * The icon module's second half (`ShellGlyph.icons.ts` grew past one file): the shapes Lucide lacks for
 * the steel under the panels and the wiring, drawn in its style for those steps' tools, rows and notes, one
 * shape for each thing. `SHELL_GLYPHS` holds them with the rest; nothing draws them but by name.
 */

/** A post standing on its plate, with a plus: a leg added. */
const PostPlusIcon = Lucide.createLucideIcon({
  name: 'post-plus',
  node: [
    ['path', { d: 'M10 6v11', key: 'post' }],
    ['path', { d: 'M5 20h10', key: 'ground' }],
    ['path', { d: 'M7 17h6v3H7z', key: 'plate' }],
    ['path', { d: 'M19 3v6M16 6h6', key: 'plus' }],
  ],
});

/** A slab seen from above, its two joints and a drain: a roof's floor. */
const SlabIcon = Lucide.createLucideIcon({
  name: 'slab',
  node: [
    ['path', { d: 'M3 7h18v10H3z', key: 'slab' }],
    ['path', { d: 'M9 7v10M15 7v10', key: 'joints' }],
    ['circle', { cx: '12', cy: '12', r: '1.6', key: 'drain' }],
  ],
});

/** A paint roller: a coat laid on a floor. */
const RollerIcon = Lucide.createLucideIcon({
  name: 'roller',
  node: [
    ['rect', { x: '3', y: '3', width: '15', height: '6', rx: '1.5', key: 'roller' }],
    ['path', { d: 'M18 6h2.5v5.5H11V14', key: 'arm' }],
    ['rect', { x: '9.5', y: '14', width: '3', height: '7', rx: '1', key: 'handle' }],
  ],
});

/** A square with a dot at each corner and a line across: legs seen from straight above. */
const DotsSquareIcon = Lucide.createLucideIcon({
  name: 'dots-square',
  node: [
    ['rect', { x: '3.5', y: '3.5', width: '17', height: '17', rx: '2', key: 'square' }],
    ['path', { d: 'M8 8h.01M16 8h.01M8 16h.01M16 16h.01', key: 'dots' }],
    ['path', { d: 'M8 12h8', key: 'line' }],
  ],
});

/** A six-sided nut round its hole: a bolt. */
const NutIcon = Lucide.createLucideIcon({
  name: 'nut',
  node: [
    ['path', { d: 'M12 2.5 20.2 7.25v9.5L12 21.5l-8.2-4.75v-9.5z', key: 'nut' }],
    ['circle', { cx: '12', cy: '12', r: '3.2', key: 'hole' }],
  ],
});

/** A post on a flat plate with two bolts: a leg's foot. */
const PostPlateIcon = Lucide.createLucideIcon({
  name: 'post-plate',
  node: [
    ['path', { d: 'M3 17l9 4 9-4-9-4z', key: 'plate' }],
    ['path', { d: 'M7.5 16.5h.01M16.5 16.5h.01', key: 'bolts' }],
    ['path', { d: 'M12 15V4', key: 'post' }],
  ],
});

/** A rod on its own foot with a spark at its tip: a lightning rod. */
const RodIcon = Lucide.createLucideIcon({
  name: 'rod',
  node: [
    ['path', { d: 'M12 6v11', key: 'rod' }],
    ['path', { d: 'M7 21h10', key: 'ground' }],
    ['path', { d: 'M9.5 17h5v4h-5z', key: 'foot' }],
    ['path', { d: 'M14 2l-2.5 3.5h3L12 9', key: 'spark' }],
  ],
});

/** A frame seen from its side: a sloped bar on a short leg and a tall one, each on its plate. */
const FrameSideIcon = Lucide.createLucideIcon({
  name: 'frame-side',
  node: [
    ['path', { d: 'M3 9.5 20 5', key: 'bar' }],
    ['path', { d: 'M6 9v10M17 6v13', key: 'legs' }],
    ['path', { d: 'M3.5 19h5M14.5 19h5', key: 'plates' }],
  ],
});

/** A person standing under a sloped frame: the walk under the panels. */
const PersonUnderIcon = Lucide.createLucideIcon({
  name: 'person-under',
  node: [
    ['path', { d: 'M2 8 22 4', key: 'bar' }],
    ['path', { d: 'M5 8v12M19 5v15', key: 'legs' }],
    ['circle', { cx: '12', cy: '11', r: '1.6', key: 'head' }],
    ['path', { d: 'M12 13v4l-1.6 3M12 17l1.6 3', key: 'body' }],
  ],
});

/** A hand's signature over its line: signed by a person. */
const SignatureIcon = Lucide.createLucideIcon({
  name: 'signature',
  node: [
    ['path', { d: 'M3 17c3-8 5-10 6-8s-3 8-1 8 3-5 5-5 0 4 2 4 2-1 3-2', key: 'hand' }],
    ['path', { d: 'M3 21h18', key: 'line' }],
  ],
});

/** The steel's own shapes, each named for what it draws; `SHELL_GLYPHS` holds them with the rest. */
/** Four panels joined by one line: panels on a string (the Wiring step). */
const StringIcon = Lucide.createLucideIcon({
  name: 'string',
  node: [
    ['rect', { x: '2', y: '4', width: '8', height: '6', rx: '1', key: 'first' }],
    ['rect', { x: '14', y: '4', width: '8', height: '6', rx: '1', key: 'second' }],
    ['rect', { x: '2', y: '14', width: '8', height: '6', rx: '1', key: 'third' }],
    ['rect', { x: '14', y: '14', width: '8', height: '6', rx: '1', key: 'last' }],
    ['path', { d: 'M6 7h12v5H6v5h12', key: 'line' }],
  ],
});

export const STEEL_GLYPHS = {
  /** A square with a dot at each corner: legs seen from straight above (the leg plan). */
  'dots-square': DotsSquareIcon,
  /** A frame seen from its side: a frame of steel, as a company keeps one. */
  'frame-side': FrameSideIcon,
  /** A six-sided nut: a bolt. */
  nut: NutIcon,
  /** A person under a sloped frame: the walk under the panels. */
  'person-under': PersonUnderIcon,
  /** A post on a flat plate: a leg's foot. */
  'post-plate': PostPlateIcon,
  /** A post on its plate, with a plus: a leg added (the Structure step's *Add leg*). */
  'post-plus': PostPlusIcon,
  /** A paint roller: a coat or paint on a floor. */
  roller: RollerIcon,
  /** A rod on its foot with a spark: a lightning rod. */
  rod: RodIcon,
  /** A signature over its line: what a person signs. */
  signature: SignatureIcon,
  /** A slab with its joints and a drain: a roof's floor. */
  slab: SlabIcon,
  /** Panels joined one after the other: a string. */
  string: StringIcon,
} as const;
