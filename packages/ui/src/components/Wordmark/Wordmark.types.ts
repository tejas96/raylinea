export interface WordmarkProps {
  /** The type size the logo stands in for, px/dp: its letters are as tall as type of that size. Default 22. */
  size?: number;
  /**
   * What it stands on where that is not the app's own page: a document's white paper, or its dark page. Neither
   * follows the reader's light or dark.
   */
  ground?: 'paper' | 'dark';
}

export interface LogoTileProps {
  /** Tile edge in px/dp. */
  size: number;
}
