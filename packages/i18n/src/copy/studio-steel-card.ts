import type { TranslatedText } from '@raylinea/contracts';
import type { SteelFramesPast, SteelLegsAre, SteelStormUnknown } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * The Structure step's card while something is not in yet, and the card over steel that stands:
 * the storm facts still read, not read or not known, a frame the maker could not make,
 * why the yes waits, *As now*, *Fewer legs* and the legs before and after, the company's frames and
 * makers still read or not read. Figures come in the reader's format; never a word that says strong,
 * safe, enough or passed.
 */
const STORM = {
  asking: /*i18n*/ { id: 'Reading the storms here. Block feet start plain until then.' },
  failed: /*i18n*/ { id: 'The storms here could not be read. Block feet start plain.' },
  unknown: /*i18n*/ {
    id: '{fact, select, district {The site has no district, so its code wind is not known} wind {The code wind here is not known} other {Cyclones near here are not known}}. Block feet start plain.',
  },
} as const;

const MADE = {
  tile: /*i18n*/ { id: 'Could not make this one' },
  yesWaits: /*i18n*/ { id: 'One frame could not be made, so the yes waits for it.' },
  framesPast: /*i18n*/ {
    id: 'This needs {needs} frames. A design keeps {most} at most: pick a frame another roof already uses.',
  },
  framesPastNow: /*i18n*/ {
    id: 'This needs {needs} frames. A design keeps {most} at most: put a roof you changed back on “As now”.',
  },
} as const;

const OWN = {
  past: /*i18n*/ { id: 'Goes past a signed limit' },
  failed: /*i18n*/ { id: 'Your company’s frames could not be read. Only ready frames show.' },
} as const;

const CHANGE = {
  title: /*i18n*/ { id: 'Change the steel?' },
  titleOn: /*i18n*/ { id: '{roof} · Change the steel?' },
  asNow: /*i18n*/ { id: 'As now' },
  asNowSaid: /*i18n*/ { id: 'Keep the steel as now: {kg}, {legs}' },
  /* The rows changed by hand are let go: the frame stays, its steel is made again. */
  anew: /*i18n*/ { id: 'Same frame, made new' },
  anewSaid: /*i18n*/ { id: 'Make the steel new on the same frame: {kg}, {legs}' },
  stands: /*i18n*/ { id: 'Now: {kg}, {legs}' },
  noneYet: /*i18n*/ { id: 'No steel yet' },
  noneYetSaid: /*i18n*/ { id: 'As now: no steel yet' },
  legs: /*i18n*/ {
    id: '{count, plural, one {Change {from} to # leg} other {Change {from} to # legs}}',
  },
  now: /*i18n*/ { id: 'Now' },
  fewer: /*i18n*/ { id: 'Fewer legs' },
  more: /*i18n*/ { id: 'More legs' },
  apart: /*i18n*/ { id: 'Legs {spacing} apart' },
  fewest: /*i18n*/ { id: 'Already the fewest legs' },
  same: /*i18n*/ { id: 'Nothing to change' },
  back: /*i18n*/ {
    id: '{count, plural, one {Take back # row} other {Take back # rows}}',
  },
} as const;

const MAKERS = {
  reading: /*i18n*/ { id: 'Reading your makers…' },
  failed: /*i18n*/ { id: 'Your makers could not be read.' },
  notAddable: /*i18n*/ {
    id: 'This market has no rail for a maker’s frame yet, so none can be kept.',
  },
} as const;

/** The card's words while a part of it is not in, and over steel that stands. */
export function studioSteelCardWords(t: T) {
  return {
    storm: (failed: boolean) => t(failed ? STORM.failed : STORM.asking),
    /** The weather is in, and a storm fact the feet start from is not known: which one. */
    stormUnknown: (fact: SteelStormUnknown) => t(STORM.unknown, { fact }),
    tileFailed: t(MADE.tile),
    yesWaits: t(MADE.yesWaits),
    /**
     * The steel the yes writes needs more frames than a design keeps: the pick is refused, the yes waits.
     * Over steel that stands (`now`), the way out that always works: a roof changed back on *As now*.
     */
    framesPast: ({ needs, most }: SteelFramesPast, now: boolean) =>
      t(now ? MADE.framesPastNow : MADE.framesPast, { needs, most }),
    /** A company frame's tile where the roof goes past a limit its signer named. */
    ownPast: t(OWN.past),
    /** The company's own frames could not be read: the lines show ready frames alone. */
    ownsFailed: t(OWN.failed),
    change: {
      title: t(CHANGE.title),
      /** One roof of several stands open: its name first. */
      titleOn: (roof: TranslatedText) => t(CHANGE.titleOn, { roof }),
      asNow: t(CHANGE.asNow),
      /** A screen reader's *As now*: `kg` and `legs` already in the reader's words. */
      asNowSaid: (kg: string, legs: string) => t(CHANGE.asNowSaid, { kg, legs }),
      /** *As now* with the rows changed by hand let go, and what stands there now. */
      anew: t(CHANGE.anew),
      anewSaid: (kg: string, legs: string) => t(CHANGE.anewSaid, { kg, legs }),
      stands: (kg: string, legs: string) => t(CHANGE.stands, { kg, legs }),
      /** *As now* on a roof that has no steel. */
      noneYet: t(CHANGE.noneYet),
      noneYetSaid: t(CHANGE.noneYetSaid),
      /** "Change 64 to 56 legs": `from` already in the reader's format. */
      legs: (from: string, count: number) => t(CHANGE.legs, { from, count }),
      now: t(CHANGE.now),
      /**
       * The steel as now with its legs moved apart, named by its legs against now: fewer, more, or as many
       * at another spacing (`spacing` already in the reader's units).
       */
      respaced: (legs: SteelLegsAre, spacing: string) =>
        legs === 'fewer'
          ? t(CHANGE.fewer)
          : legs === 'more'
            ? t(CHANGE.more)
            : t(CHANGE.apart, { spacing }),
      /** *Fewer legs* at the most before a sag rod takes no leg away. */
      fewest: t(CHANGE.fewest),
      /**
       * The yes on *As now* when nothing would change: it waits. Also under *Fewer legs* where the
       * spacing set makes the steel as it stands.
       */
      same: t(CHANGE.same),
      /** The yes on *As now* with the rows changed by hand let go. */
      back: (count: number) => t(CHANGE.back, { count }),
    },
    makers: {
      reading: t(MAKERS.reading),
      failed: t(MAKERS.failed),
      notAddable: t(MAKERS.notAddable),
    },
  };
}
