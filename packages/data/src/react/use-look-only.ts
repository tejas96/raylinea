'use client';
import { useSession } from './use-session';

/**
 * Why a person of the separate studio may look and not change: their company is paused, or they are a
 * viewer. `null` for one who may change things, and for every person of Raylinea: its screens ask each
 * right by itself.
 */
export function useLookOnly(): 'paused' | 'viewer' | null {
  const studio = useSession().user?.tenant?.studio;
  if (studio === undefined) return null;
  if (studio.paused) return 'paused';
  return studio.access === 'editor' ? null : 'viewer';
}
