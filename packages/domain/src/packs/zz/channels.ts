import { type ChannelsPack, NO_CHANNELS } from '../../channels/pack';

/** Adverts and the hours for them are a matter of law, so none goes out by itself. */
export const ZZ_CHANNELS: ChannelsPack = {
  ...NO_CHANNELS,
  usual: ['call', 'mail'],
  leadSources: [
    { id: 'website', name: { en: 'Website' } },
    { id: 'referral', name: { en: 'Referral' } },
    { id: 'call', name: { en: 'Phone call' } },
    { id: 'doorToDoor', name: { en: 'Door to door' } },
    { id: 'fair', name: { en: 'Trade fair' } },
  ],
};
