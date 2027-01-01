'use client';
import { copyText, openExternal, saveFile } from '@raylinea/ui/web';
import { useRouter } from 'next/navigation';
import { useStudioHost } from '../../host/studio-host';

/**
 * The web's own moves off a proposal page — the platform adapter every proposal view model is
 * handed: the router, the customer's chat opened in a new tab, the clipboard and a stored file
 * saved. The person sends a message themself; nothing here claims a delivery.
 */
export function useProposalMoves() {
  const router = useRouter();
  const { paths, product } = useStudioHost();
  /** To a page of the product around; its act is not offered where there is none. */
  const toProduct = (path: string | undefined) => {
    if (path !== undefined) router.push(path);
  };
  const copy = copyText;
  return {
    toList: () => router.push(paths.proposals),
    toProposal: (proposalId: string) => router.push(paths.proposal(proposalId)),
    toShare: (proposalId: string) => router.push(paths.proposal(proposalId, true)),
    toBuilder: (proposalId: string) => router.push(paths.proposalBuilder(proposalId)),
    toDocument: (proposalId: string, version?: number) =>
      router.push(paths.proposalDocument(proposalId, version)),
    toVersions: (proposalId: string) => router.push(paths.proposalVersions(proposalId)),
    toLinks: (proposalId: string) => router.push(paths.proposalLinks(proposalId)),
    toLead: (leadId: string) => toProduct(product?.lead(leadId)),
    /** The lead's page, whose dialler answers a customer who may not be dialled from here. */
    callLead: (leadId: string) => toProduct(product?.lead(leadId)),
    /** Hands the number to the device's dialler — a `tel:` link, as Lead Detail's *Call*. */
    dial: (phoneE164: string) => window.location.assign(`tel:${phoneE164}`),
    toLeadWon: (leadId: string) => toProduct(product?.leadWon(leadId)),
    toProject: (projectId: string) => toProduct(product?.project(projectId)),
    toDesign: (designId: string) => router.push(paths.designResult(designId)),
    toTaxNumber: () => toProduct(product?.companyProfile),
    /**
     * The chat opens with the words typed. The view model hands over only a message with a chat
     * address: where the market names none, it copies the words itself (`chatOrCopy`).
     */
    openChat: (message: { chatUri: string | null }) => {
      if (message.chatUri !== null) openExternal(message.chatUri);
    },
    copy,
    openFile: saveFile,
    /** The share sheet opened once on arrival: the address then drops its mark. */
    dropShareMark: (proposalId: string) =>
      router.replace(paths.proposal(proposalId), { scroll: false }),
  };
}

export type ProposalMoves = ReturnType<typeof useProposalMoves>;
