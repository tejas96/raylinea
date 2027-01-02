import type { CompanyChange, MarketChoice } from '@raylinea/contracts';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

/** The company itself. */
export function createCompanyRepository({ company }: ApiClient) {
  return {
    create: (body: MarketChoice & { name: string; timeZone?: string }) =>
      answerOf(company.create({ body }), 201),
    read: (signal?: AbortSignal) => answerOf(company.read({ fetchOptions: { signal } }), 200),
    change: (body: CompanyChange) => answerOf(company.change({ body }), 200),
    changeMarket: (body: MarketChoice) => answerOf(company.changeMarket({ body }), 200),
    download: (signal?: AbortSignal) =>
      answerOf(company.download({ fetchOptions: { signal } }), 200),
    askDownload: () => answerOf(company.askDownload(), 200),
    askDeletion: (typedName: string) => answerOf(company.askDeletion({ body: { typedName } }), 200),
    cancelDeletion: () => answerOf(company.cancelDeletion(), 204),
  };
}
export type CompanyRepository = ReturnType<typeof createCompanyRepository>;
