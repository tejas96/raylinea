import type { ComposedMessage } from '@raylinea/contracts';
import type { OpenMadeFile } from './use-made-file';

/**
 * Where the track screen leads and what the device does for it — the app's adapter (the router,
 * the dialler, the chat picker, the clipboard, a file opened). The hook decides WHEN; the adapter
 * only performs.
 */
export interface ProposalTrackMoves {
  toBuilder(proposalId: string): void;
  toDocument(proposalId: string): void;
  toVersions(proposalId: string): void;
  toLinks(proposalId: string): void;
  /** The lead, where its open task is worked and *Mark won* stands. */
  toLead(leadId: string): void;
  toProject(projectId: string): void;
  /** The lead's page, whose dialler answers a customer who may not be dialled here. */
  callLead(leadId: string): void;
  /** Hands the customer's number to the device's dialler — the shipped `tel:` move. */
  dial(phoneE164: string): void;
  /**
   * Opens the customer's chat with the words typed — the person picks the chat and sends. Called
   * only with a chat address; a market with no chat app copies the words (`chatOrCopy`).
   */
  openChat(message: ComposedMessage): void;
  /** Copies the text; `copied` runs once it is on the clipboard, `notCopied` when the device refuses. */
  copy(text: string, copied: () => void, notCopied: () => void): void;
  /** Opens a stored file — the PDF — where the device opens one. */
  readonly openFile: OpenMadeFile;
  /** The company profile's tax part, for the first send's *Add it*. */
  toTaxNumber(): void;
  /** The design the proposal stands on, at its Result. */
  toDesign(designId: string): void;
}
