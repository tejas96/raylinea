'use client';
import type {
  CompanyAccount,
  CompanyRegistration,
  NewRegistration,
  RegistrationChange,
} from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useWrite } from './write';

/** The licences and entries of the company. Only for who may change its numbers or the company. */
export function useRegistrations(
  { enabled }: { readonly enabled: boolean } = { enabled: true },
): Read<readonly CompanyRegistration[]> {
  const { companyPapers } = useRepositories();
  return useCompanyRead(companyReads.registrations(), companyPapers.registrations, { enabled });
}

/** Adds a new one, or changes the one that `id` and `version` name. */
export function useSaveRegistration() {
  const { companyPapers } = useRepositories();
  return useWrite(
    (sent: NewRegistration & { readonly saved?: Pick<CompanyRegistration, 'id' | 'version'> }) => {
      const { saved, type, ...fields } = sent;
      if (saved === undefined) return companyPapers.addRegistration({ type, ...fields });
      const change: RegistrationChange = { ...fields, version: saved.version };
      return companyPapers.changeRegistration({ id: saved.id, ...change });
    },
  );
}

export function useRemoveRegistration() {
  const { companyPapers } = useRepositories();
  return useWrite(companyPapers.removeRegistration);
}

/** Where the company is paid, the hidden numbers by their last signs. */
export function useAccounts(): Read<readonly CompanyAccount[]> {
  const { companyPapers } = useRepositories();
  return useCompanyRead(companyReads.accounts(), companyPapers.accounts);
}

export function useSaveAccount() {
  const { companyPapers } = useRepositories();
  return useWrite(
    (sent: {
      readonly fields: Readonly<Record<string, string>>;
      readonly saved?: Pick<CompanyAccount, 'id' | 'version'>;
    }) =>
      sent.saved === undefined
        ? companyPapers.addAccount(sent.fields)
        : companyPapers.changeAccount({
            id: sent.saved.id,
            version: sent.saved.version,
            fields: sent.fields,
          }),
  );
}

export function useAccountActs() {
  const { companyPapers } = useRepositories();
  return {
    putOnInvoices: useWrite(companyPapers.putOnInvoices),
    remove: useWrite(companyPapers.removeAccount),
  };
}
