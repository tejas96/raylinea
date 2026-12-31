'use client';
import { useCallback, useRef, useState } from 'react';
import { DataError } from '../errors/errors';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { DrawingsNotSignedError } from '../studio/drawings-paper-repository';
import { LateError } from './bom-paper-waits';
import type { PaperOut, PaperTrouble } from './bom-papers-view';
import { UnsavedError } from './design-counted-now';
import { ViewsNotKeptError } from './drawing-views-kept';
import { readFailureOf } from './read';

/** What the paper is of is another by now, or is being counted again. */
export class PaperMovedOnError extends Error {}

/** What was told of the site is not kept with it, and the paper would say what stood before. */
export class SiteUnsavedError extends Error {}

/** There is a newer paper than the one the press was made over. */
export class NewerPaperError extends Error {}

function troubleOf(error: unknown): PaperTrouble {
  if (error instanceof UnsavedError) return 'unsaved';
  if (error instanceof SiteUnsavedError) return 'site_unsaved';
  if (error instanceof LateError) return 'late';
  if (error instanceof DrawingsNotSignedError) return 'not_signed';
  if (error instanceof NewerPaperError) return 'newer';
  if (error instanceof ViewsNotKeptError)
    return error.why === 'no_uploads' ? 'no_uploads' : 'no_views';
  if (error instanceof DesignMovedOnError || error instanceof PaperMovedOnError) return 'moved_on';
  // One that no part of the app names is told to nobody but here.
  if (!(error instanceof DataError)) console.error('A paper was not made', error);
  return readFailureOf(error) === 'no_connection' ? 'offline' : 'failed';
}

/** Where a press stands, with what only the next one needs: `go` hands its file on, `Held` is what that one asks of it. */
export type PaperPressed<Ask, Held = unknown> =
  | Exclude<PaperOut<Ask>, { kind: 'made' }>
  | (Extract<PaperOut<Ask>, { kind: 'made' }> & Held & { readonly go: () => Promise<void> });

interface Press {
  readonly left: AbortController;
  going: boolean;
}

const IDLE = { kind: 'idle' } as const;

/**
 * One press at a time in each place. A place that is left lets go of its press: nothing of it comes later, and
 * the place takes the next press at once. One that ended may still turn out to have given no file (`refused`).
 */
export function usePaperPresses<Place extends string, Ask, Held = unknown>() {
  type Out = PaperPressed<Ask, Held>;
  const [out, setOut] = useState<Readonly<Record<string, Out>>>({});
  const last = useRef<Partial<Record<Place, Press>>>({});
  const say = useCallback(
    (place: Place, to: Out) => setOut((was) => ({ ...was, [place]: to })),
    [],
  );
  const press = async (
    place: Place,
    ask: Ask,
    work: (signal: AbortSignal, refused: () => void) => Promise<Out>,
  ) => {
    if (last.current[place]?.going === true) return;
    const mine: Press = { left: new AbortController(), going: true };
    last.current[place] = mine;
    const end = (to: Out) => {
      if (last.current[place] !== mine) return;
      mine.going = false;
      say(place, to);
    };
    const failed = (why: PaperTrouble): Out => ({ kind: 'failed', ask, why });
    say(place, { kind: 'making', ask });
    end(
      await work(mine.left.signal, () => end(failed('failed'))).catch((error: unknown) =>
        // Nothing is told of a press that was left.
        mine.left.signal.aborted ? IDLE : failed(troubleOf(error)),
      ),
    );
  };
  const leave = useCallback(
    (place: Place) => {
      last.current[place]?.left.abort();
      delete last.current[place];
      say(place, IDLE);
    },
    [say],
  );
  const outOf = (place: Place): Out => out[place] ?? IDLE;
  return { outOf, press, leave };
}
