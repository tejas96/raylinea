'use client';
import type { SkyGround, SkyPicturePiece, SkyPictureWire } from '@raylinea/contracts';
import {
  type PictureStamp,
  type Read,
  type SiteLineUp,
  type StudioDocument,
  stampDrawnOn,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { lineUpPiecesOfGround } from './use-sky-ground';

const NO_PIECES: readonly SkyPicturePiece[] = [];

/** A picture the line-up may read from: the sky picture as the api sends it, or as the ground holds it. */
interface LineUpSource {
  readonly kind: string;
  readonly source?: string;
  readonly pieces?: readonly SkyPicturePiece[];
  readonly around?: readonly SkyPicturePiece[];
}

/**
 * The sky picture the line-up reads: the surround where there is one, else the sharp centre. The
 * line-up's grid reaches at least 50 m each way; the ~91 m sharp centre would put its credit strip
 * and its edge inside it and weaken the match, while the ~366 m surround keeps both outside. Its
 * 0.29 m pixels are finer than the grid's 0.5 m cells, so it finds the same shift as the centre.
 */
export function lineUpPiecesOf(picture: LineUpSource): readonly SkyPicturePiece[] | null {
  if (picture.source !== 'google' || picture.pieces === undefined) return null;
  const around = picture.around ?? [];
  return around.length > 0 ? around : picture.pieces;
}

/**
 * The Google sky picture, read for the whole opening whichever picture shows: the
 * line-up is worked from its pieces — from the ground plan, Google's zoom 18, the picture today's
 * roofs were lined up on — Compare lays it under the photo, and the first roof drawn on the
 * straight-down picture moved by a line-up keeps it as the picture it was drawn on.
 */
export function usePlainSky(
  read: Read<SkyPictureWire>,
  ground: SkyGround | null,
): {
  readonly read: Read<SkyPictureWire>;
  /** The pieces the line-up reads from it; `null` while it is read, none where there is none. */
  readonly pieces: readonly SkyPicturePiece[] | null;
  readonly stamp: PictureStamp | null;
} {
  const value = read.kind === 'ready' ? read.value : null;
  const waiting = read.kind === 'loading';
  return useMemo(() => {
    const google = value?.kind === 'picture' && value.source === 'google' ? value : null;
    const lineUp =
      ground !== null
        ? lineUpPiecesOfGround(ground)
        : google === null
          ? null
          : lineUpPiecesOf(google);
    return {
      read,
      pieces: lineUp ?? (waiting ? null : NO_PIECES),
      stamp: google === null ? null : { source: google.source, takenOn: google.takenOn },
    };
  }, [read, value, waiting, ground]);
}

/** The picture the first roof keeps: the sky picture while a line-up moves the straight-down one. */
export function drawnStampOf(
  shown: PictureStamp | null,
  sky: PictureStamp | null,
  document: StudioDocument | null,
  automatic: SiteLineUp | null,
): PictureStamp | null {
  const linedUp = automatic !== null || document?.site?.lineUp !== undefined;
  return stampDrawnOn(shown, sky, linedUp);
}
