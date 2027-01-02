'use client';
import { useSyncExternalStore } from 'react';

/** A list that somebody works through: its address, and its customers in their order. */
export interface Walk {
  readonly address: string;
  readonly stops: readonly { readonly customerId: string; readonly leadId: string }[];
}

const KEPT_AS = 'raylinea.leads.walk';
const NONE = '';

const readNow = () => {
  try {
    return sessionStorage.getItem(KEPT_AS) ?? NONE;
  } catch {
    return NONE;
  }
};
const never = () => () => undefined;

/** Called as a lead is opened from a list, so the customer's page can go on to the next one. */
export function keepWalk(walk: Walk): void {
  try {
    sessionStorage.setItem(KEPT_AS, JSON.stringify(walk));
  } catch {
    // A browser that keeps nothing: the page then has no "next", and all else works.
  }
}

/** The list that this customer was opened from, and who stands before and after them in it. */
export function useWalk(customerId: string) {
  const kept = useSyncExternalStore(never, readNow, () => NONE);
  if (kept === NONE) return null;
  const { address, stops } = JSON.parse(kept) as Walk;
  const at = stops.findIndex((stop) => stop.customerId === customerId);
  if (at < 0) return null;
  return { address, before: stops[at - 1] ?? null, after: stops[at + 1] ?? null };
}

export const addressOfStop = ({ customerId, leadId }: Walk['stops'][number]) =>
  `/customers/${customerId}?lead=${leadId}`;
