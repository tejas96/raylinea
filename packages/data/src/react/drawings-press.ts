import type { DesignSignKind, DrawnSheet } from '@raylinea/domain';
import type { DrawingsFile, DrawingsFilesScreen, DrawingsShown } from './drawings-view';
import type { PaperSetScreen } from './paper-set-view';

/** Whether two presses are for the same file: each sheet has a picture of its own. */
export function isSameFile(one: DrawingsFile, other: DrawingsFile): boolean {
  if (one.use === 'dxf' || other.use === 'dxf') return one.use === other.use;
  return one.sheet.code === other.sheet.code && one.sheet.part === other.sheet.part;
}

/** Where a person looks: at all the sheets, or at one of them. */
export type DrawingsPlace =
  | { readonly at: 'all' }
  | { readonly at: 'sheet'; readonly sheet: Pick<DrawnSheet, 'code' | 'part'> };

const fileOf = (place: DrawingsPlace): DrawingsFile =>
  place.at === 'all' ? { use: 'dxf' } : { use: 'png', sheet: place.sheet };

/** Where the last press for a file stands, for one who looks there: its end is told in the place that it was asked at. */
export function pressSeenAt(
  out: DrawingsFilesScreen['file'],
  place: DrawingsPlace,
): DrawingsFilesScreen['file'] {
  if (out.kind === 'idle' || out.kind === 'making') return out;
  return isSameFile(out.ask, fileOf(place)) ? out : { kind: 'idle' };
}

/** The PNG that was made of the sheet in sight lacks the picture that the sheet has on the screen. */
export const isUnpicturedAt = (
  { file, unpictured }: DrawingsFilesScreen,
  place: DrawingsPlace,
): boolean =>
  file.kind !== 'making' && unpictured !== null && isSameFile(unpictured, fileOf(place));

export type SignsAwaited = readonly [DesignSignKind, ...DesignSignKind[]];

/** The signs that the drawings of this reader wait for: those that the server missed, else as this device knows them. */
export function awaitedOf(
  { awaits }: NonNullable<DrawingsShown['print']>,
  { missing }: Pick<PaperSetScreen, 'missing'>,
): SignsAwaited | null {
  const [first, ...more] = missing.length > 0 ? missing : awaits;
  return first === undefined ? null : [first, ...more];
}
