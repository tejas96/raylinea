'use client';
import { HOUSE_PICTURES, type HousePicture, type HousePictures } from '@raylinea/domain';
import { type RefObject, useCallback, useMemo, useRef, useState } from 'react';
import type { FileRepository } from '../file/repository';

/** The house in pictures, as this device took them: each one a JPEG. */
export interface HouseShots {
  readonly shots: Readonly<Record<HousePicture, Uint8Array<ArrayBuffer>>>;
  /** Google's map lies under the house in them. */
  readonly googleMap: boolean;
}

/** Takes them of the 3D that is drawn. It throws where this device cannot now, and says why. */
export type HouseShutter = () => Promise<HouseShots>;

/** The camera that a design's 3D has for its proposal. */
export interface HouseCamera {
  /** Filled by the scene while it stands. */
  readonly shutter: RefObject<HouseShutter | null>;
  /** The house is being pictured: the 3D shows what the customer sees, and nothing over it. */
  readonly on: boolean;
}

/** The longest a proposal waits for its pictures: past it they go on alone, and it opens. */
const WAIT_MS = 20_000;
/** The 3D may still be on its way when a person presses: it is given this long to come. */
const SCENE_MS = 4_000;
const LOOK_AGAIN_MS = 100;

async function shutterIn(shutter: HouseCamera['shutter']): Promise<HouseShutter> {
  const until = Date.now() + SCENE_MS;
  while (shutter.current === null) {
    if (Date.now() > until) throw new Error('No 3D is drawn.');
    await new Promise((done) => setTimeout(done, LOOK_AGAIN_MS));
  }
  return shutter.current;
}

/**
 * The house pictured and kept, while a proposal waits to open. Nothing that goes wrong here stands in the way of the
 * proposal: it opens with the picture its company picked, and the next opening from the design tries again.
 */
export function useHouseCamera(
  /** The step they are taken in is in hand: another step shows the design as its own work needs it. */
  inHand: boolean,
): HouseCamera & {
  /** `keep` goes on alone where the proposal opened before it ended. */
  readonly take: (keep: (house: HouseShots) => Promise<void>) => Promise<void>;
} {
  const shutter = useRef<HouseShutter | null>(null);
  const [taking, setTaking] = useState(false);
  const on = taking && inHand;
  const take = useCallback(async (keep: (house: HouseShots) => Promise<void>) => {
    setTaking(true);
    const made = async () => {
      const press = await shutterIn(shutter);
      await keep(await press());
    };
    let wait: ReturnType<typeof setTimeout> | undefined;
    const long = new Promise<void>((done) => {
      wait = setTimeout(() => {
        console.error('The pictures of the house are late: its proposal opens before them');
        done();
      }, WAIT_MS);
    });
    // The proposal opens without them: this alone says why.
    const ended = made().catch((error: unknown) =>
      console.error('The pictures of the house were not kept', error),
    );
    await Promise.race([ended, long]);
    clearTimeout(wait);
    setTaking(false);
  }, []);
  return useMemo(() => ({ shutter, on, take }), [on, take]);
}

/** The four pictures in the store, each against its design. */
export async function houseStored(
  file: Pick<FileRepository, 'store'>,
  designId: string,
  { shots }: HouseShots,
): Promise<HousePictures['files']> {
  const kept = { subjectKind: 'design', subjectRef: designId, contentType: 'image/jpeg' } as const;
  const stored = await Promise.all(
    HOUSE_PICTURES.map(async (picture) => {
      const { id } = await file.store({ ...kept, bytes: shots[picture] });
      return [picture, id] as const;
    }),
  );
  return Object.fromEntries(stored) as Record<HousePicture, string>;
}
