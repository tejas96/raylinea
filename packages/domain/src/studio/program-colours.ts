import type { RoofSwatch } from './roof-look-kinds';

/** What a part looks like. A roof has the colour that it is sold in. */
export const PROGRAM_COLOURS = [
  ...(['wall', 'glass', 'panel', 'steel', 'concrete'] as const),
  ...(['trunk', 'crown', 'thing', 'airy', 'equipment', 'walkway'] as const),
] as const;
export type ProgramColour = (typeof PROGRAM_COLOURS)[number] | `roof_${RoofSwatch}`;

/** Each as `#RRGGBB`: the theme's, handed in by the maker's caller. */
export type ProgramColours = Readonly<Record<ProgramColour, string>>;

/** Drawn see-through: the sun gets by it, as by a fence or a sheet of glass. */
export const SEE_THROUGH: ReadonlySet<ProgramColour> = new Set<ProgramColour>([
  'airy',
  'glass',
  'roof_glass',
  'roof_clear',
]);
