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
  /** Its number has to keep the market's rule for a tax paper. */
  readonly isTaxPaper: boolean;
}

const yearly = (prefix: string, isTaxPaper = false): NumberKindLine => ({
  start: { pattern: `${prefix}/{year}/{number}`, digits: 4, restarts: 'moneyYear' },
  isTaxPaper,
});

/** The kinds of paper with numbers of their own, by permanent name. Their words are `numberKind.<name>`. */
export const NUMBER_KINDS = {
  quote: yearly('QT'),
  proposal: yearly('PRO'),
  project: {
    start: { pattern: 'PRJ-{number}', digits: 4, restarts: 'never' },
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

export function startFormatOf(kind: NumberKind): NumberFormat {
  return LINES[kind].start;
}

export function isTaxPaper(kind: NumberKind): boolean {
  return LINES[kind].isTaxPaper;
}
