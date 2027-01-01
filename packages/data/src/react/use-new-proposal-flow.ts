'use client';
import type { ProposalRow } from '@raylinea/contracts';
import type { DealSegment, Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useInsertionEffect, useLayoutEffect, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import type { ProposalActFailure } from './proposal-cache';
import { type PickableLead, usePickableLeads } from './use-pickable-leads';
import { useProposalStart } from './use-proposal-start';
import { type ProposalStartSheetState, useProposalStartSheet } from './use-proposal-start-sheet';
import { useTenantId } from './use-tenant-id';

/** Where a start opens: the builder on a proposal, or the Site details of a design just made. */
export interface NewProposalMoves {
  toBuilder(proposalId: string): void;
  toSiteDetails(designId: string): void;
}

/**
 * What stands over the list: quick add for a new customer, the picker of a copy and of the separate
 * studio's *New proposal*, or the start sheet on the lead that either gave.
 */
export type NewProposalStage = 'capture' | 'pick' | 'start';

export interface NewProposalFlow {
  readonly stage: NewProposalStage | null;
  /** The proposal being copied for another lead; `null` on a plain New proposal. */
  readonly copyOf: ProposalRow | null;
  /**
   * *New proposal*: quick add opens first, so every proposal hangs on a lead. In the separate studio a
   * customer comes from the product, so the picker opens.
   */
  openNew(): void;
  /** *Copy for another lead*: the picker opens first. */
  openCopy(row: ProposalRow): void;
  /** Every way out with nothing started; refused while a start is out. */
  close(): void;
  readonly picker: {
    readonly query: string;
    setQuery(query: string): void;
    /** The reader's leads, newest first, narrowed by the query. */
    readonly leads: Read<readonly PickableLead[]>;
    /** The lead whose proposal is being started. */
    readonly pendingId: string | null;
    pick(leadId: string): void;
    /** *A new customer*: the capture, with the copy still in hand; `null` in the separate studio. */
    readonly newCustomer: (() => void) | null;
  };
  /**
   * The lead quick add saved, or the existing lead it was pointed at. A plain New proposal opens
   * the start sheet on it, Quick picked first on a home lead and Full on any other — the lead's own
   * kind decides, the capture's only until the lead is read; a copy starts at once, bringing its
   * source's own mode.
   */
  startOn(leadId: string, segment: DealSegment | null): void;
  /** The start sheet over the list, open at stage `start`. */
  readonly start: ProposalStartSheetState;
  /** The customer's name the start sheet's copy line greets; `null` until the lead is read. */
  readonly customerName: string | null;
  /** The lead's segment — a business is greeted by its whole name. */
  readonly customerSegment: DealSegment | null;
  readonly starting: boolean;
  readonly failure: ProposalActFailure | null;
}

/**
 * *New proposal* and *Copy for another lead* on the proposals list: a
 * lead first — captured, or picked — then start-or-resume on it, and the builder opens on what the
 * server answered. Closing the capture creates neither a lead nor a proposal.
 */
export function useNewProposalFlow(moves: NewProposalMoves): NewProposalFlow {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const [stage, setStage] = useState<NewProposalStage | null>(null);
  const [copyOf, setCopyOf] = useState<ProposalRow | null>(null);
  const [query, setQuery] = useState('');
  const [pendingId, setPendingId] = useState<string | null>(null);
  const start = useProposalStart(false);
  const [captured, setCaptured] = useState<{
    readonly leadId: string;
    readonly segment: DealSegment | null;
    /** Known from the picker; a lead just captured is read for it. */
    readonly name: string | null;
  } | null>(null);
  const picked = usePickableLeads(query, stage === 'pick');
  const capturedLead = useQuery({
    queryKey: queryKeys.crm.lead(tenantId, captured?.leadId ?? ''),
    queryFn: ({ signal }) => repositories.leads.detail(captured?.leadId ?? '', signal),
    enabled: tenantId !== '' && captured !== null && !picked.fromProduct,
  });
  const segment = capturedLead.data?.lead.segment ?? captured?.segment ?? null;
  const latestMoves = useRef(moves);
  useLayoutEffect(() => {
    latestMoves.current = moves;
  });
  const sheet = useProposalStartSheet(captured?.leadId ?? null, segment === 'residential', {
    toBuilder: (proposalId) => {
      setStage(null);
      setCaptured(null);
      latestMoves.current.toBuilder(proposalId);
    },
    toSiteDetails: (designId) => {
      setStage(null);
      setCaptured(null);
      latestMoves.current.toSiteDetails(designId);
    },
  });
  const clear = useRef(start.clear);
  useInsertionEffect(() => {
    clear.current = start.clear;
  });
  const { started } = start;
  useEffect(() => {
    if (started === null) return;
    setStage(null);
    setCopyOf(null);
    setPendingId(null);
    clear.current();
    latestMoves.current.toBuilder(started.proposal.id);
  }, [started]);

  const startOn = (leadId: string, kind: DealSegment | null, name: string | null = null) => {
    if (copyOf === null) {
      setCaptured({ leadId, segment: kind, name });
      setStage('start');
      sheet.show();
      return;
    }
    setPendingId(leadId);
    start.start({
      leadId,
      quickMode: false,
      copyOf: copyOf.id,
    });
  };
  return {
    stage,
    copyOf,
    openNew: () => {
      start.clear();
      setCopyOf(null);
      setQuery('');
      setStage(picked.fromProduct ? 'pick' : 'capture');
    },
    openCopy: (row) => {
      start.clear();
      setCopyOf(row);
      setQuery('');
      setStage('pick');
    },
    close: () => {
      if (start.starting || sheet.sheet.starting) return;
      setStage(null);
      setCopyOf(null);
      setPendingId(null);
      setCaptured(null);
    },
    picker: {
      query,
      setQuery,
      leads: picked.read,
      pendingId: start.starting ? pendingId : null,
      pick: (leadId) => {
        const lead = picked.rows.find((one) => one.id === leadId);
        startOn(leadId, lead?.segment ?? null, lead?.name ?? null);
      },
      newCustomer: picked.fromProduct ? null : () => setStage('capture'),
    },
    startOn,
    start: {
      ...sheet.sheet,
      open: stage === 'start' && sheet.sheet.open,
      close: () => {
        if (sheet.sheet.starting) return;
        sheet.sheet.close();
        setStage(null);
        setCaptured(null);
      },
    },
    customerName: capturedLead.data?.lead.name ?? captured?.name ?? null,
    customerSegment: segment,
    starting: start.starting,
    failure: start.failure,
  };
}
