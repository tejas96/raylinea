import type { ChannelsPack } from '../../channels/pack';

const LATE_MORNING = { from: '10:00', to: '21:00' };
const DAY = { from: '09:00', to: '21:00' };

export const IN_CHANNELS: ChannelsPack = {
  usual: ['whatsapp', 'call', 'sms', 'mail'],
  adverts: [
    { channel: 'call', needs: 'yes', enquiryDays: 7, isOpenToCustomers: false },
    { channel: 'sms', needs: 'yes', enquiryDays: 7, isOpenToCustomers: false },
    { channel: 'whatsapp', needs: 'yes', enquiryDays: null, isOpenToCustomers: false },
    { channel: 'mail', needs: 'yes', enquiryDays: null, isOpenToCustomers: false },
    { channel: 'letter', needs: 'nothing', enquiryDays: null, isOpenToCustomers: true },
  ],
  advertHours: { workdays: LATE_MORNING, saturday: LATE_MORNING, sunday: LATE_MORNING },
  advertHoursByRegion: {},
  serviceHours: { workdays: DAY, saturday: DAY, sunday: DAY },
  askAgainAfterDays: 90,
  yesFadesAfterMonths: null,
  proofMonths: null,
  stopWithinDays: 0,
  stopWords: ['stop'],
  recordingNeeds: 'allSides',
  recordingNeedsByRegion: {},
  leadSources: [
    { id: 'website', name: { en: 'Website' } },
    { id: 'whatsapp', name: { en: 'WhatsApp' } },
    { id: 'call', name: { en: 'Phone call' } },
    { id: 'walkIn', name: { en: 'Walk-in' } },
    { id: 'referral', name: { en: 'Referral' } },
    { id: 'channelPartner', name: { en: 'Channel partner' } },
    { id: 'social', name: { en: 'Social media' } },
    { id: 'tradePortal', name: { en: 'Trade portal' } },
    { id: 'schemePortal', name: { en: 'National subsidy portal' } },
  ],
};
