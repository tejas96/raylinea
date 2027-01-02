import type { PrivacyPack } from '../../privacy/pack';

export const IN_PRIVACY: PrivacyPack = {
  requests: { confirm: null, answer: { count: 90, unit: 'days' }, more: null },
  requestsByRegion: {},
  leadKeep: { usual: 12, most: null },
  notice: { isNeeded: true, since: '2027-05-13', within: null },
};
