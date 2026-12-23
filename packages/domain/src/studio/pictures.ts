/**
 * The pictures a roof can be drawn on: the sky picture a map service gives, the company's own
 * photo, drone map or plan, or none — a roof then has its typed size alone.
 */
export const PICTURE_CHOICES = ['sky', 'own', 'none'] as const;
export type PictureChoice = (typeof PICTURE_CHOICES)[number];

/**
 * The views of the sky picture besides the sky picture itself: Google's straight-down picture from
 * the site's height data, where a tall wall stands where it is (part g). The screen asks the sky
 * picture route for it by name.
 */
export const SKY_PICTURE_VIEWS = ['straight_down'] as const;

/**
 * The pictures that keep each roof's own place (RFC "Lines go with the picture"): the sky picture,
 * its straight-down view and the company's own. A roof's shape is one on every picture; only its
 * place may differ. No picture keeps no place of its own.
 */
export const PICTURE_PLACES = ['sky', ...SKY_PICTURE_VIEWS, 'own'] as const satisfies readonly (
  | PictureChoice
  | (typeof SKY_PICTURE_VIEWS)[number]
)[];
export type PicturePlace = (typeof PICTURE_PLACES)[number];
