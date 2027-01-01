'use client';
import type { ProposalDoor, ToProposal } from '@raylinea/data/react';
import { useRouter } from 'next/navigation';
import { useCallback, useSyncExternalStore } from 'react';
import { useStudioHost } from '../../host/studio-host';
import {
  inPhoneWebView,
  proposalsFromPhone,
  proposalsInPhone,
  proposalToPhone,
} from '../../host/web-view-host';

const listen = (onChange: () => void) =>
  inPhoneWebView() ? proposalsFromPhone(onChange) : () => undefined;
const opens = () => !inPhoneWebView() || proposalsInPhone();

/**
 * The way from the studio to a proposal: in a browser its own page; inside the phone app the app's own screen, where
 * it is new enough to say so. `null`: an app too old for it, and the proposal waits in its list.
 */
export function useProposalDoor(): ToProposal | null {
  const router = useRouter();
  const { paths } = useStudioHost();
  const leaves = useSyncExternalStore(listen, opens, opens);
  const go = useCallback(
    ({ proposalId, page }: ProposalDoor) => {
      if (inPhoneWebView()) {
        if (proposalsInPhone()) proposalToPhone(proposalId, page);
        return;
      }
      router.push(
        page === 'builder' ? paths.proposalBuilder(proposalId) : paths.proposal(proposalId),
      );
    },
    [router, paths],
  );
  return leaves ? go : null;
}
