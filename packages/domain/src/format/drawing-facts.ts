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
  'signs',
] as const;
export type StandardAbout = (typeof STANDARD_ABOUT)[number];

/** The standards of one thing, each by its own name. */
export interface MarketStandard {
  readonly about: StandardAbout;
  readonly names: readonly string[];
}

/** What a market's law and its standard for danger plates ask of the signs on a site. */
export interface MarketSigns {
  /** Past these volts a danger plate has the skull too. */
  readonly skullPastV: number;
  /** A label on the pipe of a solar DC cable every so many metres: ours, for no standard we read gives a number. */
  readonly cableEachM: number;
  /** The word for danger that every plate of the country has. */
  readonly danger: readonly string[];
  /**
   * The same word in the language of an area, by the area's code. An area that is not here has a language whose word
   * no standard of ours gives: the sheet then asks for it.
   */
  readonly dangerIn: Readonly<Record<string, string>>;
}

export interface DrawingMarketFacts {
  /** In the order the cover lists them. */
  readonly standards: readonly MarketStandard[];
  readonly signs: MarketSigns;
}

/** For a pack stored before its market said any of it, and what India's own starts from. */
const PLAIN_SIGNS: MarketSigns = {
  ...{ skullPastV: 250, cableEachM: 5 },
  danger: ['DANGER'],
  dangerIn: {},
};

const HINDI = 'ख़तरा';
/** Hindi is the language of these areas: the plate has its word already. */
const HINDI_AREAS = [
  ...['IN-BR', 'IN-CG', 'IN-CH', 'IN-DL', 'IN-HP', 'IN-HR', 'IN-JH', 'IN-MP', 'IN-RJ', 'IN-UK'],
  ...['IN-UP', 'IN-AN'],
];

/**
 * India. The numbers and the years are those of the Bureau of Indian Standards' own list; the panel by the sea, the
 * lightning, the steel and the boxes as the ministry's technical rules for rooftop plants name them (MNRE, PM Surya
 * Ghar guidelines, Annexure 3, 7 June 2024). The signs: the volts by the CEA safety rules of 2023, regulation 20; the
 * words for danger by IS 2551: 1982, figure 1 and appendix B, which has none for Telugu, Kannada, Gujarati, Konkani
 * and the languages of the north-east.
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
    { about: 'signs', names: ['IS 2551: 1982'] },
  ],
  signs: {
    ...PLAIN_SIGNS,
    danger: [HINDI, 'DANGER'],
    dangerIn: {
      ...Object.fromEntries(HINDI_AREAS.map((area) => [area, HINDI])),
      'IN-JK': 'خطرہ',
      'IN-KL': 'അപായം',
      'IN-LD': 'അപായം',
      'IN-MH': 'धोका',
      'IN-OD': 'ବିପଦ',
      'IN-PB': 'ਖ਼ਤਰਾ',
      'IN-PY': 'அபாயம்',
      'IN-TN': 'அபாயம்',
      'IN-TR': 'বিপদ',
      'IN-WB': 'বিপদ',
    },
  },
};

const isAbout = (about: string): about is StandardAbout =>
  STANDARD_ABOUT.some((known) => known === about);

const DANGER_WORD = z.string().min(1).max(40);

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
  signs: z
    .object({
      skullPastV: z.number().positive(),
      cableEachM: z.number().positive(),
      danger: z.array(DANGER_WORD).min(1).max(4).readonly(),
      dangerIn: z.record(z.string().min(1).max(12), DANGER_WORD).readonly(),
    })
    .default(PLAIN_SIGNS),
}) satisfies z.ZodType<DrawingMarketFacts, z.ZodTypeDef, unknown>;
