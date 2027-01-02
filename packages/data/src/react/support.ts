'use client';
import type { SupportMessage } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useWrite } from './write';

/** What the person wrote to whoever runs the product, the newest first, with the answers. */
export function useSupportMessages(options?: {
  readonly enabled?: boolean;
}): Read<readonly SupportMessage[]> {
  const { support } = useRepositories();
  return useCompanyRead(companyReads.supportMessages(), support.messages, {
    ...options,
    isEmpty: (messages) => messages.length === 0,
  });
}

export function useWriteToSupport() {
  const { support } = useRepositories();
  return useWrite(support.write);
}
