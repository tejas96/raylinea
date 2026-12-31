import type { SupplyRules } from '../format/wiring-facts';
import { nameOf } from './drawing-parts';
import { planOf } from './drawing-planned';
import { arraysOf } from './program-arrays';
import type { ProgramAsk } from './program-ask';
import type { ProgramColours } from './program-colours';
import { programDae } from './program-dae';
import {
  type InverterSheet,
  isWhole,
  numbersMissing,
  type PanelSheet,
  programSheetsOf,
} from './program-numbers';
import { programOnd } from './program-ond';
import { cellsNamed, isThinFilm, programPan } from './program-pan';
import type { PvsystWords } from './program-pvsyst-words';
import { programShadeOf } from './program-shade';
import { programSteps, type StepsAbout } from './program-steps';

/** A design for PVsyst: the 3D of its shade, a file for each panel and each inverter model, and the page of steps. */

export interface PvsystAsk extends Pick<ProgramAsk, 'document' | 'facts'> {
  /** `null`: the design has no pin. */
  readonly place: { readonly latitude: number; readonly longitude: number } | null;
  readonly supply: SupplyRules;
  /** Which design it is of. */
  readonly design: string;
  readonly colours: ProgramColours;
  readonly madeAt: Date;
}

export interface PvsystFile {
  readonly name: string;
  readonly text: string;
}

/** `nothing`: no panel is placed. `missing`: so many numbers of its datasheets are not typed yet. */
export type PvsystMade =
  | { readonly kind: 'made'; readonly files: readonly PvsystFile[] }
  | { readonly kind: 'nothing' }
  | { readonly kind: 'missing'; readonly numbers: number };

/** A name that Windows takes. */
const fileName = (name: string): string =>
  name
    .replace(/[^\p{L}\p{M}\p{Nd}.,()+ _-]+/gu, '_')
    .replace(/[. ]+$/, '')
    .trim();

type Sheet = PanelSheet | InverterSheet;

interface Named<Of extends Sheet> {
  readonly sheet: Of;
  readonly file: string;
}

const FILE_END = { panel: 'PAN', inverter: 'OND' } as const;

/** Two models of one name are two in PVsyst too: the second has a number after its own, in its file and on the page. */
function named<Of extends Sheet>(sheets: readonly Of[]): readonly Named<Of>[] {
  const taken = new Set<string>();
  return sheets.map((sheet) => {
    const calledOf = (nth: number) => ({
      ...sheet,
      model: nth === 1 ? sheet.model : `${sheet.model} ${nth}`,
    });
    const fileOf = (of: Sheet) => `${fileName(nameOf(of)) || of.of}.${FILE_END[of.of]}`;
    let nth = 1;
    while (taken.has(fileOf(calledOf(nth)).toLowerCase())) nth++;
    const called = calledOf(nth);
    taken.add(fileOf(called).toLowerCase());
    return { sheet: called, file: fileOf(called) };
  });
}

/** The names of those that a thing is not known of. */
const namesOf = <Of extends Sheet>(models: readonly Named<Of>[], lacks: (sheet: Of) => boolean) =>
  models.filter(({ sheet }) => lacks(sheet)).map(({ sheet }) => nameOf(sheet));

export function programPvsyst(ask: PvsystAsk, words: PvsystWords): PvsystMade {
  const sheets = programSheetsOf(ask.document);
  if (!sheets.some(({ of }) => of === 'panel')) return { kind: 'nothing' };
  const whole = sheets.filter(isWhole);
  if (whole.length < sheets.length) return { kind: 'missing', numbers: numbersMissing(sheets) };
  const panels = named(whole.filter((sheet) => sheet.of === 'panel'));
  const inverters = named(whole.filter((sheet) => sheet.of === 'inverter'));
  const plan = planOf({ ...ask, latitude: ask.place?.latitude ?? 0 });
  const { document } = plan;
  const { wiring } = document;
  const laid = panels.map(({ sheet }) => sheet);
  const shade = programShadeOf(plan, laid, words.program);
  const pans = panels.map(({ sheet, file }) => ({
    ...{ name: file, of: 'panel' as const, sheet },
    ...programPan(sheet, words.source),
  }));
  const onds = inverters.map(({ sheet, file }) => ({
    ...{ name: file, of: 'inverter' as const },
    text: programOnd(sheet, ask.supply, words.source),
  }));
  const model = {
    name: `${fileName(words.files.model)}.dae`,
    text: programDae(shade.groups, {
      ...{ name: ask.design, colours: ask.colours, madeAt: ask.madeAt, faces: shade.faces },
    }),
  };
  const about: StepsAbout = {
    design: ask.design,
    files: [{ name: model.name, of: 'shade' }, ...pans, ...onds],
    place: ask.place,
    noDiode: pans.filter(({ hasDiode }) => !hasDiode).map(({ sheet }) => nameOf(sheet)),
    thinFilm: namesOf(panels, ({ spec }) => isThinFilm(spec)),
    noCells: namesOf(panels, ({ spec }) => cellsNamed(spec) === undefined),
    noSystemVolts: namesOf(panels, ({ spec }) => spec.maxSystemV == null),
    noAcVolts: namesOf(inverters, ({ spec }) => spec.acV == null),
    arrays: arraysOf(document, shade.glass, [...laid, ...inverters.map(({ sheet }) => sheet)]),
    shade,
    has: {
      wiring: (wiring?.strings.length ?? 0) > 0,
      battery: (wiring?.batteries?.length ?? 0) > 0,
      optimisers: (wiring?.optimisers?.under.length ?? 0) > 0,
    },
  };
  return {
    kind: 'made',
    files: [
      { name: `${fileName(words.title)}.html`, text: programSteps(about, words) },
      model,
      ...[...pans, ...onds].map(({ name, text }) => ({ name, text })),
    ],
  };
}
