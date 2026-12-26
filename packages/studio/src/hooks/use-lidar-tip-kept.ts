'use client';
import type { LidarScreen } from '@raylinea/data/react';
import { useCoachMarks } from '@raylinea/ui';
import { useEffect, useRef } from 'react';

/** The coach marks' own keys: LiDAR's opening hint on the Roof step, and the Objects step's own. */
const TIP = 'studio.lidar-hint';
const THINGS_TIP = 'studio.lidar-hint-things';

/**
 * LiDAR's opening hint is said once on a device, for an editor and a reader: the
 * app's own first-run store (`useCoachMarks`) keeps that it was seen. Seen before, the view starts
 * with the hint gone; the first press while it shows keeps it gone on this device. The Objects
 * step's hint (a tap picks a thing there) is kept apart, so neither hides the other.
 */
export function useLidarTipKept(
  lidar: Pick<LidarScreen, 'view' | 'hint' | 'moves'>,
  things: boolean,
) {
  const roof = useCoachMarks(TIP);
  const thing = useCoachMarks(THINGS_TIP);
  const { seen, dismiss } = things ? thing : roof;
  const tipGone = things ? lidar.view.thingsTipGone : lidar.view.tipGone;
  const { pressed } = lidar.moves;
  const kind = lidar.hint?.kind;
  const tip = things
    ? kind === 'things' || kind === 'things_reader'
    : kind === 'open' || kind === 'reader';
  const said = useRef({ roof: false, things: false });
  useEffect(() => {
    if (seen && !tipGone) pressed();
  }, [seen, tipGone, pressed]);
  // A press before the hint ever showed (the scan still on its way) is not a hint seen.
  useEffect(() => {
    if (tip) said.current[things ? 'things' : 'roof'] = true;
  }, [tip, things]);
  useEffect(() => {
    if (tipGone && said.current[things ? 'things' : 'roof'] && !seen) dismiss();
  }, [tipGone, seen, dismiss, things]);
}
