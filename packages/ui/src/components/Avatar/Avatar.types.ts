/** The three category hues: a person's tint, a label's kind — never a state. */
export type CategoryHue = 'ocean' | 'teal' | 'plum';

/** **A person's face**: their first letters on their own tint, beside their name. */
export interface AvatarProps {
  readonly name: string;
  /** The same for a person wherever they are drawn. */
  readonly hue: CategoryHue;
  /** 24 in a line of words, 32 in a row or the side menu, 40 at a page's head. */
  readonly size?: 24 | 32 | 40;
}
