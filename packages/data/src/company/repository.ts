import type { CompanyChange } from '@raylinea/contracts';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

/** The company itself. */
export function createCompanyRepository({ company }: ApiClient) {
  return {
    create: (body: { name: string; marketCode: string; timeZone?: string }) =>
      answerOf(company.create({ body }), 201),
    read: (signal?: AbortSignal) => answerOf(company.read({ fetchOptions: { signal } }), 200),
    change: (body: CompanyChange) => answerOf(company.change({ body }), 200),
    changeMarket: (marketCode: string) =>
      answerOf(company.changeMarket({ body: { marketCode } }), 200),
    download: (signal?: AbortSignal) =>
      answerOf(company.download({ fetchOptions: { signal } }), 200),
    askDownload: () => answerOf(company.askDownload(), 200),
    askDeletion: (typedName: string) => answerOf(company.askDeletion({ body: { typedName } }), 200),
    cancelDeletion: () => answerOf(company.cancelDeletion(), 204),
  };
}
export type CompanyRepository = ReturnType<typeof createCompanyRepository>;
