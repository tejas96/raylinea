import type { ChannelsPack } from '../../channels/pack';

const DAY = { from: '08:00', to: '21:00' };
const TEXAS_DAY = { from: '09:00', to: '21:00' };

export const US_CHANNELS: ChannelsPack = {
  usual: ['sms', 'mail', 'call'],
  adverts: [
    /* For a call by hand the national list counts; this is the rule of a machine. */
    { channel: 'call', needs: 'signedYes', enquiryDays: null, isOpenToCustomers: false },
    { channel: 'sms', needs: 'signedYes', enquiryDays: null, isOpenToCustomers: false },
    { channel: 'whatsapp', needs: 'never', enquiryDays: null, isOpenToCustomers: false },
    { channel: 'mail', needs: 'nothing', enquiryDays: null, isOpenToCustomers: true },
    { channel: 'letter', needs: 'nothing', enquiryDays: null, isOpenToCustomers: true },
  ],
  advertHours: { workdays: DAY, saturday: DAY, sunday: DAY },
  advertHoursByRegion: {
    TX: { workdays: TEXAS_DAY, saturday: TEXAS_DAY, sunday: { from: '12:00', to: '21:00' } },
  },
  serviceHours: { workdays: DAY, saturday: DAY, sunday: DAY },
  askAgainAfterDays: null,
  yesFadesAfterMonths: null,
  proofMonths: 60,
  stopWithinDays: 10,
  stopWords: ['stop', 'quit', 'end', 'revoke', 'opt out', 'cancel', 'unsubscribe'],
  recordingNeeds: 'oneSide',
  recordingNeedsByRegion: { CA: 'allSides' },
  leadSources: [
    { id: 'website', name: { en: 'Website' } },
    { id: 'doorToDoor', name: { en: 'Door to door' } },
    { id: 'referral', name: { en: 'Referral' } },
    { id: 'boughtLead', name: { en: 'Bought lead' } },
    { id: 'storeStand', name: { en: 'Store stand' } },
    { id: 'leadPortal', name: { en: 'Lead portal' } },
    { id: 'call', name: { en: 'Phone call' } },
  ],
};
