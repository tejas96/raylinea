import type { PrivacyPack } from '../../privacy/pack';

/* No law of the whole country: a state has its own, and only for companies over a size. */
export const US_PRIVACY: PrivacyPack = {
  requests: { confirm: null, answer: null, more: null },
  requestsByRegion: {
    CA: {
      confirm: { count: 10, unit: 'workdays' },
      answer: { count: 45, unit: 'days' },
      more: { count: 45, unit: 'days' },
    },
    TX: { confirm: null, answer: { count: 45, unit: 'days' }, more: null },
  },
  leadKeep: { usual: 24, most: null },
  notice: { isNeeded: false, since: null, within: null },
};
