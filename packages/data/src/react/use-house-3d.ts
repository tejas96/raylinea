'use client';
import { house3dCastSchema, house3dFactsSchema } from '@raylinea/contracts';
import {
  FILE_DOWNLOAD_LINK_SECONDS,
  HOUSE_3D_SUN_STEP_MINUTES,
  type House3dCast,
  type House3dFacts,
  type House3dFile,
  house3dStillSunOf,
  house3dSunAt,
  house3dSunLineOf,
  type Read,
  siteTimeZoneOf,
} from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { DataError } from '../errors/errors';
import { documentBytesAt } from '../file/bytes';
import { useRepositories } from './context';
import { pausedWithNoValue, useRecordRead } from './read';
import { type SceneLightView, sceneLightViewOf } from './sun-sky-view';

/** The house in 3D of the proposal on a customer's link: its files, and the sun of today over it. */

/** Addresses this old may die while the files come by them. */
const LAST_MINUTE_SECONDS = 60;
const ADDRESSES_LIVE_MS = (FILE_DOWNLOAD_LINK_SECONDS - LAST_MINUTE_SECONDS) * 1_000;

export type House3dBytes = Readonly<Record<House3dFile, Blob>>;

export interface House3dFiles {
  /** What the proposal says stands on it. */
  readonly panels: number;
  readonly read: Exclude<Read<House3dBytes>, { readonly kind: 'empty' }>;
  /** Nothing is read before this: the files are larger than the page itself. */
  ask(): void;
  /** Reads them anew: what came could not be opened. */
  again(): void;
}

/** The two files of the version on the page, read once and held while the page is open. */
export function useHouse3dFiles(
  token: string,
  versionId: string | null,
): Omit<House3dFiles, 'panels'> {
  const { customerLinkPublic } = useRepositories();
  const client = useQueryClient();
  const [asked, setAsked] = useState(false);
  const failed = useRef(false);

  /** The page with addresses that live long enough: the one on screen, or read again where it is old or they failed. */
  const page = (signal: AbortSignal) =>
    client.fetchQuery({
      queryKey: queryKeys.customerLink.page(token),
      queryFn: () => customerLinkPublic.page(token, signal),
      staleTime: failed.current ? 0 : ADDRESSES_LIVE_MS,
    });
  const queryKey = queryKeys.customerLink.house3d(token, versionId);
  const query = useQuery({
    queryKey,
    queryFn: async ({ signal }): Promise<House3dBytes> => {
      try {
        const { proposal } = await page(signal);
        const files = proposal?.document.fromDesign?.house3d?.files;
        if (proposal?.versionId !== versionId || !files) {
          throw new DataError('The page no longer has this house in 3D.', false, 'no_answer');
        }
        const [model, ground] = await Promise.all([
          documentBytesAt(files.model, signal),
          documentBytesAt(files.ground, signal),
        ]);
        failed.current = false;
        return { model, ground };
      } catch (error) {
        failed.current = true;
        throw error;
      }
    },
    enabled: asked && versionId !== null,
    // The files of a version never change.
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
    // The person waits before it and has their own *Try again*: tried again unseen, a dead line holds them for minutes.
    retry: false,
  });
  const read = useRecordRead(query);
  const paused = pausedWithNoValue(query);
  const { refetch } = query;
  return {
    read: useMemo(
      () =>
        paused ? { kind: 'failed', failure: 'no_connection', retry: () => void refetch() } : read,
      [paused, read, refetch],
    ),
    ask: useCallback(() => setAsked(true), []),
    again: () => {
      // By new addresses, so no copy that the browser kept of the old ones is read again.
      failed.current = true;
      void client.resetQueries({ queryKey });
    },
  };
}

/** What a 3D file says of its house; it throws for one that says it wrong, which cannot be drawn. */
export function house3dFactsRead(said: unknown): House3dFacts {
  const facts = house3dFactsSchema.parse(said);
  // A zone that this device does not know is told by where the house stands.
  return { ...facts, timeZone: siteTimeZoneOf(facts.timeZone, facts.place.longitude) };
}
/** How one of its surfaces throws its shade. */
export const house3dCastRead = (said: unknown): House3dCast => house3dCastSchema.parse(said);

export interface House3dSun {
  readonly light: SceneLightView;
  /** The line that the sun is moved along, in minutes from sunrise; `null` on a day with no sunrise. */
  readonly line: {
    readonly minutes: number;
    readonly stepMinutes: number;
    readonly at: number;
    /** What the site's own clock reads there. */
    readonly hhmm: string;
  } | null;
  move(at: number): void;
}

/** The sun of today at the house, which the customer moves from sunrise to sunset; `null` until its facts are read. */
export function useHouse3dSun(facts: House3dFacts | null): House3dSun | null {
  const line = useMemo(
    () => (facts === null ? null : house3dSunLineOf(facts, Date.now())),
    [facts],
  );
  const [moved, move] = useState<number | null>(null);
  return useMemo(() => {
    if (facts === null) return null;
    if (line === null) return { light: sceneLightViewOf(house3dStillSunOf(facts)), line, move };
    const at = moved ?? line.startMinutes;
    const { sun, hhmm } = house3dSunAt(facts, line, at);
    const { minutes } = line;
    return {
      light: sceneLightViewOf(sun),
      line: { minutes, stepMinutes: HOUSE_3D_SUN_STEP_MINUTES, at, hhmm },
      move,
    };
  }, [facts, line, moved]);
}
