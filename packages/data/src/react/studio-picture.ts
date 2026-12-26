import type { DesignPictureWire, SkyPicturePiece, SkyPictureWire } from '@raylinea/contracts';
import type {
  LaidPicture,
  NoPictureReason,
  PictureChoice,
  PictureStamp,
  Read,
  ShownPicture,
} from '@raylinea/domain';
import type { SkyLaid } from './sky-picture-laid';
import { skyLaidOf } from './sky-picture-laid';
import type { SkyGroundLaid } from './use-sky-ground';

/** What the ground shows: the sky picture with its facts, nothing yet, or no picture and why. */
export type StudioPicture =
  | { readonly kind: 'waiting' }
  | {
      readonly kind: 'sky';
      readonly source: string;
      readonly credit: string;
      readonly metresPerPixel: number;
      readonly takenOn: string | null;
      readonly pieces: readonly SkyPicturePiece[];
      /** The softer picture round the sharp one; empty where the api gave none. */
      readonly around: readonly SkyPicturePiece[];
      /** The surround's sharpness: the ground one of its pixels covers; absent with none. */
      readonly aroundMetresPerPixel?: number;
      /** How close the camera comes: the site's sharpest sky picture sets it; absent, this one. */
      readonly closestMetresPerPixel?: number;
      /**
       * The picture as the ground lays it: the share of each piece's foot that carries the
       * provider's credit, cut off, and the pieces' boxes without it. `pieces` stay as sent.
       */
      readonly laid: SkyLaid;
      /**
       * The site's ground plan where the ground is drawn from it (`useSkyGround`): the wide and
       * wider pictures and the tiles, which the browser loads from Google. They lie at the sky
       * picture's place under the straight-down picture too. `null` on the fallback.
       */
      readonly ground: SkyGroundLaid | null;
    }
  /**
   * The company's own photo or drone map: its pieces in the picture's own units,
   * laid on the ground by `laid`. A drone map's sharpness, and whether its place was read.
   */
  | {
      readonly kind: 'own';
      readonly pictureKind: 'photo' | 'drone';
      readonly name: string;
      readonly takenOn: string | null;
      readonly metresPerPixel: number | null;
      readonly placeRead: boolean;
      readonly laid: LaidPicture;
      readonly pieces: readonly SkyPicturePiece[];
    }
  /** `retry`: asks for your own picture again; `null` where nothing is to be asked. */
  | {
      readonly kind: 'none';
      readonly reason: NoPictureReason;
      readonly retry: (() => void) | null;
    };

/** The sky picture's sharpness and date, read whether it shows or not: the picker names them. */
export interface SkyFacts {
  readonly metresPerPixel: number;
  readonly takenOn: string | null;
}

export function skyFactsOf(read: Read<SkyPictureWire>): SkyFacts | null {
  if (read.kind !== 'ready' || read.value.kind !== 'picture') return null;
  return { metresPerPixel: read.value.metresPerPixel, takenOn: read.value.takenOn };
}

/** Your picture's pieces, each with its box in the picture's own units. */
export function piecesOf(picture: DesignPictureWire): readonly SkyPicturePiece[] {
  return picture.files.flatMap((part) =>
    part.role === 'piece' && part.box !== null ? [{ image: part.url, ...part.box }] : [],
  );
}

/**
 * What the ground shows: the sky picture with its facts, or the company's own laid where the
 * document lays it, once each is read.
 */
export function pictureOf(
  shown: ShownPicture,
  sky: Read<SkyPictureWire>,
  own: { readonly read: Read<DesignPictureWire>; readonly laid: LaidPicture | null },
  skyLaid: SkyLaid | null,
  ground: SkyGroundLaid | null,
): StudioPicture {
  if (shown.kind === 'none') return { ...shown, retry: null };
  if (shown.kind === 'sky' && sky.kind === 'ready' && sky.value.kind === 'picture') {
    const { kind: _picture, around = [], ...facts } = sky.value;
    return { kind: 'sky', ...facts, around, laid: skyLaid ?? skyLaidOf(sky.value), ground };
  }
  if (shown.kind === 'own' && own.read.kind === 'ready' && own.laid !== null) {
    const picture = own.read.value;
    const pieces = piecesOf(picture);
    return {
      kind: 'own',
      pictureKind: picture.kind === 'drone' ? 'drone' : 'photo',
      name: picture.name,
      takenOn: picture.facts?.takenOn ?? null,
      metresPerPixel: picture.kind === 'drone' ? (picture.facts?.metresPerUnit ?? null) : null,
      placeRead: picture.facts?.centre != null,
      laid: own.laid,
      pieces,
    };
  }
  // A read that failed is no longer on its way: the pencil waits for a picture that is.
  if (shown.kind === 'own' && own.read.kind === 'failed') {
    return { kind: 'none', reason: 'own_not_answered', retry: own.read.retry };
  }
  return { kind: 'waiting' };
}

/** The picture a roof is drawn on, kept so a newer one is told apart; `null` on the bare grid. */
export function stampOf(picture: StudioPicture): PictureStamp | null {
  if (picture.kind === 'sky') return { source: picture.source, takenOn: picture.takenOn };
  if (picture.kind === 'own') return { source: 'own', takenOn: picture.takenOn };
  return null;
}

/** The picture a roof drawn now is traced on. */
export function tracedOnOf(picture: StudioPicture): PictureChoice {
  return picture.kind === 'sky' || picture.kind === 'own' ? picture.kind : 'none';
}
