import type { BasisFact } from './design-basis';
import type { DrawingBasis } from './drawing-basis-ask';
import { basisRow, knownRow, notKnown, pairRow, saidBy } from './drawing-basis-rows';
import { boxValues, kindsOn, modelsOn, panelValues, type SidesRead } from './drawing-line-facts';
import { nameOf } from './drawing-parts';
import { batteriesNamed, invertersOf, kindsRows, panelsNamed } from './drawing-system';
import type { DrawingWords } from './drawing-words';
import type { InverterModel } from './wiring';
import { isSmall, linesOf } from './wiring-lines';
import type { WiredAsk } from './wiring-parts';

/** The panels and the inverters in the design basis report: how many of each, and what their datasheets say. */

function panelSheet(
  kind: ReturnType<typeof kindsOn>[number],
  words: DrawingWords,
): readonly BasisFact[] {
  const { basis, electric } = words;
  const { names, volts } = electric.facts;
  const { openV, shortA, worksV, worksA } = panelValues(kind, electric.facts);
  const { tempCoeffVocPct, tempCoeffPmaxPct, maxSystemV, maxFuseA } = kind.spec;
  const from = saidBy(kind, basis.from.panelSheet, words);
  return [
    pairRow(names.openShort, [openV, shortA], from('vocV', 'iscA'), words),
    pairRow(names.worksCurrent, [worksV, worksA], from('vmpV', 'impA'), words),
    tempCoeffVocPct === null && tempCoeffPmaxPct === null
      ? notKnown(basis.names.heat, words)
      : basisRow(
          basis.names.heat,
          basis.heat(tempCoeffVocPct, tempCoeffPmaxPct),
          from('tempCoeffVocPct', 'tempCoeffPmaxPct'),
          tempCoeffVocPct === null || tempCoeffPmaxPct === null,
        ),
    knownRow(
      basis.names.mostVolts,
      maxSystemV == null ? null : volts(maxSystemV),
      from('maxSystemV'),
      words,
    ),
    knownRow(
      basis.names.mostFuse,
      maxFuseA == null ? null : electric.facts.amps(maxFuseA),
      from('maxFuseA'),
      words,
    ),
  ];
}

/** An inverter of the design by the values that its sheet says, and the facts that each of them is read from. */
interface ModelSheet {
  readonly model: InverterModel;
  readonly spec: SidesRead | null;
  readonly of: Readonly<Record<'volts' | 'input' | 'ac', readonly string[]>>;
}

const W_PER_KW = 1000;
const BOX_FACTS = {
  volts: ['mppt.minV', 'mppt.maxV', 'maxDcV'],
  input: ['mppt.maxCurrentA', 'mppt.maxShortCircuitA'],
  ac: ['acKw', 'maxAcA'],
} as const;
const SMALL_FACTS = {
  volts: ['minV', 'maxV', 'maxDcV'],
  input: ['maxDcA', 'maxShortCircuitA'],
  ac: ['ratedAcW', 'maxAcA'],
} as const;

/** One of each model of the inverters, the small ones after the others. */
function modelSheets(wired: WiredAsk): readonly ModelSheet[] {
  const small = new Set<string>(linesOf(wired.wiring).map(({ to }) => to.line));
  return [
    ...modelsOn(wired).map(({ model, spec }) => ({ model, spec, of: BOX_FACTS })),
    ...wired.wiring.models.flatMap((model): ModelSheet[] => {
      const { id, spec } = model;
      if (!small.has(id) || !isSmall(spec)) return [];
      const { minV, maxV, maxDcV, maxDcA, maxShortCircuitA, ratedAcW, maxAcA } = spec;
      const mppt = { minV, maxV, maxCurrentA: maxDcA, maxShortCircuitA };
      const acKw = ratedAcW == null ? null : ratedAcW / W_PER_KW;
      return [{ model, spec: { mppt, maxDcV, acKw, maxAcA }, of: SMALL_FACTS }];
    }),
  ];
}

function inverterSheet(sheet: ModelSheet, words: DrawingWords): readonly BasisFact[] {
  const { basis, electric } = words;
  const { names } = electric.facts;
  const { volts, input, ac } = boxValues(sheet, electric.facts);
  const from = saidBy(sheet.model, basis.from.inverterSheet, words);
  return [
    knownRow(names.dcVolts, volts, from(...sheet.of.volts), words),
    knownRow(names.input, input, from(...sheet.of.input), words),
    knownRow(names.ac, ac, from(...sheet.of.ac), words),
  ];
}

/** What the datasheet of each model says, with its name where there is more than one. */
const sheetsSaid = (
  models: readonly { readonly name: string; readonly sheet: readonly BasisFact[] }[],
): readonly BasisFact[] =>
  models.flatMap(({ name, sheet }) =>
    models.length === 1 ? sheet : sheet.map((row) => ({ ...row, says: `${name}: ${row.says}` })),
  );

export function equipmentRows(ask: DrawingBasis, words: DrawingWords): readonly BasisFact[] {
  const { cover, basis } = words;
  const { document, wired } = ask;
  const { facts } = cover;
  const notMade = (name: string) => basisRow(name, cover.notMade, null, true);
  const counted = (name: string, given: Parameters<typeof kindsRows>[1]): readonly BasisFact[] =>
    kindsRows(name, given, cover).map(([, says]) => basisRow(name, says, basis.from.design));
  const kinds = kindsOn(document);
  const inverters = wired === null ? [] : invertersOf(wired);
  return [
    ...(kinds.length === 0
      ? [notMade(facts.panels)]
      : counted(facts.panels, panelsNamed(document, cover))),
    ...sheetsSaid(kinds.map((kind) => ({ name: nameOf(kind), sheet: panelSheet(kind, words) }))),
    ...(inverters.length === 0 ? [notMade(facts.inverter)] : counted(facts.inverter, inverters)),
    ...sheetsSaid(
      (wired === null ? [] : modelSheets(wired)).map((sheet) => ({
        ...{ name: nameOf(sheet.model), sheet: inverterSheet(sheet, words) },
      })),
    ),
    ...counted(facts.battery, batteriesNamed(wired)),
  ];
}
