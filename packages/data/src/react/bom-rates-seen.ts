import {
  type BoughtTerms,
  type BoughtThing,
  boughtKeyOf,
  NOTHING_SAID,
  NOTHING_STANDS,
  type StandingTerms,
} from '@raylinea/domain';
import { afterSent, type RateSent, type RatesHeld, sameOf, savedInSight } from './bom-rates-held';

/**
 * What the person at the card has seen of its rates. A change says it to the server, so what was not in sight is
 * asked about and never written over.
 */
export class BomRatesSeen {
  /** What stood as the field in hand was entered: it keeps its figure, and shows no change made elsewhere. */
  private readonly entered = new Map<string, StandingTerms>();
  /** Of the company's own, for each thing. */
  private readonly shown = new Map<string, BoughtTerms>();

  /**
   * The card of a thing is in sight; a field in hand shows no change made since it was entered. The card says
   * nothing of the other cable, where the two are bought as one.
   */
  look({ known, sent }: RatesHeld, [own, twin]: readonly BoughtThing[]): void {
    if (own === undefined) return;
    const key = boughtKeyOf(own);
    const stands = this.entered.get(key) ?? known.get(key);
    if (stands === undefined) return;
    const { set: typed = {}, trouble = null } = sent.get(key) ?? {};
    const shown = savedInSight(stands, { typed, trouble }, this.shown.get(key) ?? NOTHING_SAID);
    this.shown.set(key, shown);
    if (twin !== undefined) this.shown.set(boughtKeyOf(twin), shown);
  }

  /** A field of the card of these things is in hand. */
  enter(held: RatesHeld, things: readonly BoughtThing[]): void {
    this.leave();
    this.look(held, things);
    for (const key of things.map(boughtKeyOf)) {
      const stands = held.known.get(key);
      if (stands !== undefined) this.entered.set(key, stands);
    }
  }

  /** It is left, and has said what it had to say. */
  leave(): void {
    this.entered.clear();
  }

  /** What a change of a thing is typed over. */
  over(held: RatesHeld, key: string): StandingTerms {
    return this.entered.get(key) ?? held.known.get(key) ?? NOTHING_STANDS;
  }

  /** What the company has for a thing, as far as it was in sight. */
  saved({ known }: RatesHeld, key: string): BoughtTerms {
    const { saved } = known.get(key) ?? NOTHING_STANDS;
    return sameOf(saved, this.shown.get(key) ?? NOTHING_SAID);
  }

  /** The person's own change is written while a field is in hand. */
  wrote(key: string, what: Pick<RateSent, 'set' | 'keep'>): void {
    const entered = this.entered.get(key);
    if (entered !== undefined) this.entered.set(key, afterSent(entered, what));
  }
}
