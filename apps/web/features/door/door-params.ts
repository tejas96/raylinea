'use client';
import { useSearchParams } from 'next/navigation';
import { ownAddress } from '../shared';

/** Where the door leads to when it opens: the page that was asked for, or the start. */
export const useNext = () => ownAddress(useSearchParams().get('next'));

/** The same, carried from one page of the door to another. */
export const withNext = (page: string, next: string) =>
  next === '/' ? page : `${page}?next=${encodeURIComponent(next)}`;
