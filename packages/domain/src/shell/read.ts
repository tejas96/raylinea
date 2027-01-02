import type { TransportFailure } from '../format/transport-failure';

/**
 * Why a read has no value: no readable answer came, the server refused it, or there is no such record
 * for this person. Only `gone` may be said as "it is gone": the others are over when asked again.
 * The words for each are `packages/i18n`'s.
 */
export type ReadFailure = TransportFailure | 'refused' | 'gone';

/**
 * **The one state of a read**, on every screen. The retry lives
 * inside `failed`, so a failed read with no way to ask again cannot be written; the value lives
 * inside `ready`, so nothing draws a value that has not come.
 */
export type Read<T> =
  | { readonly kind: 'loading' }
  | { readonly kind: 'empty' }
  | { readonly kind: 'failed'; readonly failure: ReadFailure; readonly retry: () => void }
  | { readonly kind: 'ready'; readonly value: T };

/** A read of one shape as a read of another; every state but `ready` passes through. */
export function mapRead<T, U>(read: Read<T>, map: (value: T) => U): Read<U> {
  return read.kind === 'ready' ? { kind: 'ready', value: map(read.value) } : read;
}
