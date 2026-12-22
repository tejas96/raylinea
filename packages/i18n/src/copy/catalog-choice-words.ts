import type { TranslatedText } from '@raylinea/contracts';
import type {
  BackupSwitch,
  BatteryChemistry,
  BatterySide,
  ChoiceSpecPath,
  InverterSort,
  OptimiserJob,
  PanelTechnology,
  SpecField,
  SpecPath,
  SurgeType,
  YesNo,
} from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

const PHASES = {
  1: /*i18n*/ { id: 'Single phase' },
  3: /*i18n*/ { id: 'Three phase' },
} as const;

export const TECHNOLOGY: Record<PanelTechnology, { id: string }> = {
  mono_perc: /*i18n*/ { id: 'Mono PERC' },
  topcon: /*i18n*/ { id: 'TOPCon' },
  bifacial: /*i18n*/ { id: 'Bifacial' },
  poly: /*i18n*/ { id: 'Poly' },
  hjt: /*i18n*/ { id: 'HJT' },
  mono: /*i18n*/ { id: 'Mono' },
  thin_film: /*i18n*/ { id: 'Thin-film' },
};

/** A chemistry as a choice in a list, in sentence case. */
export const CHEMISTRY_OPTION: Record<BatteryChemistry, { id: string }> = {
  lfp: /*i18n*/ { id: 'LFP' },
  nmc: /*i18n*/ { id: 'NMC' },
  lead_acid: /*i18n*/ { id: 'Lead-acid' },
  custom: /*i18n*/ { id: 'Custom' },
};

const YES_OR_NO: Record<YesNo, { id: string }> = {
  yes: /*i18n*/ { id: 'Yes' },
  no: /*i18n*/ { id: 'No' },
};
const SORT: Record<InverterSort, { id: string }> = {
  string: /*i18n*/ { id: 'String' },
  hybrid: /*i18n*/ { id: 'Hybrid' },
  central: /*i18n*/ { id: 'Central' },
  off_grid: /*i18n*/ { id: 'Off-grid' },
};
const SURGE: Record<SurgeType, { id: string }> = {
  type_1_2: /*i18n*/ { id: 'Type 1+2' },
  type_2: /*i18n*/ { id: 'Type 2' },
  type_3: /*i18n*/ { id: 'Type 3' },
  none: /*i18n*/ { id: 'None inside' },
};
const SIDE: Record<BatterySide, { id: string }> = {
  dc: /*i18n*/ { id: 'The inverter (DC)' },
  ac: /*i18n*/ { id: 'The house (AC)' },
};
const BACKUP: Record<BackupSwitch, { id: string }> = {
  inside: /*i18n*/ { id: 'Inside' },
  separate: /*i18n*/ { id: 'A separate box' },
  none: /*i18n*/ { id: 'It has none' },
};
const DOES: Record<OptimiserJob, { id: string }> = {
  optimise: /*i18n*/ { id: 'Raises each panel' },
  shut_off: /*i18n*/ { id: 'Only shuts off' },
};

/** The words of every fact that is a choice, by its value; a new one does not compile without them. */
const CHOICE: Record<ChoiceSpecPath, Readonly<Record<string, { id: string }>>> = {
  technology: TECHNOLOGY,
  chemistry: CHEMISTRY_OPTION,
  phases: PHASES,
  sort: SORT,
  surgeDc: SURGE,
  surgeAc: SURGE,
  side: SIDE,
  backupSwitch: BACKUP,
  does: DOES,
  dcSwitch: YES_OR_NO,
  sideBySideBackup: YES_OR_NO,
  outdoor: YES_OR_NO,
  dcBreaker: YES_OR_NO,
  everyPanel: YES_OR_NO,
};

/** A chosen fact's word: `null` for a fact that is no choice. */
export function specChoiceWord(
  t: T,
  path: SpecPath,
  value: string | number,
): TranslatedText | null {
  const words = (CHOICE as Partial<Record<SpecPath, Readonly<Record<string, { id: string }>>>>)[
    path
  ];
  const word = words?.[value];
  return word === undefined ? null : t(word);
}

/** Each choice of a fact, in its set's order. */
export const specChoices = (t: T, { path, values }: SpecField) =>
  (values ?? []).flatMap((value) => {
    const label = specChoiceWord(t, path, value);
    return label === null ? [] : [{ value: String(value), label }];
  });
