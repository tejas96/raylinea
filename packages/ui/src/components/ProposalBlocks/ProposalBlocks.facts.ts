import type { TranslatedText } from '@raylinea/contracts';
import {
  type BankDetails,
  type ComponentCategory,
  type ComponentLine,
  isDesignPart,
  type ProposalCover,
  type ProposalPhase,
  type ProvenanceTier,
  STATED_FIGURE_TIER,
  sectionCountOf,
} from '@raylinea/domain';
import type { MarketFormat } from '../../utils/format';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';
import type {
  ProposalPartsWords,
  ProposalTimelineWords,
  ProposalTrackRecordWords,
} from './ProposalBlocks.parts.types';
import type { BlockFigure } from './ProposalBlocks.views';

/**
 * What the blocks of the company's own facts draw — the parts, the timeline, the track record and
 * the bank account — read out of the field set as the server holds it. Both platform halves read
 * the same view.
 */

/** The glyph each category draws on its tile. */
const CATEGORY_GLYPH: Readonly<Record<ComponentCategory, ShellGlyphName>> = {
  panel: 'solar-panel',
  inverter: 'inverter',
  cable: 'link',
  electrical: 'bolt',
  structure: 'layers',
  battery: 'battery',
};

export interface BrandView {
  /** Whose mark stands before the name. */
  readonly brand: string;
  /** What is read: the brand, with how many where the design has several. */
  readonly name: string;
  /** What stands before it: the customer gets it beside the one before, or in its place. */
  readonly after: 'and' | 'or' | null;
}

export interface PartKindView {
  readonly category: ComponentCategory;
  readonly glyph: ShellGlyphName;
  readonly name: TranslatedText;
  /** How many, in words, for a category that carries a count. */
  readonly count: TranslatedText | null;
  /** The brands listed; empty while nothing is picked. */
  readonly brands: readonly BrandView[];
  /** What prints for the first brand; of the design's own, for each that prints another. */
  readonly details: readonly string[];
  // biome-ignore lint/plugin/copy-prop-type: a line's one sentence for the customer, as the company typed it
  readonly description: string | null;
  /** The certification scheme the first brand holds, all of the design's where they are the design's. */
  readonly flag: string | null;
}

/** The brands of a section: the design's are all in the system, and one a person picks stands in their place. */
function brandViews(lines: readonly ComponentLine[]): readonly BrandView[] {
  const several = lines.filter(isDesignPart).length > 1;
  return lines.map((line, at) => {
    const designed = isDesignPart(line);
    const beside = designed && lines.slice(0, at).some(isDesignPart);
    return {
      brand: line.brand,
      name:
        several && designed && line.count !== null ? `${line.count} × ${line.brand}` : line.brand,
      after: at === 0 ? null : beside ? 'and' : 'or',
    };
  });
}

/** What prints under the brands: once where it is the same for all, else by its brand. */
function detailsOf(said: readonly ComponentLine[], words: ProposalPartsWords): readonly string[] {
  const each = said.flatMap((line) => {
    const detail = words.detail(line);
    return detail === null ? [] : [{ brand: line.brand, detail }];
  });
  const [first] = each;
  if (first === undefined) return [];
  return each.every(({ detail }) => detail === first.detail)
    ? [first.detail]
    : each.map(({ brand, detail }) => `${brand}: ${detail}`);
}

/** One kind per category the proposal must fill, in the order the step and the document draw them. */
export function partKindViews(
  categories: readonly ComponentCategory[],
  components: readonly ComponentLine[],
  words: ProposalPartsWords,
): readonly PartKindView[] {
  return categories.map((category) => {
    const lines = components.filter((line) => line.category === category);
    const first = lines[0];
    const designed = lines.filter(isDesignPart);
    const said = designed.length === 0 ? lines.slice(0, 1) : designed;
    const scheme = said[0]?.certifications[0]?.scheme;
    const held = said.every(({ certifications }) => certifications[0]?.scheme === scheme);
    const count = sectionCountOf(lines);
    return {
      category,
      glyph: CATEGORY_GLYPH[category],
      name: words.kind(category),
      count: count === null ? null : words.count(category, count),
      brands: brandViews(lines),
      details: detailsOf(said, words),
      description: first?.description ?? null,
      flag: scheme === undefined || !held ? null : words.scheme(scheme),
    };
  });
}

/** No more is said of the kind than who makes it. */
const isBrief = ({ details, description, flag }: PartKindView): boolean =>
  details.length === 0 && description === null && flag === null;
/** So many brief kinds stand side by side. */
const BESIDE = 3;

/** The kinds row by row. `tight`: the page holds pictures too, and the brief ones share a row. */
export function partRows(
  kinds: readonly PartKindView[],
  tight: boolean,
): readonly (readonly PartKindView[])[] {
  const rows: PartKindView[][] = [];
  for (const kind of kinds) {
    const last = rows.at(-1);
    if (tight && last !== undefined && last.length < BESIDE && [...last, kind].every(isBrief)) {
      last.push(kind);
    } else rows.push([kind]);
  }
  return rows;
}

/** What a row of a tight page takes in height: its rule and its name, then each line of brands or facts. */
const TIGHT_ROW = 42;
const TIGHT_LINE = 24;
/** So many brands stand on one line. */
const BRANDS_ON_A_LINE = 3;

const linesOf = ({ brands, details, description }: PartKindView): number =>
  Math.max(1, Math.ceil(brands.length / BRANDS_ON_A_LINE)) +
  details.length +
  (description === null ? 0 : 1);

/** The side of the code on the page: 26 mm on A4, which a phone reads at arm's length. */
export const SCAN_SIDE = 100;
/** What it takes of a page that holds pictures too: itself, and the gap to the parts over it. */
export const SCAN_ROOM = 122;

/** The height the kinds take on a page that holds pictures too, `more` rows of one line under them. */
export function tightPartsHeight(kinds: readonly PartKindView[], more: number): number {
  const rows = partRows(kinds, true).map((row) => Math.max(...row.map(linesOf)));
  const lines = rows.reduce((sum, each) => sum + each, more);
  return (rows.length + more) * TIGHT_ROW + lines * TIGHT_LINE;
}

export interface PhaseView {
  // biome-ignore lint/plugin/copy-prop-type: a step's name, as the company wrote it
  readonly title: string;
  // biome-ignore lint/plugin/copy-prop-type: a step's sentence, as the company wrote it
  readonly note: string;
  /** Absent where the step states no days: none is printed. */
  readonly duration: TranslatedText | null;
}

export function phaseViews(
  phases: readonly ProposalPhase[],
  words: ProposalTimelineWords,
): readonly PhaseView[] {
  return phases.map((phase) => ({
    title: phase.name,
    note: phase.description,
    duration: phase.durationDays === null ? null : words.days(phase.durationDays),
  }));
}

export interface RecordCell {
  readonly figure: BlockFigure;
  readonly name: TranslatedText;
  /** A power figure carried onto the proposal states its tier; a count carries none. */
  readonly tier?: ProvenanceTier;
}

/** The track record's counts, each over its words; a count the company has not given is left out. */
export function recordCells(
  record: ProposalCover,
  words: ProposalTrackRecordWords,
  format: MarketFormat,
): readonly RecordCell[] {
  const cells: readonly (readonly [number | null, TranslatedText, ProvenanceTier?])[] = [
    [record.totalCapacityInstalledKw, words.installedKw, STATED_FIGURE_TIER],
    [record.happyCustomers, words.customers],
    [record.citiesServed, words.cities],
  ];
  return cells.flatMap(([count, name, tier]) =>
    count === null
      ? []
      : [
          {
            figure: { value: count, text: format.number(count, { maximumFractionDigits: 0 }) },
            name,
            ...(tier === undefined ? {} : { tier }),
          },
        ],
  );
}

/** The routing identifier with the market's own name for it — `IFSC HDFC0001234`. */
export function bankRouting(bank: BankDetails, format: MarketFormat): string {
  return `${format.pack.bankRoutingLabel} ${bank.bankRoutingIdentifier}`;
}

/** How many of an account number's last digits the builder shows; the rest are dots. */
const ACCOUNT_DIGITS_SHOWN = 4;

/**
 * The account number as this surface shows it: the customer's document prints it whole
 * — they pay into it — while the person building sees its last digits alone, on a phone others may
 * look at. Presentation only: the number itself is never changed.
 */
export function accountShown(accountNumber: string, mode: 'app' | 'paper' | 'link'): string {
  if (mode !== 'app' || accountNumber.length <= ACCOUNT_DIGITS_SHOWN) return accountNumber;
  return `••••${accountNumber.slice(-ACCOUNT_DIGITS_SHOWN)}`;
}

/**
 * The terms as they print: a company with no logo prints no logo slot — a block whose
 * fact is absent is left out, never drawn as a placeholder.
 */
export function termsShown<T extends { readonly blocks: readonly { readonly type: string }[] }>(
  terms: T,
  logoSrc: string | undefined,
): T {
  if (logoSrc !== undefined) return terms;
  return { ...terms, blocks: terms.blocks.filter((block) => block.type !== 'logo') };
}
