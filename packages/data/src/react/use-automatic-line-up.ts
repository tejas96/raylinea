'use client';
import type { SiteDataWire, SkyPicturePiece } from '@raylinea/contracts';
import { type AutomaticLineUp, lineUpAppliesTo, type StudioDocument } from '@raylinea/domain';
import { useEffect, useState } from 'react';
import type { SiteLineUpReader } from './site-readers';

const PENDING: AutomaticLineUp = { kind: 'pending' };
const NONE: AutomaticLineUp = { kind: 'none' };

/**
 * The studio's own line-up: asked once the straight-down picture and the
 * sky picture the roofs were drawn on are both in, again when the first true length stretches the
 * picture. The sky picture is read for the whole opening, whichever picture shows, so the answer
 * never waits on a switch back. None for a design drawn on the straight-down picture (it lies on
 * the map already) or on the company's own picture; pending until the read answers.
 */
export function useAutomaticLineUp(input: {
  readonly document: StudioDocument | null;
  /** The Google sky picture's pieces it reads (`lineUpPiecesOf`); `null` while read, `[]` where none. */
  readonly sky: readonly SkyPicturePiece[] | null;
  readonly straightDown: SiteDataWire['straightDown'];
  /** The site's data has answered: with no straight-down picture in it, there is none to line up. */
  readonly siteRead: boolean;
  readonly reader: SiteLineUpReader;
}): AutomaticLineUp {
  const [automatic, setAutomatic] = useState<AutomaticLineUp>(PENDING);
  const { sky, straightDown, reader, siteRead } = input;
  const drawnOnSky = lineUpAppliesTo(input.document);
  const ownPicture = input.document?.picture === 'own';
  const scale = input.document?.pictureScale ?? 1;
  useEffect(() => {
    const nothing = sky?.length === 0 || (siteRead && straightDown === null);
    if (!drawnOnSky || ownPicture || nothing) {
      setAutomatic(NONE);
      return;
    }
    if (sky === null || straightDown === null) return;
    let live = true;
    void reader({ pieces: sky, straightDown, scale }).then((found) => {
      if (live) setAutomatic(found === null ? NONE : { kind: 'found', lineUp: found });
    });
    return () => {
      live = false;
    };
  }, [drawnOnSky, ownPicture, straightDown, siteRead, sky, scale, reader]);
  return automatic;
}
