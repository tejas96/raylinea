/**
 * The pictures of the customer's own house, taken of a design's 3D when its proposal was made. They are of one version of
 * the design: it keeps its own for good, and a proposal that was sent keeps showing them.
 */

/** `cover`: tall, for the first page. `whole`: wide. `top`: from straight above. `close`: the panels from near. */
export const HOUSE_PICTURES = ['cover', 'whole', 'top', 'close'] as const;
export type HousePicture = (typeof HOUSE_PICTURES)[number];

export interface HousePictures {
  /** Each one's stored file. */
  readonly files: Readonly<Record<HousePicture, string>>;
  /** Google's map lies under the house: its credit is printed with them. */
  readonly googleMap: boolean;
}

/** One picture of the house as a card shows it, by its address. */
export interface HouseSeen {
  readonly url: string;
  readonly googleMap: boolean;
}

/** The house as a document shows it. */
export interface PrintedHouse extends HousePictures {
  /** It is the cover, in place of the picture that step 1 holds. */
  readonly onCover: boolean;
}

/** All of them, or none: a set with one missing is not shown. */
export function housePicturesOf(
  kept: readonly {
    readonly picture: HousePicture;
    readonly fileId: string;
    readonly googleMap: boolean;
  }[],
): HousePictures | null {
  const files = new Map(kept.map(({ picture, fileId }) => [picture, fileId]));
  const fileOf = (picture: HousePicture) => files.get(picture) ?? null;
  const [cover, whole, top, close] = HOUSE_PICTURES.map(fileOf);
  if (cover == null || whole == null || top == null || close == null) return null;
  return {
    files: { cover, whole, top, close },
    googleMap: kept.some(({ googleMap }) => googleMap),
  };
}
