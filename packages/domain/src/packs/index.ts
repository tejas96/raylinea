import type { MarketPack } from '../market/pack';
import { DE_PACK } from './de';
import { IN_PACK } from './in';
import { US_PACK } from './us';
import { ZZ_PACK } from './zz';

/** Every authored market, a folder each: what `pack:publish` stores and the word tool reads. */
export const ALL_PACKS: readonly MarketPack[] = [IN_PACK, DE_PACK, US_PACK, ZZ_PACK];

export { IN_FORMATS } from './in/formats';
