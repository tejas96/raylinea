import type { DesignCount } from '@raylinea/contracts';
import type { History, SiteSeen, StudioDocument } from '@raylinea/domain';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { yearWorkedOut } from './bom-paper-waits';
import type { YearSaid } from './energy-view';
import type { StudioSaveQueue } from './studio-save-queue';

/** What is drawn could not be saved, and what is sent is of a design that is. */
export class UnsavedError extends Error {}

/** What a design counts, read as a press goes out: a change may still be on its way. */
export interface CountedOnNow {
  /** `null` while it is counted. */
  readonly count: () => DesignCount | null;
  /** The site it is counted for; `null` while the design is read. */
  readonly site: () => SiteSeen | null;
  /** What the design makes in a year is still worked out. */
  readonly yearComing: () => boolean;
  /** What it makes, as the Result step says it. */
  readonly year: () => YearSaid;
}

const NEVER_LEFT = new AbortController().signal;

/** The design that stood as a person pressed, once all of it is saved, with all it counts. */
export async function designCountedNow({
  now,
  queue,
  latest,
}: {
  readonly now: CountedOnNow;
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  readonly latest: { readonly current: History<StudioDocument> | null };
}): Promise<{
  readonly version: number;
  readonly site: SiteSeen;
  readonly counted: DesignCount;
}> {
  const [drawing, site] = [latest.current?.present, now.site()];
  await yearWorkedOut(() => now.yearComing() || now.count() === null, NEVER_LEFT);
  const version = await queue.savedVersion();
  if (version === null) throw new UnsavedError();
  // An Undo while it was on its way: the design saved now is not the one that was looked at.
  if (latest.current?.present !== drawing) {
    throw new DesignMovedOnError('The design changed while this was on its way.', 'CONFLICT');
  }
  const counted = now.count();
  if (counted === null || site === null) throw new Error('The design is not counted yet.');
  return { version, site, counted };
}
