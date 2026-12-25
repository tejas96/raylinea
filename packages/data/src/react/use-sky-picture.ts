'use client';
import type { SkyGround, SkyPictureWire } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { usePlainSky } from './plain-sky';
import { useRead } from './read';
import {
  groundChoiceOf,
  type SkyGroundLaid,
  skyGroundLaidOf,
  skyPictureOfGround,
  useSkyGround,
} from './use-sky-ground';

const LOADING: Read<SkyPictureWire> = { kind: 'loading' };

/**
 * The sky picture a studio opens on: the site's ground plan, whose pictures and tiles
 * the browser loads from Google (the owner's plan of 11 Dec 2026), or — where the plan fails, or
 * its wide picture does not load in the browser (`refuseGround`) — today's sky picture route,
 * fetched for this opening and dropped with it. Where the design picks it, Google's straight-down
 * picture from the site's height data shows in its place; the pick is saved
 * with the design (`savedStraightDown`), so a reader sees the pick as saved.
 * The sky picture stays read while the straight-down one shows: the line-up is worked from it and
 * Compare lays it under the photo, and switching back asks Google nothing again.
 */
export function useSkyPicture(
  designId: string,
  ready: boolean,
  designKey: readonly unknown[],
  tenantId: string,
  savedStraightDown: boolean,
) {
  const repositories = useRepositories();
  const straightDown = savedStraightDown;
  const enabled = tenantId !== '' && ready;
  const groundRead = useSkyGround(designId, enabled, designKey);
  // The browser could not load the plan's wide picture: the fallback draws this opening.
  const [refused, setRefused] = useState(false);
  const refuseGround = useCallback(() => setRefused(true), []);
  const choice = groundChoiceOf(groundRead, refused);
  const plainSkyQuery = useQuery({
    queryKey: queryKeys.studio.skyPicture(tenantId, designId, false),
    queryFn: ({ signal }) => repositories.studio.skyPicture(designId, signal),
    enabled: enabled && choice === 'fallback',
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
  const fallbackRead = useRead(plainSkyQuery);
  const straightQuery = useQuery({
    queryKey: queryKeys.studio.skyPicture(tenantId, designId, true),
    queryFn: ({ signal }) => repositories.studio.skyPicture(designId, signal, 'straight_down'),
    enabled: enabled && straightDown,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
  const straightRead = useRead(straightQuery);
  const plan = choice === 'ground' && groundRead.kind === 'ready' ? groundRead.value : null;
  const ground: SkyGround | null = plan?.kind === 'ground' ? plan : null;
  const laid = useMemo<SkyGroundLaid | null>(
    () => (ground === null ? null : skyGroundLaidOf(ground)),
    [ground],
  );
  // The plan in the sky picture's own shape: every reader of the sky picture reads it unchanged.
  const plainRead = useMemo<Read<SkyPictureWire>>(() => {
    if (ground !== null) return { kind: 'ready', value: skyPictureOfGround(ground) };
    return choice === 'waiting' ? LOADING : fallbackRead;
  }, [ground, choice, fallbackRead]);
  return {
    /** The picture the ground shows: the straight-down one while it is picked. */
    skyRead: straightDown ? straightRead : plainRead,
    plainSky: usePlainSky(plainRead, ground),
    straightDown,
    /** The ground plan the ground is drawn from, as it lies; `null` while asked, or on the fallback. */
    ground: laid,
    refuseGround,
  };
}
