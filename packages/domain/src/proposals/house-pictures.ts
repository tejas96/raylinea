import {
  type HouseSunFacts,
  SUN_DAY_ENDS,
  SUN_HOURS,
  type SunDayEnd,
  type SunHour,
} from '../studio/house-sun-facts';

/**
 * The pictures of the customer's own house, taken of a design's 3D when its proposal was made. They are of one version of
 * the design: it keeps its own for good, and a proposal that was sent keeps showing them.
 */

/** `cover`: tall, for the first page. `whole`: wide. `top`: from straight above. `close`: the panels from near. */
export const HOUSE_PICTURES = ['cover', 'whole', 'top', 'close'] as const;
export type HousePicture = (typeof HOUSE_PICTURES)[number];

/** The sun on its panels, each from straight above: over the year, and at each hour of the two days. */
export const SUN_PICTURES = [
  'sun_year',
  'sun_longest_morning',
  'sun_longest_noon',
  'sun_longest_afternoon',
  'sun_shortest_morning',
  'sun_shortest_noon',
  'sun_shortest_afternoon',
] as const;
export type SunPicture = (typeof SUN_PICTURES)[number];

/** All that a version of a design is pictured in. */
export const HOUSE_PICTURE_KINDS = [...HOUSE_PICTURES, ...SUN_PICTURES] as const;
export type HousePictureKind = (typeof HOUSE_PICTURE_KINDS)[number];

export const sunPictureOf = (end: SunDayEnd, hour: SunHour): SunPicture => `sun_${end}_${hour}`;

/** The two days, each with its three hours, as they are read: the longest first, from the morning on. */
export const SUN_DAYS_READ: readonly {
  readonly end: SunDayEnd;
  readonly hours: readonly { readonly hour: SunHour; readonly picture: SunPicture }[];
}[] = SUN_DAY_ENDS.map((end) => ({
  end,
  hours: SUN_HOURS.map((hour) => ({ hour, picture: sunPictureOf(end, hour) })),
}));

/** Pictures that are kept together: all of them, or none. */
interface PictureSet<Kind extends HousePictureKind> {
  /** Each one's stored file. */
  readonly files: Readonly<Record<Kind, string>>;
  /** Google's map lies under the house: its credit is printed with them. */
  readonly googleMap: boolean;
}
export type HousePictures = PictureSet<HousePicture>;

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

/** The sun and the shade on the house as a document shows them: the numbers, and the pictures they are of. */
export interface PrintedSun extends PictureSet<SunPicture> {
  readonly facts: HouseSunFacts;
}

/** What of a version of a design is still to be pictured, each by the version's id; `null`: nothing is to be taken. */
export interface HouseWanted {
  readonly houseWantedFor: string | null;
  readonly sunWantedFor: string | null;
}
export const NOTHING_WANTED: HouseWanted = { houseWantedFor: null, sunWantedFor: null };

/** What a version of a design keeps of its house. */
export interface PicturedHouse {
  readonly house: HousePictures | null;
  readonly sun: PrintedSun | null;
}

export interface KeptPicture {
  readonly picture: HousePictureKind;
  readonly fileId: string;
  readonly googleMap: boolean;
}

/** `null` where one is missing: a set in part is not shown. */
function setOf<Kind extends HousePictureKind>(
  kinds: readonly Kind[],
  kept: readonly KeptPicture[],
): PictureSet<Kind> | null {
  const own = kinds.flatMap((kind) => kept.filter(({ picture }) => picture === kind).slice(0, 1));
  if (own.length < kinds.length) return null;
  const files = Object.fromEntries(own.map(({ picture, fileId }) => [picture, fileId]));
  return {
    files: files as Record<Kind, string>,
    googleMap: own.some(({ googleMap }) => googleMap),
  };
}

export function picturedHouseOf(
  kept: readonly KeptPicture[],
  facts: HouseSunFacts | null,
): PicturedHouse {
  const sun = setOf(SUN_PICTURES, kept);
  return {
    house: setOf(HOUSE_PICTURES, kept),
    sun: sun === null || facts === null ? null : { ...sun, facts },
  };
}
