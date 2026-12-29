'use client';
import type {
  DesignProposal,
  DesignProposalAnswer,
  DesignProposalWrite,
} from '@raylinea/contracts';
import { can, type History, type StudioDocument } from '@raylinea/domain';
import { type UseQueryResult, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { ApiError } from '../errors/errors';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { DesignActRefusedError } from '../studio/studio-repository';
import { useAction } from './action';
import type { BomRateQueue } from './bom-rate-queue';
import { useRepositories } from './context';
import { type CountedOnNow, designCountedNow, UnsavedError } from './design-counted-now';
import {
  type DesignProposalScreen,
  type ProposalAsks,
  type ProposalDoor,
  type ProposalTrouble,
  rowsAsked,
  type ToProposal,
} from './design-proposal-view';
import { useProposalCache } from './proposal-cache';
import { missingOf, readFailureOf } from './read';
import { useSameData, useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue, StudioSaveState } from './studio-save-queue';
import { houseStored, type useHouseCamera } from './use-house-camera';
import { useSession } from './use-session';
import { useTenantId } from './use-tenant-id';

const NOT_THERE = 404;

function troubleOf(error: unknown): ProposalTrouble {
  if (error instanceof UnsavedError) return 'unsaved';
  if (error instanceof DesignMovedOnError) return 'moved_on';
  if (error instanceof DesignActRefusedError) {
    return error.refusal === 'no_panels' ? 'no_panels' : 'closed';
  }
  return readFailureOf(error) === 'no_connection' ? 'offline' : 'failed';
}

/** `go`: to the one it has, which nothing is asked of. */
type Act =
  | DesignProposalWrite['act']
  | {
      readonly do: 'go';
      readonly proposalId: string;
      /** The version whose house has no pictures yet; `null`: none to take. */
      readonly houseWantedFor: string | null;
      /** What stood drawn at the press: that version, where its pictures are wanted. */
      readonly drawn: StudioDocument | undefined;
    };

/** What the person is asked, of the drawing it was worked out from. */
interface Asking {
  readonly of: ProposalAsks;
  readonly drawn: StudioDocument | undefined;
  /** *Open proposal* asked it: the proposal opens also when it is kept as it is. */
  readonly opening: boolean;
}

/** Opened as it is: nothing of it comes from the design by itself any more, or the person may not fill it. */
const opensAsItIs = ({ mayMake, proposal }: DesignProposal): boolean =>
  !mayMake || (proposal !== null && proposal.number !== null);

/** Until the answer is there a person who may write proposals sees the button wait, and not come later. */
function actOf(
  query: UseQueryResult<DesignProposal>,
  mayWrite: boolean,
): DesignProposalScreen['act'] {
  const { data, error } = query;
  if (data !== undefined) return data.proposal !== null ? 'open' : data.mayMake ? 'make' : null;
  // An api older than this has no proposal of a design.
  if (!mayWrite || (error instanceof ApiError && error.status === NOT_THERE)) return null;
  return missingOf(query) === 'coming' ? 'coming' : 'make';
}

/**
 * The proposal of the design: made with all the design has, opened, or filled again. Where that takes the place of
 * something that stands, the person sees it before and after, and says.
 */
export function useDesignProposal(input: {
  readonly designId: string;
  /** Its lead; `null` for a design of no lead, or before it is read. */
  readonly leadId: string | null;
  /** The Result step of a design with panels is in hand. */
  readonly on: boolean;
  readonly saving: StudioSaveState;
  readonly queue: Pick<
    StudioSaveQueue,
    'savedVersion' | 'lastTry' | 'unsaved' | 'isPast' | 'madeVersion'
  >;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly rates: Pick<BomRateQueue, 'held' | 'settled'>;
  readonly now: CountedOnNow;
  readonly house: ReturnType<typeof useHouseCamera>;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
}): DesignProposalScreen {
  const { designId, on, queue, latest, rates, readAgain, house } = input;
  const { designProposal, file } = useRepositories();
  const tenantId = useTenantId();
  const client = useQueryClient();
  const proposals = useProposalCache();
  const roles = useSession().user?.tenant?.roles ?? [];
  const now = useStableMoves(input.now);
  const key = queryKeys.studio.proposal(tenantId, designId);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => designProposal.read(designId, signal),
    enabled: tenantId !== '' && on,
    // The proposal is made, sent and thrown away on other pages.
    staleTime: 0,
  });
  const { data, refetch } = query;
  const proposal = data?.proposal ?? null;
  // A change of the design may put its proposal behind, and an Undo puts it right again.
  const saved = input.saving.kind === 'saved';
  const past = proposal !== null && queue.isPast(proposal.saved);
  useEffect(() => {
    if (on && saved && past) void refetch();
  }, [on, saved, past, refetch]);

  const [asks, setAsks] = useState<Asking | null>(null);
  if (!on && asks !== null) setAsks(null);
  // Who left the step, or the page, while a press was on its way is not taken to a proposal.
  const here = useRef(on);
  useEffect(() => {
    here.current = on;
    return () => {
      here.current = false;
    };
  }, [on]);
  /** The house as this version of the design has it, for the proposal that opens next. */
  const pictured = async (
    { proposalId, versionId }: { readonly proposalId: string; readonly versionId: string | null },
    drawn: StudioDocument | undefined,
  ) => {
    // Changed since, the 3D is of another version, and the pictures of a version are its own for good.
    const isOfIt = () => latest.current?.present === drawn;
    if (versionId === null || !isOfIt()) return;
    await house.take(async (taken) => {
      if (!isOfIt()) return;
      const files = await houseStored(file, designId, taken);
      await designProposal.keepHouse(designId, versionId, { files, googleMap: taken.googleMap });
      void client.invalidateQueries({ queryKey: key });
      void proposals.reread(proposalId);
    });
  };
  const send = useAction<Act, DesignProposalAnswer>(
    async (act) => {
      // The server prices the design by its rates, and the page is left after this: all that was typed is there first.
      await rates.settled();
      if (rates.held().sent.size > 0) throw new UnsavedError();
      if (act.do === 'go') {
        await queue.lastTry();
        if (queue.unsaved) throw new UnsavedError();
        const { proposalId, houseWantedFor, drawn } = act;
        await pictured({ proposalId, versionId: houseWantedFor }, drawn);
        return { answer: 'opened', proposalId };
      }
      const counted = await designCountedNow({ now, queue, latest });
      const drawn = latest.current?.present;
      const answer = await designProposal.make(designId, { ...counted, act });
      if (answer.answer !== 'asks') {
        const { proposalId, houseWantedFor: versionId = null } = answer;
        await pictured({ proposalId, versionId }, drawn);
      }
      return answer;
    },
    {
      onDone: (answer) => {
        void client.invalidateQueries({ queryKey: key });
        if (answer.answer !== 'asks') proposals.filled(answer.proposalId, input.leadId);
      },
      onFailed: (failure) => {
        // The next press is for the design, and its proposal, as they are saved now.
        if (failure instanceof DesignMovedOnError) void readAgain();
        setAsks(null);
        void refetch();
      },
    },
  );
  const { clear, isOut } = send;
  // What went wrong is of the design as it was then.
  useEffect(() => {
    if (!on || saved) clear();
  }, [on, saved, clear]);
  /** One of the design's own that was made for the customer opens as it was made, unless it was filled again. */
  const doorTo = (proposalId: string, filled: boolean): ProposalDoor => {
    const own = data?.proposal?.id === proposalId ? data.proposal : null;
    return {
      proposalId,
      page: !filled && own !== null && own.number !== null ? 'proposal' : 'builder',
    };
  };
  const run = async (act: Act, go: ToProposal, opening = act.do === 'open') => {
    const drawn = latest.current?.present;
    const ended = await send.run(act);
    if (ended.kind !== 'done' || !here.current) return;
    const { output } = ended;
    if (output.answer !== 'asks') {
      setAsks(null);
      go(doorTo(output.proposalId, output.answer === 'taken'));
      return;
    }
    const own = data?.proposal?.id === output.proposalId ? data.proposal : null;
    setAsks({
      of: { ...output, number: own?.number ?? null, rows: rowsAsked(output) },
      ...{ drawn, opening: own !== null && opening },
    });
  };
  // What is on its way is not taken back by a way out.
  const close = useCallback(() => {
    if (!isOut()) setAsks(null);
  }, [isOut]);
  const moves = useStableMoves<DesignProposalScreen['moves']>({
    open: (go) => {
      if (data === undefined || proposal === null || !opensAsItIs(data)) {
        void run({ do: 'open' }, go);
        return;
      }
      // Of this very save alone: one before or after it, here or on another page, is of another house.
      const isIt = data.mayMake && saved && queue.madeVersion(proposal.saved);
      const houseWantedFor = (isIt && proposal.houseWantedFor) || null;
      const drawn = latest.current?.present;
      void run({ do: 'go', proposalId: proposal.id, houseWantedFor, drawn }, go);
    },
    update: (go) => {
      if (proposal !== null) void run({ do: 'look', proposalId: proposal.id }, go);
    },
    take: (go) => {
      if (asks === null) return;
      const { proposalId, revision, after } = asks.of;
      const { price, batteryPrice } = after;
      // The design is another than the one the person compared: they see it again first.
      const seen = latest.current?.present === asks.drawn;
      const act: Act = seen
        ? { do: 'take', proposalId, revision, price, batteryPrice }
        : { do: 'look', proposalId };
      void run(act, go, asks.opening);
    },
    keep: (go) => {
      if (asks === null || isOut()) return;
      close();
      if (asks.opening) go(doorTo(asks.of.proposalId, false));
    },
    close,
  });
  const behind = useSameData(
    proposal?.changed && saved && !past
      ? {
          ...{ number: proposal.number, version: proposal.version },
          ...{ sentVersion: proposal.sentVersion, mayUpdate: data?.mayMake === true },
        }
      : null,
  );
  return useSameFields<DesignProposalScreen>({
    act: on ? actOf(query, can(roles, 'proposals.create_edit_proposals')) : null,
    behind: on ? behind : null,
    ...{ sending: send.pending, house },
    trouble: send.failure === null ? null : troubleOf(send.failure),
    maySend:
      data?.mayMake === true &&
      can(roles, 'proposals.send_proposals') &&
      (proposal === null || proposal.sentVersion === null),
    asks: asks?.of ?? null,
    moves,
  });
}
