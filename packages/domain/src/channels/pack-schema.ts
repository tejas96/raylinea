import { z } from 'zod';
import { orStart, packLabel, packWhole } from '../market/stored-values';
import { ADVERT_NEEDS, type ChannelsPack, CONTACT_CHANNELS, NO_CHANNELS } from './pack';

const dayHours = z.object({ from: z.string(), to: z.string() }).nullable();
const weekHours = z.object({ workdays: dayHours, saturday: dayHours, sunday: dayHours });
const recordingNeeds = z.enum(['oneSide', 'allSides']);

/** `pack.channels` as a row stores it, validated whole. */
export const CHANNELS_PACK_SCHEMA: z.ZodType<ChannelsPack, z.ZodTypeDef, unknown> = orStart(
  NO_CHANNELS,
  z.object({
    usual: z.array(z.enum(CONTACT_CHANNELS)),
    adverts: z.array(
      z.object({
        channel: z.enum(CONTACT_CHANNELS),
        needs: z.enum(ADVERT_NEEDS),
        enquiryDays: packWhole.nullable(),
        isOpenToCustomers: z.boolean(),
      }),
    ),
    advertHours: weekHours,
    advertHoursByRegion: z.record(weekHours),
    serviceHours: weekHours,
    askAgainAfterDays: packWhole.nullable(),
    yesFadesAfterMonths: packWhole.nullable(),
    proofMonths: packWhole.nullable(),
    stopWithinDays: packWhole,
    stopWords: z.array(z.string()),
    recordingNeeds,
    recordingNeedsByRegion: z.record(recordingNeeds),
    leadSources: z.array(z.object({ id: z.string(), name: packLabel })),
  }),
);
