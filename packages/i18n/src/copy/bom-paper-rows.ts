import type { BomPaperWrite } from '@raylinea/contracts';
import {
  type BomLabel,
  type BoughtBom,
  type BoughtLine,
  type CrewFacts,
  crewFactsOf,
  installedOf,
  NOT_AS_DRAWN,
  offPaperOf,
  onPaperOf,
  PAPER_TEXT_MAX,
  type ShownBom,
  type ShownLine,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { type StudioBomWords, studioBomWords } from './studio-bom';
import type { BomFigures } from './studio-bom-spec';
import { studioSteelWords } from './studio-steel';

/**
 * The BOM as the rows of a paper: the words its reader needs, and the counts as numbers. No amount is in it:
 * the server adds the money by what each row is priced by.
 */

const CREW = {
  extra: /*i18n*/ { id: '{need} + {more} extra' },
  more: /*i18n*/ { id: '+ {amount}' },
  differs: /*i18n*/ { id: '{item}: {what}.' },
  leftOut: /*i18n*/ { id: '{item}: it is on the drawings and not on this paper.' },
  added: /*i18n*/ {
    id: '{count, plural, one {# item is on no drawing. Ask where it goes.} other {# items are on no drawing. Ask where they go.}}',
  },
  tick: /*i18n*/ { id: 'Tick each item when it comes.' },
  spare: /*i18n*/ { id: 'Extra stays with the customer or comes back. Ask the owner.' },
  noServices: /*i18n*/ { id: 'Services are not on this paper.' },
} as const;

/** For the office: what its list on the screen has, and no paper. */
const OFFICE = {
  leftOut: /*i18n*/ { id: 'Not in this list: {items}' },
  gone: /*i18n*/ { id: 'Not in the design now, decide in the BOM: {items}' },
} as const;

type Row = BomPaperWrite['groups'][number]['rows'][number];

/** What a crew must know of a line: what is on no drawing, or not as drawn. The rest is the office's. */
const FOR_CREW: ReadonlySet<BomLabel['kind']> = new Set(['added', 'extra', ...NOT_AS_DRAWN]);

interface Said {
  readonly t: Translator['t'];
  readonly words: StudioBomWords;
  readonly say: BomFigures;
}

/** "87 + 30 extra", with the unit where the order beside it is counted in another. */
function crewLabel(label: BomLabel, line: ShownLine, { t, words, say }: Said): string {
  if (label.kind !== 'extra') return words.change.label(label, say).said;
  const amount = (count: number) =>
    line.holds === null ? say.number(count) : words.change.amount(count, line.ownUnit, say);
  return t(CREW.extra, { need: amount(line.base), more: amount(label.by) });
}

function labelsOf(line: ShownLine, reader: BomPaperWrite['reader'], said: Said): string[] {
  if (reader === 'supplier' || reader === 'outside') return [];
  if (reader === 'office') {
    return line.labels.map((label) => said.words.change.label(label, said.say).said);
  }
  return line.labels
    .filter(({ kind }) => FOR_CREW.has(kind))
    .map((label) => crewLabel(label, line, said));
}

const pricedOf = (line: ShownLine, bought: BoughtLine, words: StudioBomWords): Row['priced'] => ({
  ...{ thing: bought.thing, tax: bought.tax, amount: bought.amount },
  per: bought.per === line.unit ? null : words.unit(bought.per, 1),
});

/** What the office reads of a line that is bought: the same on its paper and for a product that asks. */
export function officeLineOf(line: ShownLine, words: StudioBomWords, say: BomFigures) {
  return {
    name: words.name(line, say),
    spec: words.spec(line, say) || null,
    make: line.make,
    note: line.words.note ?? null,
    order: line.order,
    unit: words.unitOf(line, say),
  };
}

function rowOf(
  line: ShownLine,
  bought: BoughtLine,
  reader: BomPaperWrite['reader'],
  said: Said,
): Row {
  const { words, say } = said;
  const office = reader === 'office';
  if (reader === 'outside') {
    const { line: stands, count, unit } = installedOf(line);
    return {
      ...{ name: words.name(stands, say), spec: words.spec(stands, say) || null },
      ...{ make: line.make, note: null, labels: [], qty: null, wastage: null, countedIn: null },
      ...{ order: count, unit: words.unit(unit, count), priced: pricedOf(line, bought, words) },
    };
  }
  const stands = officeLineOf(line, words, say);
  return {
    ...stands,
    note: office ? stands.note : null,
    labels: labelsOf(line, reader, said),
    qty: office ? line.qty : null,
    wastage: office ? line.wastage : null,
    countedIn:
      office && line.holds !== null && line.qty !== null
        ? words.unit(line.ownUnit, line.qty)
        : null,
    priced: pricedOf(line, bought, words),
  };
}

/** One sentence that names them all; more of the same where one would be longer than a paper takes. */
function naming(lines: readonly ShownLine[], sentence: (items: string) => string, said: Said) {
  const notes: string[] = [];
  let items = '';
  for (const line of lines) {
    const name = said.words.called(line, said.say);
    // A name has commas of its own.
    const more = items === '' ? name : `${items}; ${name}`;
    if (items !== '' && sentence(more).length > PAPER_TEXT_MAX) {
      notes.push(sentence(items));
      items = name;
    } else items = more;
  }
  return items === '' ? notes : [...notes, sentence(items)];
}

/** What the office finds in its list on the screen and not on this paper. */
function officeNotes(bom: ShownBom, said: Said): string[] {
  const { leftOut, gone } = offPaperOf(bom);
  return [
    ...naming(leftOut, (items) => said.t(OFFICE.leftOut, { items }), said),
    ...naming(gone, (items) => said.t(OFFICE.gone, { items }), said),
  ];
}

function crewLists(
  facts: CrewFacts,
  { t, words, say }: Said,
): Pick<BomPaperWrite, 'notDrawn' | 'asks'> {
  const called = (line: ShownLine) => words.called(line, say);
  return {
    notDrawn: facts.notDrawn.map(({ line, count, unit }) => {
      const amount = words.change.amount(count, unit, say);
      return {
        name: called(line),
        amount: line.from === 'own' ? amount : t(CREW.more, { amount }),
      };
    }),
    asks: [
      ...facts.differs.map(({ line, label }) =>
        t(CREW.differs, { item: called(line), what: words.change.label(label, say).said }),
      ),
      ...facts.leftOut.map((line) => t(CREW.leftOut, { item: called(line) })),
      ...(facts.added === 0 ? [] : [t(CREW.added, { count: facts.added })]),
    ],
  };
}

/** What the crew does with this paper, and what is not on it. */
function crewNotes({ groups }: ShownBom, facts: CrewFacts, { t }: Said): string[] {
  const services = groups.some(
    ({ group, lines }) => group === 'services' && lines.some(({ counts }) => counts),
  );
  const spare = facts.notDrawn.some(({ line }) => line.from === 'design');
  return [
    t(CREW.tick),
    ...(spare ? [t(CREW.spare)] : []),
    ...(services ? [t(CREW.noServices)] : []),
  ];
}

const NO_LISTS: Pick<BomPaperWrite, 'notDrawn' | 'asks'> = { notDrawn: [], asks: [] };

/**
 * What a device sends to have a paper made. `t` and `say` are of the papers' one language
 * (`PAPER_LANGUAGE`); `notes`: what the list has not, and what is wrong with the design, said in it too.
 */
export function bomPaperOf(
  t: Translator['t'],
  say: BomFigures,
  bom: ShownBom,
  bought: BoughtBom,
  {
    notes,
    ...asked
  }: Pick<BomPaperWrite, 'reader' | 'size' | 'kw' | 'version' | 'withRates'> & {
    readonly notes: readonly string[];
  },
): BomPaperWrite {
  const words = studioBomWords(t, studioSteelWords(t));
  const said = { t, words, say };
  const crew = asked.reader === 'crew' ? crewFactsOf(bom) : null;
  const priced = new Map(bought.lines.map((line) => [line.key, line]));
  const pricedAs = (line: ShownLine): BoughtLine => {
    const by = priced.get(line.key);
    if (by === undefined) throw new Error('a line that is bought has nothing to price it by');
    return by;
  };
  return {
    ...asked,
    ...(crew === null ? NO_LISTS : crewLists(crew, said)),
    notes: [
      ...notes,
      ...(asked.reader === 'office' ? officeNotes(bom, said) : []),
      ...(crew === null ? [] : crewNotes(bom, crew, said)),
    ],
    groups: bom.groups.flatMap(({ group, lines }) => {
      const rows = lines
        .filter((line) => onPaperOf(asked.reader, line))
        .map((line) => rowOf(line, pricedAs(line), asked.reader, said));
      return rows.length === 0 ? [] : [{ group, name: words.group(group), rows }];
    }),
  };
}
