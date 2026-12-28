import type { TranslatedText } from '@raylinea/contracts';
import type { HouseSeen } from '@raylinea/domain';
import type { ReactNode } from 'react';

/** **A design's cover**: the house of the design across a card, with one mark laid on its corner. */
export interface DesignCoverProps {
  /** `null`: no picture was taken of it. */
  readonly picture: HouseSeen | null;
  readonly words: {
    /** What the cover says while it holds no picture. */
    readonly none: TranslatedText;
    /** Whose map lies under the house. */
    readonly imagery: TranslatedText;
  };
  /** A mark on its corner — *Recommended* — or none. */
  readonly mark?: ReactNode;
}
