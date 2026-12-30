'use client';
import type { StudioDocument } from '@raylinea/domain';
import {
  type DrawingAsk,
  NOT_PICTURED,
  type SetAsk,
  viewsAskedOf,
} from '@raylinea/domain/studio-kernel';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ViewsShown } from './drawings-view';
import { sameBesideBom, useSameFields } from './same-data';
import { type useHouseCamera, type ViewShots, viewsWaitMs } from './use-house-camera';

const NONE: ViewShots = new Map();

/** What the pictures are of: a change of anything else on the sheets takes none anew. */
interface Pictured {
  readonly document: StudioDocument | null;
  readonly steel: NonNullable<DrawingAsk['steel']>['made'] | null;
}

interface Job {
  readonly of: Pictured;
  readonly ask: DrawingAsk;
  /** `null`: they could not be taken. */
  readonly shots: Promise<ViewShots | null>;
}

const isOf = (one: Pictured | undefined, other: Pictured): boolean =>
  one?.document === other.document && one.steel === other.steel;

/** The pictures of the views that the sheets of this design have a room for. */
async function viewsTaken(
  take: ReturnType<typeof useHouseCamera>['take'],
  ask: DrawingAsk,
  left: AbortSignal,
): Promise<ViewShots | null> {
  try {
    const views = viewsAskedOf(ask);
    if (views.length === 0) return NONE;
    const taken: ViewShots[] = [];
    const work: Parameters<typeof take>[0] = async (camera) =>
      void taken.push(await camera.views(views));
    await take(work, left, 'aside', viewsWaitMs(views.length));
    return taken[0] ?? null;
  } catch (error) {
    console.error('The views of the drawings could not be worked out', error);
    return null;
  }
}

/**
 * The pictures of the 3D for the drawings: taken once of each state of the design, while its drawings stand open and
 * nothing of them is still worked out. Those of before stay on the sheets until the new ones are there.
 */
export function useDrawingViews({
  open,
  ask: drawn,
  coming,
  take,
}: {
  /** The drawings stand open. */
  readonly open: boolean;
  /** `null`: the steps before are not worked out. */
  readonly ask: DrawingAsk | null;
  /** The steel or the wiring is counted again. */
  readonly coming: boolean;
  readonly take: ReturnType<typeof useHouseCamera>['take'];
}): {
  readonly shown: ViewsShown;
  readonly pictured: SetAsk['pictured'];
  /** Those of this design as it is drawn: a camera that failed tries once more. `null`: there are none. */
  readonly shotsOf: (document: StudioDocument, left: AbortSignal) => Promise<ViewShots | null>;
} {
  const ask = open ? drawn : null;
  const of = useSameFields<Pictured>({
    document: ask?.document ?? null,
    steel: ask?.steel?.made ?? null,
  });
  const job = useRef<Job | null>(null);
  const changes = useRef(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: it counts what the pictures were of
  useEffect(() => {
    changes.current += 1;
  }, [of]);
  const [taken, setTaken] = useState<{ of: Pictured; shots: ViewShots | null } | null>(null);
  const [tries, setTries] = useState(0);
  const start = useCallback(
    (of: Pictured, ask: DrawingAsk, left: AbortSignal): Job => {
      const before = changes.current;
      // An Undo may come while the 3D is pictured, and what a version keeps is its own for good.
      const shots = viewsTaken(take, ask, left).then((made) =>
        changes.current === before ? made : null,
      );
      const mine: Job = { of, ask, shots };
      job.current = mine;
      void mine.shots.then((shots) => {
        if (!left.aborted) setTaken({ of, shots });
      });
      return mine;
    },
    [take],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: what the pictures are of is `of`; a new ask of the same design takes none, and a new try does
  useEffect(() => {
    if (ask === null || coming || isOf(job.current?.of, of)) return;
    const left = new AbortController();
    let done = false;
    const mine = start(of, ask, left.signal);
    void mine.shots.then(() => {
      done = true;
    });
    return () => {
      if (done) return;
      left.abort();
      if (job.current === mine) job.current = null;
    };
  }, [of, coming, tries, start]);
  const again = useCallback(() => {
    job.current = null;
    setTaken(null);
    setTries((before) => before + 1);
  }, []);
  const isNow = taken !== null && isOf(taken.of, of);
  const failed = isNow && taken.shots === null;
  const shotsOf = useCallback(
    async (document: StudioDocument, left: AbortSignal) => {
      const now = job.current;
      if (now === null || !sameBesideBom(now.ask.document, document)) return null;
      const shots = await now.shots;
      if (shots !== null || left.aborted) return shots;
      if (job.current === now) return start(now.of, now.ask, left).shots;
      // Another press tries once more already, or the design has changed since.
      return isOf(job.current?.of, now.of) ? (job.current?.shots ?? null) : null;
    },
    [start],
  );
  return {
    shown: useSameFields<ViewsShown>({
      ...{ shots: taken?.shots ?? NONE, coming: ask !== null && !isNow },
      again: failed ? again : null,
    }),
    pictured: failed ? NOT_PICTURED : 'all',
    shotsOf,
  };
}
