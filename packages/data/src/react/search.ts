'use client';
import type { Found } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useSettled } from './settled';

/** Records for the search box. Nothing typed asks for nothing and stays `loading`: show the pages then. */
export function useSearch(typed: string): Read<readonly Found[]> {
  const { search } = useRepositories();
  const text = useSettled(typed.trim());
  return useCompanyRead(companyReads.found(text), (signal) => search.find(text, signal), {
    enabled: text !== '',
    isEmpty: (found) => found.length === 0,
  });
}
