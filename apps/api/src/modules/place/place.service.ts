import { Inject, Injectable } from '@nestjs/common';
import type { FoundPlaces } from '@raylinea/contracts';
import { addressFromMap, addressLines, type CompanyMarket } from '@raylinea/domain';
import { countryOf } from '../../common/db/company-self.repository';
import { MarketPackService } from '../market/market.public';
import { GEOCODER, type GeocodedPlace, type Geocoder, type Point } from './geocoder';

/** Addresses from the map, in the words of the company's own form. */
@Injectable()
export class PlaceService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(GEOCODER) private readonly geocoder: Geocoder,
    @Inject(MarketPackService) private readonly market: MarketPackService,
  ) {}

  /** Whether this installation has a service for addresses at all. */
  get isSet(): boolean {
    return this.geocoder.isSet;
  }

  async search(asks: CompanyMarket, text: string, near: Point | null): Promise<FoundPlaces> {
    return this.answer(asks, (question) => this.geocoder.search(text, near, question));
  }

  async at(asks: CompanyMarket, point: Point): Promise<FoundPlaces> {
    return this.answer(asks, (question) => this.geocoder.at(point, question));
  }

  private async answer(
    asks: CompanyMarket,
    ask: (question: Parameters<Geocoder['at']>[1]) => Promise<readonly GeocodedPlace[] | null>,
  ): Promise<FoundPlaces> {
    const { isSet, credit } = this.geocoder;
    if (!isSet) return { state: 'off', items: [], credit: null };
    const pack = await this.market.packFor(asks);
    const places = await ask({
      countryCode: countryOf(asks),
      // The names as the country writes them, so that its regions are known again.
      language: pack.formats.locale.split('-')[0] ?? 'en',
    });
    if (places === null) return { state: 'away', items: [], credit };
    return {
      state: 'there',
      credit,
      items: places.map(({ place, latitude, longitude, isHouse }) => {
        const address = addressFromMap(pack.address, place);
        return {
          label: addressLines(pack.address, address).join(', '),
          address,
          latitude,
          longitude,
          isHouse,
        };
      }),
    };
  }
}
