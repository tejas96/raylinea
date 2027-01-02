import type {
  CompanyCard,
  CompanyCardTaken,
  DealCard,
  DealCardTaken,
  DealRead,
  DesignRead,
  LentToken,
  OpenedDesign,
  ProposalDefaults,
  ProposalDefaultsTaken,
  ProposalRead,
  SessionAsk,
} from '@raylinea/contracts';
import { createStudioClient, type StudioClient } from '../client/client';
import { bodyAt } from '../errors/errors';
import { createTransport } from '../transport/transport';
import { createStudioDealsRepository } from './deals-repository';

/** What a product's own server asks of the studio, with its secret key. */
export interface ProductCalls {
  /** The ids in these addresses are the product's own. */
  sendCompany(company: string, card: CompanyCard): Promise<CompanyCardTaken>;
  /** What every new proposal of the company starts with, whole: a field left out is the standard again. */
  sendProposalDefaults(company: string, defaults: ProposalDefaults): Promise<ProposalDefaultsTaken>;
  sendDeal(company: string, deal: string, card: DealCard): Promise<DealCardTaken>;
  /** A deal as it is now, with its designs and its proposals; each of the two is then read by its own id. */
  readDeal(company: string, deal: string): Promise<DealRead>;
  readDesign(company: string, deal: string, design: string): Promise<DesignRead>;
  readProposal(company: string, deal: string, proposal: string): Promise<ProposalRead>;
  /** A token of 15 minutes for one person, for the page that shows the studio to them. */
  lend(who: SessionAsk): Promise<LentToken>;
  /** The deal's design, opened or made as that person; `dealId` is the studio's id of it. */
  openDesign(who: SessionAsk, dealId: string): Promise<OpenedDesign>;
}

const clientWith = (baseUrl: string, bearer: string): StudioClient =>
  createStudioClient(
    baseUrl,
    createTransport({ mode: 'server', headers: { authorization: `Bearer ${bearer}` } }),
  );

export function createProductCalls(baseUrl: string, key: string): ProductCalls {
  const { cards, reads } = clientWith(baseUrl, key);
  const lend = (body: SessionAsk) => bodyAt(() => cards.session({ body }), 200);
  return {
    sendCompany: (company, body) => bodyAt(() => cards.company({ params: { company }, body }), 200),
    sendProposalDefaults: (company, body) =>
      bodyAt(() => cards.proposalDefaults({ params: { company }, body }), 200),
    sendDeal: (company, deal, body) =>
      bodyAt(() => cards.deal({ params: { company, deal }, body }), 200),
    readDeal: (company, deal) => bodyAt(() => reads.deal({ params: { company, deal } }), 200),
    readDesign: (company, deal, design) =>
      bodyAt(() => reads.design({ params: { company, deal, design }, query: {} }), 200),
    readProposal: (company, deal, proposal) =>
      bodyAt(() => reads.proposal({ params: { company, deal, proposal } }), 200),
    lend,
    async openDesign(who, dealId) {
      const { token } = await lend(who);
      return createStudioDealsRepository(clientWith(baseUrl, token)).openDesign(dealId);
    },
  };
}

/** The websites that may show the studio, read by its own web server for the browser. */
export async function readFrameOrigins(baseUrl: string): Promise<readonly string[]> {
  const api = createStudioClient(baseUrl, createTransport({ mode: 'server', headers: {} }));
  return (await bodyAt(() => api.session.frameOrigins(), 200)).origins;
}
