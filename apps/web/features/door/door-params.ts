'use client';
import { useSearchParams } from 'next/navigation';
import { ownAddress } from '../shared';
import { useHash } from './use-hash';

interface Asked {
  /** The page to open when the door opens: the one that was asked for, or the start. `null` while not known. */
  readonly next: string | null;
  /** Who is to sign in, when the page before knew it. */
  readonly login: string;
}

/** What the page before handed on. An invite goes behind the `#`, with its secret and its address. */
export function useAsked(): Asked {
  const open = useSearchParams().get('next');
  const hash = useHash();
  const hidden = new URLSearchParams(hash ?? '');
  const isKnown = open !== null || hash !== null;
  return {
    next: isKnown ? ownAddress(open ?? hidden.get('next')) : null,
    login: hidden.get('login') ?? '',
  };
}

/** The address of a page of the door that hands `next` on. One with a secret stays behind the `#`. */
export function withNext(page: string, next: string | null, login?: string): string {
  if (next === null || next === '/') return page;
  const asked = new URLSearchParams({ next, ...(login === undefined ? {} : { login }) });
  return `${page}${next.includes('#') ? '#' : '?'}${asked.toString()}`;
}
