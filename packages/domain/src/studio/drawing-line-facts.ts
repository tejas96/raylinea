import { PHASE_COUNT } from '../format/supply-phase';
import type { StudioDocument } from './document';
import type { LineFactWords } from './drawing-electric-words';
import { nameOf } from './drawing-parts';
import { type Block, type Fact, factsBlock } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import type { StudioSite } from './site';
import { boxStringsOf } from './wiring-lines';
import type { WiredAsk } from './wiring-parts';
import type { BoxLoad } from './wiring-reads';
import { acSourcesOf, supplyVolts } from './wiring-sources';

/** The column beside the single line diagram: what the panel, the inverter and the plant are. */

export interface LineFactsAsk {
  readonly document: StudioDocument;
  readonly wired: WiredAsk;
  readonly site: Pick<StudioSite, 'utilityOperator' | 'sanctionedLoadKw' | 'supplyPhase'>;
}

type Kind = NonNullable<StudioDocument['panels']>['kinds'][number];
type Known = readonly (Fact | null)[];
const known = (facts: Known): readonly Fact[] =>
  facts.flatMap((fact) => (fact === null ? [] : [fact]));
/** Two values of one row; one that the datasheet does not say is left out. */
const both = (first: string | null, second: string | null): string =>
  [first, second].filter((each) => each !== null).join(', ');

const DIGITS = 1;
const said = <Value>(value: Value | null | undefined, say: (value: Value) => string) =>
  value == null ? null : say(value);

/** What a panel gives, by its datasheet; `null`: it does not say it. */
export const panelValues = ({ spec }: Kind, words: LineFactWords) => ({
  power: said(spec.watt, (watt) => words.watts(watt, (spec.bifacialityPct ?? 0) > 0)),
  openV: said(spec.vocV, (volts) => words.volts(volts, DIGITS)),
  shortA: said(spec.iscA, (amps) => words.amps(amps, DIGITS)),
  worksV: said(spec.vmpV, (volts) => words.volts(volts, DIGITS)),
  worksA: said(spec.impA, (amps) => words.amps(amps, DIGITS)),
});

/** The panels that stand on a roof, by their models. */
export const kindsOn = ({ panels }: StudioDocument): readonly Kind[] =>
  (panels?.kinds ?? []).filter(({ id }) => panels?.rows.some(({ kind }) => kind === id));

function panelFacts(kind: Kind, words: LineFactWords): Block {
  const { names } = words;
  const { power, openV, shortA, worksV, worksA } = panelValues(kind, words);
  return factsBlock(
    words.panel,
    known([
      [names.make, nameOf(kind)],
      power === null ? null : [names.power, power],
      openV === null && shortA === null ? null : [names.openShort, both(openV, shortA)],
      worksV === null && worksA === null ? null : [names.worksCurrent, both(worksV, worksA)],
    ]),
  );
}

export const panelRow = (kind: Kind, words: LineFactWords, none: string): readonly string[] => {
  const { power, openV, shortA, worksV, worksA } = panelValues(kind, words);
  return [nameOf(kind), ...[power, openV, shortA, worksV, worksA].map((each) => each ?? none)];
};

type Maybe = number | null | undefined;
/** What the datasheet of an inverter says of its two sides. */
export interface SidesRead {
  readonly mppt?:
    | {
        readonly [Value in 'minV' | 'maxV' | 'maxCurrentA' | 'maxShortCircuitA']?: Maybe;
      }
    | null;
  readonly maxDcV?: Maybe;
  readonly acKw?: Maybe;
  readonly maxAcA?: Maybe;
}

/** What an inverter takes and gives, by its datasheet; a small one too. */
export const boxValues = ({ spec }: { readonly spec: SidesRead | null }, words: LineFactWords) => {
  const { minV, maxV, maxCurrentA, maxShortCircuitA } = spec?.mppt ?? {};
  const mostV = spec?.maxDcV;
  return {
    volts:
      minV == null || maxV == null || mostV == null
        ? null
        : words.works({ fromV: minV, toV: maxV, mostV }),
    input: said(maxCurrentA, (amps) => words.takes(amps, maxShortCircuitA ?? null)),
    ac:
      spec?.acKw == null && spec?.maxAcA == null
        ? null
        : words.gives(spec?.acKw ?? null, spec?.maxAcA ?? null),
  };
};

/** One of each model of the inverters. */
export const modelsOn = ({ read }: Pick<WiredAsk, 'read'>): readonly BoxLoad[] => [
  ...new Map(read.boxes.map((load) => [load.model.id, load])).values(),
];

export const modelRow = (load: BoxLoad, words: LineFactWords, none: string): readonly string[] => {
  const { volts, input, ac } = boxValues(load, words);
  return [nameOf(load.model), volts ?? none, input ?? none, ac ?? none];
};

function inverterFacts(load: BoxLoad, words: LineFactWords): Block {
  const { names } = words;
  const { volts, input, ac } = boxValues(load, words);
  return factsBlock(
    words.inverter,
    known([
      [names.make, nameOf(load.model)],
      volts === null ? null : [names.dcVolts, volts],
      input === null ? null : [names.input, input],
      ac === null ? null : [names.ac, ac],
    ]),
  );
}

/** The phases and the volts of the grid; `null`: nobody said them of this site. */
export function supplyOf({
  wired,
  site,
}: Pick<LineFactsAsk, 'site'> & { readonly wired: Pick<WiredAsk, 'facts'> }) {
  if (site.supplyPhase === null) return null;
  const phases = PHASE_COUNT[site.supplyPhase];
  return { phases, volts: supplyVolts(phases, wired.facts.supply) };
}

/** What all that makes power gives together; `null`: a datasheet does not say its own. */
export function solarKwOf({ read, wiring, facts }: WiredAsk): number | null {
  const makers = acSourcesOf(wiring, facts.supply).filter(({ id }) => id !== 'ac');
  return makers.length === 0 || makers.some(({ acKw }) => acKw <= 0) ? null : read.acKw;
}

function plantFacts(ask: LineFactsAsk, words: DrawingWords): Block {
  const { wired, site } = ask;
  const { read, wiring, facts } = wired;
  const { names, ...say } = words.electric.facts;
  const { kwp, kw, count, none } = words;
  const acKw = solarKwOf(wired);
  const grid = wiring.grid !== 'none';
  const load = site.sanctionedLoadKw;
  const limitV = facts.dcLimitV.building;
  return factsBlock(
    say.plant,
    known([
      [names.many, `${count(read.panels)}, ${count(boxStringsOf(wiring))}`],
      [
        names.ratio,
        [
          kwp(read.panelKw),
          ...(acKw === null ? [none, none] : [kw(acKw), say.times(read.panelKw / acKw)]),
        ].join(', '),
      ],
      [names.supply, grid ? say.supply(supplyOf(ask)) : say.noGrid],
      !grid || (site.utilityOperator === null && load === null)
        ? null
        : [names.load, both(site.utilityOperator, said(load, kw))],
      limitV === null ? null : [names.limit, say.volts(limitV)],
      grid ? [names.level, say.askLevel] : null,
    ]),
  );
}

/** The facts of the column: of the panel and of the inverter only where there is one model. */
export function lineFacts(ask: LineFactsAsk, words: DrawingWords): readonly Block[] {
  const { facts } = words.electric;
  const [kind, ...kinds] = kindsOn(ask.document);
  const [model, ...models] = modelsOn(ask.wired);
  return [
    ...(kind === undefined || kinds.length > 0 ? [] : [panelFacts(kind, facts)]),
    ...(model === undefined || models.length > 0 ? [] : [inverterFacts(model, facts)]),
    plantFacts(ask, words),
  ];
}
