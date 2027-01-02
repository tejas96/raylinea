import type { MarketPack } from '@raylinea/domain';
import type { Translator } from '../translator';

/** Who reads the log: a person at a screen, or the file that they take with them. */
export interface LogReader extends Pick<Translator, 't' | 'marketWords' | 'language'> {
  /** `null` until the market is known: codes then stand for its names. */
  readonly pack: MarketPack | null;
  /** A day as it stands inside a sentence. */
  readonly dayOf: (day: string) => string;
}
