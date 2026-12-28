'use client';
import {
  type House3dFile,
  type House3dPlace,
  type HousePicture,
  type HousePictureKind,
  type HouseSun,
  houseFileTypeOf,
  type ScanCasters,
  type SunPicture,
} from '@raylinea/domain';
import { type RefObject, useCallback, useMemo, useRef, useState } from 'react';
import type { FileRepository } from '../file/repository';

/** A set of files of the house, as this device made them: each of the type that `houseFileTypeOf` gives its kind. */
export interface HouseShots<Picture extends string = HousePicture> {
  readonly shots: Readonly<Record<Picture, Uint8Array<ArrayBuffer>>>;
  /** Google's map lies under the house in them. */
  readonly googleMap: boolean;
}

/** The house in 3D for its customer, as this device made it: the zipped model, and the ground under it as a JPEG. */
export type House3dMade = HouseShots<House3dFile>;

/** What the 3D for the customer needs beside the house that is drawn. */
export interface House3dOf {
  /**
   * What the scan sees round the house, which throws its shade in it: all that shades a panel at the hours of the shade
   * page, so at a lower sun some of that shade is missing.
   */
  readonly scan: ScanCasters | null;
  /** Where the house stands, for its sun. */
  readonly place: House3dPlace;
  readonly timeZone: string;
}

/** Takes them of the 3D that is drawn. It throws where this device cannot now, and says why. */
export interface HouseShutter {
  readonly house: () => Promise<HouseShots>;
  /** Each panel in the colour of its sun, over the year and at each hour. */
  readonly sun: (of: HouseSun) => Promise<HouseShots<SunPicture>>;
  /** What is drawn, as one file of its own. */
  readonly house3d: (of: House3dOf) => Promise<House3dMade>;
}

/** The camera that a design's 3D has for its proposal and its energy report. */
export interface HouseCamera {
  /** Filled by the scene while it stands and the house is being pictured. */
  readonly shutter: RefObject<HouseShutter | null>;
  /** The house is being pictured: the 3D shows what the customer sees, and nothing over it. */
  readonly on: boolean;
}

/** The longest a paper waits for its pictures: past it the paper opens, and only what is pictured by then is still kept. */
const WAIT_MS = 20_000;
/** The 3D, or the site, may still be on its way when a person presses: it is given this long to come. */
const COMES_MS = 4_000;
const LOOK_AGAIN_MS = 100;

/** What `read` gives once it is there; past its time it throws `missing`. */
export async function comeIn<Value>(read: () => Value | null, missing: string): Promise<Value> {
  const until = Date.now() + COMES_MS;
  for (;;) {
    const value = read();
    if (value !== null) return value;
    if (Date.now() > until) throw new Error(missing);
    await new Promise((done) => setTimeout(done, LOOK_AGAIN_MS));
  }
}

/** The camera as one job has it: let go, it takes nothing more. `asked` gets every shot, and with it when it ended. */
function cameraOf(
  { house, sun, house3d }: HouseShutter,
  holds: () => boolean,
  asked: Promise<unknown>[],
): HouseShutter {
  const take = <Made>(shot: () => Promise<Made>): Promise<Made> => {
    if (!holds()) return Promise.reject(new Error('The camera was let go.'));
    const made = shot();
    asked.push(made);
    return made;
  };
  return {
    house: () => take(house),
    sun: (of) => take(() => sun(of)),
    house3d: (of) => take(() => house3d(of)),
  };
}

/**
 * The house pictured and kept, while a proposal or an energy report waits to open. Nothing that goes wrong here stands
 * in its way: a proposal opens with the picture its company picked, a report without its page of the shade, and the
 * next ask tries again.
 */
export function useHouseCamera(
  /** The step they are taken in is in hand: another step shows the design as its own work needs it. */
  inHand: boolean,
): HouseCamera & {
  /**
   * One at a time: the next waits until the one before it has the camera no more. Where nobody waits any more before
   * `work` ended, or `left` says so, the 3D is given back: `work` still stores what it has, and takes no more.
   */
  readonly take: (
    work: (camera: HouseShutter) => Promise<void>,
    left?: AbortSignal,
  ) => Promise<void>;
} {
  const shutter = useRef<HouseShutter | null>(null);
  const [taking, setTaking] = useState(false);
  const on = taking && inHand;
  const last = useRef<Promise<void>>(Promise.resolve());
  const take = useCallback(
    async (work: (camera: HouseShutter) => Promise<void>, left?: AbortSignal) => {
      let waits = true;
      let wait: ReturnType<typeof setTimeout> | undefined;
      const letGo = new Promise<void>((done) => {
        const end = () => {
          waits = false;
          done();
        };
        wait = setTimeout(() => {
          console.error('The pictures of the house are late: its paper opens before them');
          end();
        }, WAIT_MS);
        left?.addEventListener('abort', end, { once: true });
      });
      const mine = last.current.then(async () => {
        if (!waits) return;
        setTaking(true);
        const asked: Promise<unknown>[] = [];
        // The paper opens without them: this alone says why.
        const ended = comeIn(() => shutter.current, 'No 3D is drawn.')
          .then((camera) => work(cameraOf(camera, () => waits, asked)))
          .catch((error: unknown) => {
            if (left?.aborted !== true) {
              console.error('The pictures of the house were not kept', error);
            }
          });
        await Promise.race([ended, letGo]);
        setTaking(false);
        // The scene holds one light at a time: the next one starts once this one's last shot has ended. What is stored
        // after that holds nobody up.
        await Promise.allSettled(asked);
      });
      last.current = mine;
      await Promise.race([mine, letGo]);
      clearTimeout(wait);
    },
    [],
  );
  return useMemo(() => ({ shutter, on, take }), [on, take]);
}

/** The files of a set in the store, each against its design. */
export async function shotsStored<Picture extends HousePictureKind>(
  file: Pick<FileRepository, 'store'>,
  designId: string,
  { shots }: HouseShots<Picture>,
): Promise<Record<Picture, string>> {
  const each = Object.entries(shots) as [Picture, Uint8Array<ArrayBuffer>][];
  const stored = await Promise.all(
    each.map(async ([picture, bytes]) => {
      const contentType = houseFileTypeOf(picture);
      const kept = { subjectKind: 'design', subjectRef: designId, contentType } as const;
      return [picture, (await file.store({ ...kept, bytes })).id];
    }),
  );
  return Object.fromEntries(stored) as Record<Picture, string>;
}
