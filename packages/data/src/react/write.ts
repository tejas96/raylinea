'use client';
import type { Me } from '@raylinea/contracts';
import { ApiError } from '../errors/errors';
import { type Action, type ActionOptions, useAction } from './action';
import { useWindowSeat } from './context';
import { useReread } from './seat';

/** Refusals that say: what this screen shows is no longer so. */
const STALE = [401, 403, 404, 409, 410];

const isStale = (error: unknown) => error instanceof ApiError && STALE.includes(error.status);

/**
 * **The one way a hook writes.** After it, and after a refusal that says the screen is out of date,
 * everything of the company is read again. A module's hook is one line:
 * `useWrite(task.setDone, options)`.
 */
export function useWrite<Input, Output>(
  send: (input: Input) => Promise<Output>,
  options?: ActionOptions<Input, Output>,
): Action<Input, Output> {
  const reread = useReread();
  return useAction(async (input: Input) => {
    try {
      const output = await send(input);
      reread();
      return output;
    } catch (error) {
      if (isStale(error)) reread();
      throw error;
    }
  }, options);
}

/** A write that answers with the person anew: their login or their photo. */
export function useMeWrite<Input>(
  send: (input: Input) => Promise<Me>,
  options?: ActionOptions<Input, Me>,
): Action<Input, Me> {
  const { takeFrom } = useWindowSeat();
  return useWrite((input: Input) => takeFrom(() => send(input)), options);
}

/**
 * A write after which somebody else, or the same person elsewhere, looks at the screen: here, and in every
 * other window of the browser. `null` is for who signed out themselves.
 */
export function useEntry<Input>(
  send: (input: Input) => Promise<Me | null>,
  options?: ActionOptions<Input, Me | null>,
): Action<Input, Me | null> {
  const { enter } = useWindowSeat();
  return useAction(async (input: Input) => {
    const me = await send(input);
    enter(me, me === null);
    return me;
  }, options);
}
