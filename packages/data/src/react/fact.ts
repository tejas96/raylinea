'use client';
import type { FactBookRead } from '@raylinea/contracts';
import type { Read, SubjectKind } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';

/** All that is known of a record, by the permanent names of `FACT_CATALOGUE`. */
export function useFacts(kind: SubjectKind, id: string): Read<FactBookRead> {
  const { fact } = useRepositories();
  return useCompanyRead(companyReads.facts(kind, id), (signal) => fact.read(kind, id, signal));
}
