import type { MarketPack } from '@raylinea/domain';
import type { Translator } from '../translator';

/** The parts of the words that a line of the log is made of. */
export type LogPack = 'log' | 'field' | 'roles' | 'country' | 'market' | 'deal';

/** Who reads the log: a person at a screen, or the file that they take with them. */
export interface LogReader extends Pick<Translator<LogPack>, 't' | 'marketWords' | 'language'> {
  /** `null` until the market is known: codes then stand for its names. */
  readonly pack: MarketPack | null;
  /** A day as it stands inside a sentence. */
  readonly dayOf: (day: string) => string;
}
