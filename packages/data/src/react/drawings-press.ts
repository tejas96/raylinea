import type { DesignSignKind, DrawnSheet } from '@raylinea/domain';
import type { DrawingsFile, DrawingsFilesScreen, PrintShown } from './drawings-view';
import type { PaperSetScreen } from './paper-set-view';

/** Whether two presses are for the same file: each sheet has a picture of its own. */
export function isSameFile(one: DrawingsFile, other: DrawingsFile): boolean {
  if (one.use !== 'png' || other.use !== 'png') return one.use === other.use;
  return one.sheet.code === other.sheet.code && one.sheet.part === other.sheet.part;
}

/** Where a person looks: at all the sheets, at one of them, or at the button of one file for another program. */
export type DrawingsPlace =
  | { readonly at: 'all' }
  | { readonly at: 'sheet'; readonly sheet: Pick<DrawnSheet, 'code' | 'part'> }
  | { readonly at: 'file'; readonly file: Exclude<DrawingsFile, { use: 'png' }> };

/** Whether a file is asked for in this place. The list of all sheets is over every file but the picture of one. */
function isAskedAt(ask: DrawingsFile, place: DrawingsPlace): boolean {
  if (place.at === 'all') return ask.use !== 'png';
  return isSameFile(ask, place.at === 'file' ? place.file : { use: 'png', sheet: place.sheet });
}

/** Where the last press for a file stands, for one who looks there: its end is told in the place that it was asked at. */
export function pressSeenAt(
  out: DrawingsFilesScreen['file'],
  place: DrawingsPlace,
): DrawingsFilesScreen['file'] {
  if (out.kind === 'idle' || out.kind === 'making') return out;
  return isAskedAt(out.ask, place) ? out : { kind: 'idle' };
}

/** The PNG that was made of the sheet in sight lacks the picture that the sheet has on the screen. */
export const isUnpicturedAt = (
  { file, unpictured }: DrawingsFilesScreen,
  place: DrawingsPlace,
): boolean => file.kind !== 'making' && unpictured !== null && isAskedAt(unpictured, place);

export type SignsAwaited = readonly [DesignSignKind, ...DesignSignKind[]];

/** The signs that the drawings of this reader wait for: those that the server missed, else as this device knows them. */
export function awaitedOf(
  { awaits }: Pick<PrintShown, 'awaits'>,
  { missing }: Pick<PaperSetScreen, 'missing'>,
): SignsAwaited | null {
  const [first, ...more] = missing.length > 0 ? missing : awaits;
  return first === undefined ? null : [first, ...more];
}
