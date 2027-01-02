'use client';
import { READ_LINK_SECONDS, type Read } from '@raylinea/domain';
import { useState } from 'react';
import type { FileRepository } from '../file/repository';
import { useAction } from './action';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';

/** A link is read again well before it runs out. */
const LINK_EVERY_MS = (READ_LINK_SECONDS * 1_000) / 2;

type Upload = Parameters<FileRepository['upload']>[0];

/**
 * Sends one file, and says how much of it has left, from 0 to 1. Its id then goes into the record that
 * it belongs to.
 */
export function useUpload() {
  const { file } = useRepositories();
  const [share, setShare] = useState(0);
  const upload = useAction((input: Upload) => {
    setShare(0);
    return file.upload(input, { onShare: setShare });
  });
  return { ...upload, share };
}

/** An address to show or open a file; `null` asks for nothing. */
export function useFileLink(id: string | null): Read<string> {
  const { file } = useRepositories();
  return useCompanyRead(['file', id], async (signal) => (await file.link(id ?? '', signal)).url, {
    enabled: id !== null,
    every: () => LINK_EVERY_MS,
  });
}

/** The picture itself, for a page that reads its colours. */
export function useFileBytes(id: string | null): Read<Blob> {
  const { file } = useRepositories();
  return useCompanyRead(['file', id, 'bytes'], (signal) => file.bytes(id ?? '', signal), {
    enabled: id !== null,
  });
}

/** The same for all pictures of a list in one request, by file id. One that cannot be read is missing. */
export function useFileLinks(ids: readonly (string | null)[]): Read<ReadonlyMap<string, string>> {
  const { file } = useRepositories();
  const wanted = [...new Set(ids)].filter((id) => id !== null).sort();
  return useCompanyRead(
    ['file', 'links', wanted],
    async (signal) =>
      new Map((await file.links(wanted, signal)).map(({ id, url }) => [id, url] as const)),
    { enabled: wanted.length > 0, every: () => LINK_EVERY_MS },
  );
}
