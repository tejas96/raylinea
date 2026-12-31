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
} from '@raylinea/domain';
import {
  type ProgramAsk,
  programAskOf,
  programDae,
  programGlb,
  programGroupsOf,
  programModelOf,
  programStd,
} from '@raylinea/domain/studio-kernel';
import { programOf, programWords, stdWords, type Translator } from '@raylinea/i18n';
import { theme } from '@raylinea/theme';
import type { SignedOn } from './design-signs';
import { figuresOf } from './drawings-paper';

/** A design as files for other programs, made here of a kept version. */

const TYPE = {
  sketchup: 'model/vnd.collada+xml',
  viewer: 'model/gltf-binary',
  staad: 'application/x-staad',
  all: 'application/zip',
} as const satisfies Readonly<Record<ProgramFile, FileContentType>>;
export const programTypeOf = (file: ProgramFile): FileContentType => TYPE[file];

/** `all` is the ZIP of the others. */
export type Program = Exclude<ProgramFile, 'all'>;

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
/** Under which name a paper keeps a file: a roof that gets another colour has another one, and still the same paper. */
export function programCopyOf(file: ProgramFile, { roofs }: Pick<StudioDocument, 'roofs'>): string {
  const colours = JSON.stringify(roofs.map(({ colour }) => colour ?? null));
  const looks = createHash('sha256').update(colours).digest('hex').slice(0, NAME_CHARS);
  return `${file}-${looks}`;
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
