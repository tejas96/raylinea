'use client';
import type { DesignDetail, PaperFile } from '@raylinea/contracts';
import {
  bomReaderFor,
  type DesignSignKind,
  type DrawingReader,
  type StudioDocument,
} from '@raylinea/domain';
import { useCallback, useEffect, useState } from 'react';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { DrawingsNotSignedError } from '../studio/drawings-paper-repository';
import { PaperUnreadableError } from '../studio/paper-set-repository';
import type { ApprovalScreen } from './approval-view';
import { fileOnceMade, settledFrom, stillAsked } from './bom-paper-waits';
import type { PaperHands } from './bom-papers-view';
import { useRepositories } from './context';
import { isSamePapers } from './paper-set-list';
import type {
  LeftOutOfSet,
  PaperInSet,
  PaperSetAsk,
  PaperSetChoice,
  PaperSetScreen,
} from './paper-set-view';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { useBasisPaper } from './use-basis-paper';
import type { useBomPapers } from './use-bom-papers';
import type { useDrawingsPaper } from './use-drawings-paper';
import type { useEnergyPaper } from './use-energy-paper';
import { type PaperPressed, SiteUnsavedError, usePaperPresses } from './use-paper-presses';

/** The design and its site as a press found them: a file that waits for its second press is of these. */
interface Stands {
  readonly design: StudioDocument | null | undefined;
  readonly site: DesignDetail['site'] | null | undefined;
}
const isStill = (was: Stands | null, now: Stands | null) =>
  was !== null && now !== null && was.design === now.design && was.site === now.site;

/** The papers of one press. */
interface Made {
  readonly of: Stands | null;
  readonly papers: readonly PaperInSet[];
}

type Out = PaperPressed<PaperSetAsk, { readonly of: Stands | null }>;
const IDLE: Out = { kind: 'idle' };
const PLACE = 'set';
const NO_SIGNS: readonly DesignSignKind[] = [];
const WHOLE: LeftOutOfSet = { views: null, shade: 'in' };
const USUAL: PaperSetChoice = {
  ...{ changed: new Map(), withRates: false },
  connection: { consumer: null, application: null },
};

/** The building of the certificate that this is; `null`: it is another paper. */
function certificateOf(papers: readonly PaperInSet[], id: string): PaperSetScreen['unreadable'] {
  const of = papers.find(({ paper }) => paper.id === id);
  return of?.kind === 'roof' ? of.paper.house : null;
}

/** A paper of the set, where it is asked for. */
async function askedFor<Paper>(
  isAsked: boolean,
  makeIt: () => Promise<Paper>,
  signal: AbortSignal,
): Promise<Paper | null> {
  const made = isAsked ? await makeIt() : null;
  stillAsked(signal);
  return made;
}

/** The signs that the server missed, and the signs as this device knew them then. */
interface Refused {
  readonly missing: readonly DesignSignKind[];
  readonly signed: ApprovalScreen['signed'];
}

/** What a person picks of a set: for another reader they pick anew, and the power company's numbers stay typed. */
function useChoice(reader: DrawingReader | null) {
  const [choice, setChoice] = useState(USUAL);
  const [of, setOf] = useState(reader);
  if (of !== reader) {
    setOf(reader);
    setChoice(({ connection }) => ({ ...USUAL, connection }));
  }
  return {
    choice,
    moves: useStableMoves<Pick<PaperSetScreen['moves'], 'tick' | 'rates' | 'number'>>({
      tick: (key, on) =>
        setChoice((was) => ({ ...was, changed: new Map([...was.changed, [key, on]]) })),
      rates: (withRates) => setChoice((was) => ({ ...was, withRates })),
      number: (which, typed) =>
        setChoice((was) => ({ ...was, connection: { ...was.connection, [which]: typed } })),
    }),
  };
}

/**
 * The papers of a design for one reader: each is made by its own route from the design as it is saved, looked at one
 * under the other, and saved or sent as one PDF.
 */
export function usePaperSet(input: {
  readonly designId: string;
  /** Who the page that prints them is at; `null`: it is closed. */
  readonly reader: DrawingReader | null;
  readonly facts: Pick<PaperSetScreen, 'company' | 'energy' | 'bom' | 'rates'>;
  readonly makes: {
    readonly drawings: ReturnType<typeof useDrawingsPaper>['make'];
    readonly bom: ReturnType<typeof useBomPapers>['make'];
    readonly energy: ReturnType<typeof useEnergyPaper>['make'];
    readonly basis: ReturnType<typeof useBasisPaper>['make'];
  };
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
  /** `null`: the site has not yet what was told on this page. */
  readonly stands: () => Stands | null;
  /** Whether the site has what was told on this page; what it has not yet is sent, or sent again. */
  readonly keepSite: () => Promise<boolean>;
  /** The signs as this device knows them, and the way to read them again: the server may know of one less. */
  readonly signed: ApprovalScreen['signed'];
  readonly signsAgain: () => void;
}): {
  readonly screen: PaperSetScreen;
  /** The papers on the screen close; `false` with none there. */
  readonly back: () => boolean;
} {
  const { designId, reader, makes, signed } = input;
  const { drawingsPaper, bomPaper, energyPaper, basisPaper, roofPaper, paperSet } =
    useRepositories();
  const { outOf, press, leave } = usePaperPresses<
    typeof PLACE,
    PaperSetAsk,
    { readonly of: Stands | null }
  >();
  const { choice, moves: picks } = useChoice(reader);
  const [shown, setShown] = useState<(NonNullable<PaperSetScreen['shown']> & Made) | null>(null);
  const [leftOut, setLeftOut] = useState(WHOLE);
  const [refused, setRefused] = useState<Refused | null>(null);
  const [unreadable, setUnreadable] = useState<PaperSetScreen['unreadable']>(null);
  // Signs that are read since say themselves what is missing, and the refusal of before them is told no more.
  const refusal = refused?.signed === signed ? refused : null;
  const last = outOf(PLACE);
  // What it waits for is said by the signs themselves, which papers in sight cover, and the same ask would only wait again.
  const isWaiting = last.kind === 'failed' && last.why === 'not_signed' && shown === null;
  const close = useCallback(() => {
    leave(PLACE);
    setShown(null);
    setLeftOut(WHOLE);
  }, [leave]);
  // Another choice is another set, and with the page closed nobody waits for one.
  useEffect(
    () => (choice === null || reader === null ? undefined : close),
    [choice, reader, close],
  );
  useEffect(() => (reader === null ? undefined : () => setRefused(null)), [reader]);
  // A press goes on after it waited for the site to be saved.
  const now = useStableMoves({
    siteComing: () => input.facts.company.saving.pending,
    stands: input.stands,
  });

  const drawingsOf = async (ask: PaperSetAsk, signal: AbortSignal) => {
    const { reader: forWhom, drawings, connection } = ask;
    if (drawings.length === 0) return null;
    return makes
      .drawings({ reader: forWhom, drawings, connection }, signal)
      .catch((error: unknown) => {
        if (error instanceof DrawingsNotSignedError) {
          // One that was let go is of another reader, or of a page that closed.
          if (!signal.aborted) setRefused({ missing: error.missing, signed });
          input.signsAgain();
        }
        throw error;
      });
  };

  /** The company and its load are told on this page, and the papers say them: not what the site had before. */
  const siteKept = async (signal: AbortSignal) => {
    const isKept = await input.keepSite();
    stillAsked(signal);
    if (!isKept) throw new SiteUnsavedError();
    // The papers are of the site as it stands here, and that comes a moment after its save.
    await settledFrom(now.siteComing, signal);
  };

  /**
   * One after the other: the drawings and the report share the one camera of the house. Where the design was saved
   * between two of them, the api refuses the set.
   */
  const make = async (ask: PaperSetAsk, hands: PaperHands, signal: AbortSignal): Promise<Made> => {
    await siteKept(signal);
    const standing = now.stands();
    const drawings = await drawingsOf(ask, signal);
    stillAsked(signal);
    const { withRates } = ask;
    const of = { reader: bomReaderFor(ask.reader), size: 'a4', withRates } as const;
    const bom = await askedFor(ask.bom, () => makes.bom(of, hands, signal), signal);
    const energy = await askedFor(ask.energy, () => makes.energy(signal), signal);
    const basis = await askedFor(ask.basis, () => makes.basis(signal), signal);
    setLeftOut({ views: drawings?.viewsLeftOut ?? null, shade: energy?.shade ?? 'in' });
    return {
      of: standing,
      papers: [
        ...(drawings === null ? [] : [{ kind: 'drawings', paper: drawings.paper } as const]),
        ...(bom === null ? [] : [{ kind: 'bom', paper: bom } as const]),
        ...(energy === null ? [] : [{ kind: 'energy', paper: energy.paper } as const]),
        ...(basis === null ? [] : [{ kind: 'basis', paper: basis } as const]),
        ...ask.roofs.map((paper) => ({ kind: 'roof', paper }) as const),
      ],
    };
  };

  /** One paper has a PDF of its own; more are named as a set, and its PDF is theirs. */
  const fileOf = async (
    papers: readonly PaperInSet[],
    forWhom: DrawingReader,
  ): Promise<(asked: AbortSignal) => Promise<PaperFile | null>> => {
    const [first, ...more] = papers;
    if (first === undefined) throw new Error('No paper is asked for.');
    if (more.length === 0) {
      const { id } = first.paper;
      const own = {
        ...{ drawings: drawingsPaper.pdf, bom: bomPaper.pdf, energy: energyPaper.pdf },
        ...{ basis: basisPaper.pdf, roof: roofPaper.file },
      };
      return (asked) => own[first.kind](designId, id, asked);
    }
    const ids = papers.map(({ paper }) => paper.id);
    const { id } = await paperSet
      .make(designId, { reader: forWhom, papers: ids })
      .catch(async (error: unknown) => {
        // The next press is for the design as it is saved now.
        if (error instanceof DesignMovedOnError) await input.readAgain();
        throw error;
      });
    return (asked) =>
      paperSet.pdf(designId, id, asked).catch((error: unknown) => {
        if (error instanceof PaperUnreadableError)
          setUnreadable(certificateOf(papers, error.paper));
        throw error;
      });
  };

  /** One press, from the papers to the hands that take their file. */
  const take = async (
    ask: PaperSetAsk,
    hands: PaperHands,
    signal: AbortSignal,
    refusedFile: () => void,
  ): Promise<Out> => {
    setUnreadable(null);
    const holds = shown !== null && ask.use !== 'look';
    const made = holds ? shown : await make(ask, hands, signal);
    const { of, papers } = made;
    if (ask.use === 'look') {
      setShown({ ask, ...made });
      return IDLE;
    }
    const read = await fileOf(papers, ask.reader);
    stillAsked(signal);
    const file = await fileOnceMade(read, signal);
    stillAsked(signal);
    const go = await hands.take(file, signal, refusedFile);
    return go === null ? IDLE : { kind: 'made', ask, of, go };
  };

  const moves = useStableMoves<PaperSetScreen['moves']>({
    ...picks,
    take: (ask, hands) => {
      const before = outOf(PLACE);
      // The papers in sight are the ones that leave, whatever the design is by now.
      const waits =
        before.kind === 'made' &&
        before.ask.use === ask.use &&
        isSamePapers(before.ask, ask) &&
        (shown !== null || isStill(before.of, now.stands()));
      void press(PLACE, ask, (signal, refusedFile) =>
        waits ? before.go().then(() => IDLE) : take(ask, hands, signal, refusedFile),
      );
    },
    close,
  });
  return {
    screen: useSameFields<PaperSetScreen>({
      ...{ ...input.facts, choice, shown, leftOut, moves },
      ...{ out: isWaiting ? IDLE : last, missing: refusal?.missing ?? NO_SIGNS, unreadable },
    }),
    back: () => {
      if (shown === null) return false;
      close();
      return true;
    },
  };
}
