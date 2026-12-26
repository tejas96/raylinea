/**
 * Rendered pictures of one move. A phone gets its own narrower cut, often with fewer pictures.
 */
export const films = {
  roof: { wide: 24, tall: 12 },
  rise: { wide: 26, tall: 18 },
  build: { wide: 30, tall: 22 },
  sun: { wide: 20, tall: 20 },
  winter: { wide: 14, tall: 14 },
  summer: { wide: 14, tall: 14 },
  steel: { wide: 24, tall: 12 },
  wire: { wide: 20, tall: 10 },
  parts: { wide: 1, tall: 1 },
  box: { wide: 24, tall: 12 },
} as const satisfies Record<string, { wide: number; tall: number }>;

export type Form = keyof (typeof films)['rise'];
export type FilmName = keyof typeof films;

/** The part of the wide picture that its tall cut shows, for the films with names or lines on them. */
export const tallCrop = {
  roof: { from: 0.275, share: 0.45 },
  steel: { from: 0.125, share: 0.75 },
  wire: { from: 0.219, share: 0.5625 },
  winter: { from: 0.219, share: 0.5625 },
  summer: { from: 0.219, share: 0.5625 },
  sun: { from: 0.235, share: 0.45 },
} as const satisfies Partial<Record<FilmName, { from: number; share: number }>>;

/** The place of noon in the `sun` film. */
export const noon = 0.5;

export const tallFilm = '(max-width: 720px)';

// The server keeps these files for a year. A changed picture needs a new folder name.
const root = '/scenes/film/v1';
const stills = '/scenes/still/v1';
const digits = 2;

export function pictureUrl(film: FilmName, form: Form, index: number) {
  return `${root}/${film}/${form}/${String(index).padStart(digits, '0')}.webp`;
}

/** The picture at a place between 0 and 1 of the move. */
export function pictureAt(film: FilmName, form: Form, position: number) {
  return pictureUrl(film, form, Math.round(position * (films[film][form] - 1)));
}

/** One picture that belongs to no move. */
export function stillUrl(name: string) {
  return `${stills}/${name}.webp`;
}
