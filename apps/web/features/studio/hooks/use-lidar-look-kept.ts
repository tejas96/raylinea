'use client';
import { LIDAR_LOOKS, type LidarLook } from '@raylinea/domain';
import { useEffect, useRef } from 'react';

/** Where the device keeps LiDAR's last look. */
const KEY = 'hg.studio.lidar-look';

const kept = (): LidarLook | null => {
  try {
    const look = window.localStorage.getItem(KEY);
    return LIDAR_LOOKS.find((one) => one === look) ?? null;
  } catch {
    // A private window or blocked storage: Photo, the first look, every time.
    return null;
  }
};

/**
 * The device remembers LiDAR's last look: Photo is the first look; once a person
 * picks Heights or Sunlight, the next opening on this device starts there. The platform's own
 * storage, so the phone's studio, which is this web studio in a web view, keeps it too. A page from
 * before Sunlight was a look reads a kept "sunlight" as nothing, and opens on Photo.
 *
 * The kept look is put on only once the scan is in (`ready`, L20): a kept Sunlight never starts its
 * work while the scan's mesh is still being built.
 */
export function useLidarLookKept(look: LidarLook, pick: (look: LidarLook) => void, ready: boolean) {
  const read = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: read once, as the scan first lands
  useEffect(() => {
    if (!ready || read.current) return;
    read.current = true;
    const last = kept();
    if (last !== null && last !== look) pick(last);
  }, [ready]);
  useEffect(() => {
    if (!read.current) return;
    try {
      window.localStorage.setItem(KEY, look);
    } catch {
      // Blocked storage: the look is kept for this opening only.
    }
  }, [look]);
}
