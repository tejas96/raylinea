import type { NewRegistration, RegistrationChange } from '@raylinea/contracts';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

type Fields = Readonly<Record<string, string>>;

/** What stands on the papers of the company beside its profile: licences, and where it is paid. */
export function createCompanyPapersRepository({ registration, account }: ApiClient) {
  return {
    registrations: async (signal?: AbortSignal) =>
      (await answerOf(registration.list({ fetchOptions: { signal } }), 200)).items,
    addRegistration: (body: NewRegistration) => answerOf(registration.add({ body }), 201),
    changeRegistration: ({ id, ...body }: RegistrationChange & { readonly id: string }) =>
      answerOf(registration.change({ params: { id }, body }), 200),
    removeRegistration: (id: string) => answerOf(registration.remove({ params: { id } }), 204),
    accounts: async (signal?: AbortSignal) =>
      (await answerOf(account.list({ fetchOptions: { signal } }), 200)).items,
    addAccount: (fields: Fields) => answerOf(account.add({ body: { fields: { ...fields } } }), 201),
    changeAccount: (sent: {
      readonly id: string;
      readonly version: number;
      readonly fields: Fields;
    }) => {
      const { id, version, fields } = sent;
      return answerOf(account.change({ params: { id }, body: { version, fields } }), 200);
    },
    putOnInvoices: (id: string) => answerOf(account.putOnInvoices({ params: { id } }), 200),
    removeAccount: (id: string) => answerOf(account.remove({ params: { id } }), 204),
  };
}
export type CompanyPapersRepository = ReturnType<typeof createCompanyPapersRepository>;
