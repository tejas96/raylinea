/** When a number starts from one again. */
export const NUMBER_RESTARTS = ['never', 'moneyYear'] as const;
export type NumberRestart = (typeof NUMBER_RESTARTS)[number];

/** How the numbers of one kind of paper look. */
export interface NumberFormat {
  /** `INV/{year}/{number}`: `{year}` is the money year and `{number}` the running number. */
  readonly pattern: string;
  /** The running number is filled up with zeros to this many digits. */
  readonly digits: number;
  readonly restarts: NumberRestart;
}

interface NumberKindLine {
  readonly start: NumberFormat;
  /** What it begins with where the market's pack names no letters of its own. */
  readonly letters: string;
  /** Its number has to keep the market's rule for a tax paper. */
  readonly isTaxPaper: boolean;
}

const yearly = (letters: string, isTaxPaper = false): NumberKindLine => ({
  start: { pattern: `${letters}/{year}/{number}`, digits: 4, restarts: 'moneyYear' },
  letters,
  isTaxPaper,
});

/** The kinds of paper with numbers of their own, by permanent name. Their words are `numberKind.<name>`. */
export const NUMBER_KINDS = {
  quote: yearly('QT'),
  proposal: yearly('PRO'),
  project: {
    start: { pattern: 'PRJ-{number}', digits: 4, restarts: 'never' },
    letters: 'PRJ',
    isTaxPaper: false,
  },
  proforma: yearly('PF'),
  invoice: yearly('INV', true),
  creditNote: yearly('CN', true),
  receipt: yearly('RC'),
} as const satisfies Readonly<Record<string, NumberKindLine>>;

export type NumberKind = keyof typeof NUMBER_KINDS;
export const ALL_NUMBER_KINDS = Object.keys(NUMBER_KINDS) as readonly NumberKind[];

const LINES: Readonly<Record<NumberKind, NumberKindLine>> = NUMBER_KINDS;

export function isNumberKind(name: string): name is NumberKind {
  return Object.hasOwn(NUMBER_KINDS, name);
}

/** How a kind is numbered until the company changes it. `letters` are the market's own, by kind. */
export function startFormatOf(
  kind: NumberKind,
  letters: Readonly<Record<string, string>>,
): NumberFormat {
  const { start, letters: usual } = LINES[kind];
  const own = letters[kind];
  return own === undefined ? start : { ...start, pattern: start.pattern.replace(usual, own) };
}

export function isTaxPaper(kind: NumberKind): boolean {
  return LINES[kind].isTaxPaper;
}
