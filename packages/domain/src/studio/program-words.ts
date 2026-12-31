import type { DrawingWords } from './drawing-words';

/** What a file for another program says: `@raylinea/i18n` has the words. */
export interface ProgramWords
  extends Pick<DrawingWords, 'roof' | 'thing' | 'battery' | 'inverter'> {
  readonly house: string;
  readonly things: string;
  readonly panels: string;
  readonly steel: string;
  readonly walkways: string;
  readonly walkway: string;
  readonly table: (number: number) => string;
  readonly panel: string;
  /** A bar, a block or a foot, by what it is. */
  readonly part: DrawingWords['steel']['ga']['members']['name'];
}
