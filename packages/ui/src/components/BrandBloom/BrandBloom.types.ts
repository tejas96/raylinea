/**
 * Where the brand's light sits. `page` is the soft brand-colour glow along the top of a page — its
 * one owner is the `body` (`--glow-page`, theme `base.css`), so this draws nothing for it;
 * `centre` an art bloom behind a centred moment; `size` an art bloom behind a mark (an empty state, the no-connection sun); nothing set fills the
 * parent's box. It is atmosphere and never carries information; field mode turns it off.
 */
export type BloomPlacement = 'page' | 'centre';

export interface BrandBloomProps {
  placement?: BloomPlacement;
  /** Diameter of an art bloom centred in its parent; ignored when `placement` is set. */
  size?: number;
}

export const CENTRE_BLOOM_SIZE = 520;
