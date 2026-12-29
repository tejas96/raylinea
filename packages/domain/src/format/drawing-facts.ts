import { z } from 'zod';

/** What a market writes on the drawings of a design. */

/** What a standard is about: the cover names those of what the design has. */
export const STANDARD_ABOUT = [
  'panel',
  'panel_by_sea',
  'inverter',
  'dc_cable',
  'ac_cable',
  'breakers',
  'string_fuse',
  'surge',
  'laying',
  'earth',
  'lightning',
  'steel',
  'wind',
  'quake',
  'boxes',
  'safety_law',
  'grid_law',
] as const;
export type StandardAbout = (typeof STANDARD_ABOUT)[number];

/** The standards of one thing, each by its own name. */
export interface MarketStandard {
  readonly about: StandardAbout;
  readonly names: readonly string[];
}

export interface DrawingMarketFacts {
  /** In the order the cover lists them. */
  readonly standards: readonly MarketStandard[];
}

/**
 * India. The numbers and the years are those of the Bureau of Indian Standards' own list; the panel by the sea, the
 * lightning, the steel and the boxes as the ministry's technical rules for rooftop plants name them (MNRE, PM Surya
 * Ghar guidelines, Annexure 3, 7 June 2024).
 */
export const IN_DRAWING_FACTS: DrawingMarketFacts = {
  standards: [
    { about: 'panel', names: ['IS 14286: 2023', 'IS/IEC 61730-1 and -2', 'IS 17210-1'] },
    { about: 'panel_by_sea', names: ['IS/IEC 61701'] },
    {
      about: 'inverter',
      names: ['IS 16221-2: 2015', 'IS 16169: 2019', 'IS/IEC 61683', 'IS 17980: 2022'],
    },
    { about: 'dc_cable', names: ['IS 17293: 2020'] },
    { about: 'ac_cable', names: ['IS 694: 2010', 'with armour IS 1554-1: 1988'] },
    { about: 'breakers', names: ['IS/IEC 60947'] },
    { about: 'string_fuse', names: ['IS/IEC 60269-6'] },
    { about: 'surge', names: ['IS 16463-11: 2016'] },
    { about: 'laying', names: ['IS 732: 2019', 'IS 1255: 1983'] },
    { about: 'earth', names: ['IS 3043: 2018'] },
    { about: 'lightning', names: ['IS/IEC 62305-1 to -4', 'or NFC 17-102'] },
    { about: 'steel', names: ['IS 2062', 'IS 4759'] },
    { about: 'wind', names: ['IS 875-3: 2015'] },
    { about: 'quake', names: ['IS 1893-1: 2016'] },
    { about: 'boxes', names: ['IEC 60529: IP 65 outside, IP 54 inside'] },
    { about: 'safety_law', names: ['CEA safety rules, 2023'] },
    { about: 'grid_law', names: ['CEA rules for joining the grid, 2013, changed 2019'] },
  ],
};

const isAbout = (about: string): about is StandardAbout =>
  STANDARD_ABOUT.some((known) => known === about);

/** `pack.formats.drawings` as a row stores it. A standard of a thing a later release adds is left out. */
export const DRAWING_FACTS_SCHEMA = z.object({
  standards: z
    .array(
      z.object({
        about: z.string().min(1).max(40),
        names: z.array(z.string().min(1).max(120)).min(1).max(12),
      }),
    )
    .max(60)
    .default([])
    .transform((rows): readonly MarketStandard[] =>
      rows.flatMap(({ about, names }) => (isAbout(about) ? [{ about, names }] : [])),
    ),
}) satisfies z.ZodType<DrawingMarketFacts, z.ZodTypeDef, unknown>;
