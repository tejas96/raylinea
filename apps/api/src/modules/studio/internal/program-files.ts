import { createHash } from 'node:crypto';
import type { FileContentType } from '@raylinea/contracts';
import {
  type FormatPack,
  type ProgramColours,
  type ProgramFile,
  ROOF_SWATCHES,
  type RoofSwatch,
  roofFactsOf,
  type StudioDocument,
  wiringRulesOf,
} from '@raylinea/domain';
import {
  type ProgramAsk,
  type PvsystMade,
  programAskOf,
  programDae,
  programGlb,
  programGroupsOf,
  programModelOf,
  programPvsyst,
  programStd,
} from '@raylinea/domain/studio-kernel';
import { programOf, programWords, pvsystWords, stdWords, type Translator } from '@raylinea/i18n';
import { theme } from '@raylinea/theme';
import type { SignedOn } from './design-signs';
import { figuresOf } from './drawings-paper';

/** A design as files for other programs, made here of a kept version. */

const TYPE = {
  sketchup: 'model/vnd.collada+xml',
  viewer: 'model/gltf-binary',
  staad: 'application/x-staad',
  pvsyst: 'application/zip',
  all: 'application/zip',
} as const satisfies Readonly<Record<ProgramFile, FileContentType>>;
export const programTypeOf = (file: ProgramFile): FileContentType => TYPE[file];

/** Those that are one file; `pvsyst` is a ZIP of some, and `all` is that of everything. */
export type Program = Exclude<ProgramFile, 'all' | 'pvsyst'>;

/** Daylight's colours: a file has one look, whatever the screen has. */
const DAY = theme.palettes.light;
const COLOURS: ProgramColours = {
  wall: DAY['scene-wall'],
  glass: DAY['scene-roof-glass'],
  panel: DAY['scene-panel-glass'],
  steel: DAY['scene-steel'],
  concrete: DAY['scene-roof-concrete'],
  trunk: DAY['scene-roof-brown'],
  crown: DAY['scene-roof-green'],
  thing: DAY['scene-roof-light_grey'],
  airy: DAY['scene-roof-clear'],
  equipment: DAY['scene-box-case'],
  walkway: DAY['scene-walk-aluminium'],
  ...(Object.fromEntries(
    ROOF_SWATCHES.map((swatch) => [`roof_${swatch}`, DAY[`scene-roof-${swatch}`]]),
  ) as Record<`roof_${RoofSwatch}`, string>),
};

const NAME_CHARS = 12;
/**
 * Under which name a paper keeps a file: a roof that gets another colour, or a number that is typed for PVsyst, has
 * another one, and still the same paper.
 */
export function programCopyOf(
  file: ProgramFile,
  { roofs, panels }: Pick<StudioDocument, 'roofs' | 'panels'>,
): string {
  const colours = roofs.map(({ colour }) => colour ?? null);
  const hasNumbers = file === 'pvsyst' || file === 'all';
  const beside = JSON.stringify([colours, hasNumbers ? (panels?.programNumbers ?? []) : []]);
  return `${file}-${createHash('sha256').update(beside).digest('hex').slice(0, NAME_CHARS)}`;
}

/** What a file is made of: a version of a design, and its place in the company's list. */
export interface ProgramOf {
  readonly on: SignedOn;
  readonly number: number;
  readonly version: number;
  readonly formats: FormatPack;
  /** The company's own day, as the drawings say it. */
  readonly madeAt: Date;
}

const askOf = ({ on: { document, site }, formats }: ProgramOf): ProgramAsk =>
  programAskOf({
    ...{ document, facts: roofFactsOf(formats), steel: formats.steel },
    latitude: site.pin?.latitude ?? 0,
  });

/** The files that are wanted, in their order; `null` in place of one that the design has nothing for. */
export function programsMadeOf(
  t: Translator['t'],
  of: ProgramOf,
  wanted: readonly Program[],
): ReadonlyMap<Program, Uint8Array | null> {
  const ask = askOf(of);
  const title = programOf(t, of);
  const { madeAt } = of;
  const words = programWords(t, figuresOf(of.formats));
  const model = wanted.some((each) => each !== 'staad') ? programModelOf(ask, words) : null;
  const groups = model === null ? [] : programGroupsOf(model, words);
  const look = { name: title, colours: COLOURS };
  const bytesOf = (program: Program): Uint8Array | null => {
    if (program === 'staad') {
      const text = programStd(ask, stdWords(t, title), madeAt);
      return text === null ? null : Buffer.from(text, 'ascii');
    }
    if (groups.length === 0) return null;
    return program === 'viewer'
      ? programGlb(groups, look)
      : Buffer.from(programDae(groups, { ...look, madeAt }));
  };
  return new Map(wanted.map((program) => [program, bytesOf(program)]));
}

/** The files for PVsyst, or why there are none. */
export function pvsystMadeOf(t: Translator['t'], of: ProgramOf): PvsystMade {
  const { on, formats, madeAt } = of;
  return programPvsyst(
    {
      ...{ document: on.document, facts: roofFactsOf(formats), place: on.site.pin ?? null },
      ...{ supply: wiringRulesOf(formats).facts.supply, design: programOf(t, of) },
      ...{ colours: COLOURS, madeAt },
    },
    pvsystWords(t, figuresOf(formats)),
  );
}
