'use client';
import {
  type DesignPictureWire,
  type PlanLines,
  planLinesSchema,
  type SkyPictureWire,
} from '@raylinea/contracts';
import {
  FILE_DOWNLOAD_LINK_SECONDS,
  type Read,
  SKY_PICTURE_GAPS,
  type SkyPictureGap,
  type SkyPictureRead,
  type StudioDocument,
  shownPicture,
} from '@raylinea/domain';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { DataError } from '../errors/errors';
import { useRepositories } from './context';
import { pausedWithNoValue, useRead } from './read';
import { skyLaidOf } from './sky-picture-laid';
import { pictureOf, piecesOf, type StudioPicture } from './studio-picture';

const isSkyPictureGap = (gap: string): gap is SkyPictureGap =>
  (SKY_PICTURE_GAPS as readonly string[]).includes(gap);

/**
 * The sky picture as domain's rule reads it: a failed read is a provider that did not answer. A
 * straight-down photo asked for before the site data it is read from has answered (`photoWaits`) is
 * still on its way when it comes back as none.
 */
function skyReadOf(read: Read<SkyPictureWire>, photoWaits: boolean): SkyPictureRead {
  if (read.kind === 'failed') return { kind: 'none', gap: 'not_answered' };
  if (read.kind !== 'ready') return { kind: 'loading' };
  if (read.value.kind === 'none') {
    if (photoWaits) return { kind: 'loading' };
    const { gap } = read.value;
    // A reason a newer api learned reads as the provider not answering: the studio still opens.
    return { kind: 'none', gap: isSkyPictureGap(gap) ? gap : 'not_answered' };
  }
  return { kind: 'ready', takenOn: read.value.takenOn };
}

import type { SkyGroundLaid } from './use-sky-ground';
import { useTenantId } from './use-tenant-id';

/** A design's own picture and its plan's lines, as the studio shows them. */

const MS_PER_SECOND = 1_000;
const RENEW_BEFORE_SECONDS = 60;
const LINK_RENEW_MS = (FILE_DOWNLOAD_LINK_SECONDS - RENEW_BEFORE_SECONDS) * MS_PER_SECOND;

/** The lines of one page, fetched by their short-lived link and held to the contract. */
export async function linesAt(url: string, signal?: AbortSignal): Promise<PlanLines> {
  const answer = await fetch(url, { signal });
  if (!answer.ok) throw new DataError('The plan’s lines did not load.', true, 'no_answer');
  return planLinesSchema.parse(await answer.json());
}

/** A picture of the design's own as it stands, read once per opening and kept while it is shown. */
export function useDesignPicture(
  designId: string,
  pictureId: string | null,
): Read<DesignPictureWire> {
  const { studio } = useRepositories();
  const tenantId = useTenantId();
  const query = useQuery({
    queryKey: [...queryKeys.studio.design(tenantId, designId), 'picture', pictureId],
    queryFn: ({ signal }) => studio.picture(designId, pictureId as string, signal),
    enabled: tenantId !== '' && pictureId !== null,
    // Its links live five minutes: asked again a minute before they die, so a page turned or a
    // ground drawn again later still reaches its files.
    // A tab back from the background asks again too, its timer having slept.
    staleTime: LINK_RENEW_MS,
    refetchInterval: LINK_RENEW_MS,
    gcTime: 0,
  });
  const read = useRead(query);
  const paused = pausedWithNoValue(query);
  const { refetch } = query;
  // With no connection the ask waits and never fails: the pencil would wait with it, and say nothing.
  return useMemo(
    () =>
      paused ? { kind: 'failed', failure: 'no_connection', retry: () => void refetch() } : read,
    [paused, read, refetch],
  );
}

/** One page's lines of a laid plan, fetched once its picture is read. */
export function usePlanLines(picture: DesignPictureWire | null, page: number): Read<PlanLines> {
  const part = picture?.files.find((file) => file.role === 'lines' && file.page === page);
  const query = useQuery({
    queryKey: ['plan-lines', picture?.id ?? null, page],
    queryFn: ({ signal }) => linesAt(part?.url as string, signal),
    enabled: part !== undefined,
    staleTime: Number.POSITIVE_INFINITY,
    // The page shown stays while ‹ › fetches the next, so the plan never blinks out; a new plan
    // never shows the old one's lines.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === (picture?.id ?? null) ? previous : undefined,
  });
  return useRead(query);
}

/**
 * The picture the ground shows: the sky picture, the company's own once it is read,
 * or none — and the sky picture as domain's rules read it.
 */
export function useStudioPicture(
  designId: string,
  document: StudioDocument | null,
  reads: {
    readonly skyRead: Read<SkyPictureWire>;
    /** The sky picture read whichever shows: the sharpest one sets how close the camera comes. */
    readonly plainSky: { readonly read: Read<SkyPictureWire> };
    /** The ground plan the sky picture is drawn from, as the ground lays it; `null` on the fallback. */
    readonly ground: SkyGroundLaid | null;
  },
  /** The straight-down photo shows and the site data it is read from has not answered yet. */
  photoWaits: boolean,
): { readonly sky: SkyPictureRead; readonly picture: StudioPicture } {
  const { skyRead, ground } = reads;
  const plainSky = reads.plainSky.read;
  const sky = useMemo(() => skyReadOf(skyRead, photoWaits), [skyRead, photoWaits]);
  const laid = document?.ownPicture ?? null;
  const read = useDesignPicture(designId, laid?.pictureId ?? null);
  const choice = document?.picture ?? null;
  const hasLaid = laid !== null;
  const shown = useMemo(() => shownPicture(choice, sky, hasLaid), [choice, sky, hasLaid]);
  // One pieces list per read: the ground is drawn again only when its files change, never on a
  // turn, a drag or a slider.
  const value = read.kind === 'ready' ? read.value : null;
  const pieces = useMemo(() => (value === null ? [] : piecesOf(value)), [value]);
  const skyValue = skyRead.kind === 'ready' ? skyRead.value : null;
  const skyLaid = useMemo(
    () => (skyValue?.kind === 'picture' ? skyLaidOf(skyValue) : null),
    [skyValue],
  );
  // The same picture while what it is built from stays: a slider elsewhere never draws it again.
  const plain =
    plainSky.kind === 'ready' && plainSky.value.kind === 'picture' ? plainSky.value : null;
  const sharpest = plain?.metresPerPixel ?? null;
  const picture = useMemo(() => {
    const built = pictureOf(shown, skyRead, { read, laid }, skyLaid, ground);
    if (built.kind === 'own') return { ...built, pieces };
    if (built.kind !== 'sky' || sharpest === null || sharpest >= built.metresPerPixel) return built;
    return { ...built, closestMetresPerPixel: sharpest };
  }, [shown, skyRead, read, laid, skyLaid, pieces, sharpest, ground]);
  return { sky, picture };
}
