import { PACK_KEYS, type PackKey } from './keys';
import type { MarketPack } from './pack';

/**
 * The new-market gate. A pack launches only when all eight keys are authored,
 * which is also how the gate's two determinations are carried: the privacy and
 * residency determination IS `dataRights`, and the supplier-of-record decision
 * sits inside `tax`. A key whose content is permitted to be empty, subsidy "none",
 * no voice ruleset, an empty scheme set, is authored, not
 * missing.
 *
 * Presence is read off the OBJECT rather than the type on purpose. Today the type carries
 * only the keys that have landed and this reports the ones that have not; once a pack can
 * arrive as stored data, the same read reports a stored pack that lost a key.
 */

/** The keys this pack has not authored, in `PACK_KEYS` order. Empty means every key is present. */
export function unauthoredKeys(pack: MarketPack): readonly PackKey[] {
  return PACK_KEYS.filter((key) => !Object.hasOwn(pack, key));
}

/** A pack missing any key is not launchable. */
export function isLaunchable(pack: MarketPack): boolean {
  return unauthoredKeys(pack).length === 0;
}
