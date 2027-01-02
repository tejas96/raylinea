'use client';
import type { CompanyDownload, CompanyProfile, MarketChoice } from '@raylinea/contracts';
import { BRAND_COLOUR_PATTERN, isPaleOnPaper, type Read, zoneName } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useEntry, useWrite } from './write';

const DOWNLOAD_ASK_MS = 3_000;

export function useCompany(options?: { readonly enabled?: boolean }): Read<CompanyProfile> {
  const { company } = useRepositories();
  return useCompanyRead(companyReads.company(), company.read, options);
}

/** Makes a company and enters it. Its clock starts as the founder's device has it, where the country has that zone. */
export function useCreateCompany() {
  const { company } = useRepositories();
  return useEntry((typed: MarketChoice & { readonly name: string }) =>
    company.create({ ...typed, timeZone: zoneName() }),
  );
}

export function useChangeCompany() {
  const { company } = useRepositories();
  return useWrite(company.change);
}

export function useChangeMarket() {
  const { company } = useRepositories();
  return useWrite(company.changeMarket);
}

/** Asks by itself while the file is being made. */
export function useCompanyDownload(): Read<CompanyDownload> {
  const { company } = useRepositories();
  return useCompanyRead(companyReads.companyDownload(), company.download, {
    every: (download) => (download?.state === 'running' ? DOWNLOAD_ASK_MS : false),
  });
}

export function useAskDownload() {
  const { company } = useRepositories();
  return useWrite((_: undefined) => company.askDownload());
}

export function useDeleteCompany() {
  const { company } = useRepositories();
  return useWrite(company.askDeletion);
}

export function useKeepCompany() {
  const { company } = useRepositories();
  return useWrite((_: undefined) => company.cancelDeletion());
}

const COLOUR = new RegExp(BRAND_COLOUR_PATTERN, 'i');

/** What is to be said about a typed colour of the company: it is no colour, or hard to see on paper. */
export function useColourCheck(): (typed: string) => 'unread' | 'pale' | null {
  return (typed) => {
    if (!COLOUR.test(typed)) return 'unread';
    return isPaleOnPaper(typed) ? 'pale' : null;
  };
}
