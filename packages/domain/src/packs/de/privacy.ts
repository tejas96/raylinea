import type { PrivacyPack } from '../../privacy/pack';

export const DE_PRIVACY: PrivacyPack = {
  requests: {
    confirm: null,
    answer: { count: 1, unit: 'months' },
    more: { count: 2, unit: 'months' },
  },
  requestsByRegion: {},
  leadKeep: { usual: 6, most: null },
  notice: { isNeeded: true, since: null, within: { count: 1, unit: 'months' } },
};
