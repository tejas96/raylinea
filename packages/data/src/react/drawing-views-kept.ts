import type { DrawingsPaper, DrawingsPaperWrite } from '@raylinea/contracts';
import {
  type DrawingReader,
  drawingsFor,
  hasViewsSheet,
  VIEWS_BARRED,
  VIEWS_SHEET,
  type ViewsBarred,
} from '@raylinea/domain';
import type { FileRepository } from '../file/repository';
import type { DrawingsPaperRepository } from '../studio/drawings-paper-repository';
import { stillAsked } from './bom-paper-waits';
import type { ViewsLeftOut } from './drawings-view';
import { pictureStored, type ViewShots } from './use-house-camera';

/** The design keeps no pictures of its 3D yet, and this device may not keep any: `why`. */
export class ViewsNotKeptError extends Error {
  constructor(readonly why: ViewsBarred) {
    super('No 3D views are kept from here.');
  }
}

export interface DrawingsPaperMade {
  readonly paper: DrawingsPaper;
  readonly viewsLeftOut: ViewsLeftOut | null;
}

/** The longest a paper waits for its pictures to be taken and kept: what comes later is kept for the next one. */
const KEPT_WITHIN_MS = 30_000;

/** The pictures that are being kept, by their version: a press that comes meanwhile waits for the same ones. */
export type ViewsOnTheirWay = Map<string, Promise<void>>;

interface At {
  readonly drawingsPaper: Pick<DrawingsPaperRepository, 'make' | 'keepViews'>;
  readonly file: Pick<FileRepository, 'store'>;
  readonly designId: string;
  readonly onTheirWay: ViewsOnTheirWay;
}

/** Keeps this device's pictures of the 3D with the version, for good. */
async function stored(
  { drawingsPaper, file, designId }: At,
  versionId: string,
  shots: ViewShots,
): Promise<void> {
  const views = await Promise.all(
    [...shots].map(async ([view, bytes]) => {
      const fileId = await pictureStored(file, designId, 'image/jpeg', bytes);
      return { view, fileId };
    }),
  );
  await drawingsPaper.keepViews(designId, versionId, { views });
}

/** Nothing that goes wrong with the pictures stops the paper: it comes without them, and says so. */
function viewsKept(at: At, versionId: string, shots: ViewShots | null): Promise<void> {
  const { onTheirWay } = at;
  const going = onTheirWay.get(versionId);
  if (going !== undefined) return going;
  if (shots === null || shots.size === 0) return Promise.resolve();
  const mine = stored(at, versionId, shots)
    .catch((error: unknown) => {
      console.error('The 3D views of the drawings were not kept', error);
    })
    .finally(() => onTheirWay.delete(versionId));
  onTheirWay.set(versionId, mine);
  return mine;
}

/** Until it ended, and no longer than a paper waits. */
async function inTime(work: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<void>((done) => {
    timer = setTimeout(done, KEPT_WITHIN_MS);
  });
  await Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/** Why the api asks for none; a word of a later one says no more than that the paper has none. */
const barredOf = ({ viewsBarred: said }: DrawingsPaper): ViewsLeftOut =>
  VIEWS_BARRED.find((why) => why === said) ?? 'failed';

/**
 * A paper of the drawings with its 3D views: a version that lacks a picture that its sheets need gets those of this
 * device first.
 */
export async function drawingsPaperOf(
  at: At,
  {
    asked,
    panelled,
    shots,
  }: {
    readonly asked: Omit<DrawingsPaperWrite, 'pictures'> & { readonly reader: DrawingReader };
    /** The design has panels: without one it has no such sheet. */
    readonly panelled: boolean;
    /** The pictures that this device took of the version; `null`: it has none. */
    readonly shots: () => Promise<ViewShots | null>;
  },
  signal: AbortSignal,
): Promise<DrawingsPaperMade> {
  const lacks = ({ sheets }: DrawingsPaper) =>
    panelled &&
    hasViewsSheet(asked.drawings ?? drawingsFor(asked.reader)) &&
    !sheets.some(({ code }) => code === VIEWS_SHEET);
  const first = await at.drawingsPaper.make(at.designId, { ...asked, pictures: 'wait' });
  stillAsked(signal);
  if (first.answer === 'made') {
    const { paper } = first;
    return { paper, viewsLeftOut: lacks(paper) ? barredOf(paper) : null };
  }
  await inTime(shots().then((taken) => viewsKept(at, first.versionId, taken)));
  stillAsked(signal);
  const second = await at.drawingsPaper.make(at.designId, { ...asked, pictures: 'as_kept' });
  if (second.answer !== 'made') throw new Error('No paper came of the version as it is kept.');
  return { paper: second.paper, viewsLeftOut: lacks(second.paper) ? 'failed' : null };
}
