/** The three category hues: a person's tint, a label's kind — never a state. */
export type CategoryHue = 'ocean' | 'teal' | 'plum';

/** **A person's face**: their first letters on their own tint, beside their name. */
export interface AvatarProps {
  readonly name: string;
  /** The same for a person wherever they are drawn. */
  readonly hue: CategoryHue;
  /** The address of their photo; their letters stand there without one. */
  readonly photo?: string;
  /** 24 in a line of words, 28 in a row or the side menu, 40 at a page's head, 64 where the photo is changed. */
  readonly size?: 24 | 28 | 40 | 64;
}
