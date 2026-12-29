import type { SunPicture } from '@raylinea/domain';
import type { ReactNode } from 'react';

/**
 * The proposal's own pictures, one platform set in one style: four a company may put on
 * its cover — `home`, `villa`, `factory`, `society` — and five the document dresses its pages with.
 * A picture is decoration and carries no fact, so it has no words of its own and a screen reader
 * passes it by. The sun on an example roof is named by the picture it stands in for.
 */
export const PROPOSAL_PICTURE_NAMES = [
  'home',
  'villa',
  'factory',
  'society',
  'site',
  'roof',
  'dusk',
  'panels',
  'evening',
] as const;
export type ProposalPictureName = (typeof PROPOSAL_PICTURE_NAMES)[number] | SunPicture;

/**
 * The shade words on a picture sit on, so they keep WCAG AA whatever the picture holds: `cover`
 * darkens the head a little and the foot fully (a cover, a hero); `foot` darkens the foot alone (a
 * closing card); `none` for a picture that holds no words.
 */
export type ProposalPictureShade = 'none' | 'cover' | 'foot';

export interface ProposalPictureProps {
  /** One of the platform's pictures. */
  name?: ProposalPictureName;
  /** A stored picture, by address: the company's photo, or the customer's house. It wins over `name`. */
  src?: string;
  /** Another picture of the same house, for a box that lies wide where the room is a desktop's. */
  wideSrc?: string;
  shade?: ProposalPictureShade;
  /** What is drawn over the picture — its words, in the picture's fixed white ink. */
  children?: ReactNode;
}
